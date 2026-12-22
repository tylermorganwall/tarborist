"use strict";

// Parse direct tar_target()/target-like factory calls into the normalized
// target shape used throughout the workspace index.
const { getCallName, getShortCallName } = require("../parser/ast");
const { DIRECT_TARGET_CALLS, MAP_CALLS, PLAN_CALLS, ASSIGN_CALLS, SELECT_TARGETS_CALLS, QUARTO_CALLS, COMBINE_CALLS, IMPORT_CALLS } = require("../parser/queries");
const { inferObjectType } = require("./objectTypes");
const CUE_ARGUMENT_NAMES = new Set(["cue"]);
const PARALLEL_ARGUMENT_NAMES = new Set(["deployment", "memory", "priority", "resources", "retrieval", "storage"]);

const { getArgumentValue, getNamedArgument, getPositionalArgument, getStringValue, isStringNode, rangeFromNode, unpackArguments, unwrapNode } = (() => {
  const ast = require("../parser/ast");
  const ranges = require("../util/ranges");
  return {
    getArgumentValue: ast.getArgumentValue,
    getNamedArgument: ast.getNamedArgument,
    getPositionalArgument: ast.getPositionalArgument,
    getStringValue: ast.getStringValue,
    isStringNode: ast.isStringNode,
    rangeFromNode: ranges.rangeFromNode,
    unpackArguments: ast.unpackArguments,
    unwrapNode: ast.unwrapNode
  };
})();

// A mapping describes formal parameters, not executable R. Exact named
// arguments are matched before positional arguments, as in R.
function createTargetFactoryMappings(config) {
  const mappings = new Map();
  if (!config || typeof config !== "object" || Array.isArray(config)) return mappings;

  const identifier = /^[A-Za-z.][A-Za-z0-9._]*$/;
  const factoryName = /^[A-Za-z.][A-Za-z0-9._]*(::[A-Za-z.][A-Za-z0-9._]*)?$/;
  const reserved = new Set([
    "list", ...DIRECT_TARGET_CALLS, ...MAP_CALLS, ...PLAN_CALLS, ...ASSIGN_CALLS,
    ...SELECT_TARGETS_CALLS, ...QUARTO_CALLS, ...COMBINE_CALLS, ...IMPORT_CALLS
  ]);
  for (const [factory, mapping] of Object.entries(config)) {
    if (!factoryName.test(factory) || reserved.has(getShortCallName(factory))
      || !mapping || typeof mapping !== "object" || Array.isArray(mapping)) continue;
    const { parameters, name, command, pattern, outputs } = mapping;
    if (!Array.isArray(parameters) || !parameters.length
      || parameters.some((parameter) => typeof parameter !== "string" || parameter === "..." || !identifier.test(parameter))
      || new Set(parameters).size !== parameters.length
      || !parameters.includes(name)) continue;
    if (outputs !== undefined) {
      if (command !== undefined || pattern !== undefined || !Array.isArray(outputs) || !outputs.length
        || outputs.some((output) => !output || typeof output !== "object" || Array.isArray(output)
          || typeof output.suffix !== "string" || !/^[A-Za-z0-9._]*$/.test(output.suffix)
          || (output.dependsOn !== undefined && (!Array.isArray(output.dependsOn)
            || output.dependsOn.some((dependency) => typeof dependency !== "string")))
          || (output.outputClass !== undefined && (typeof output.outputClass !== "string" || !output.outputClass.trim())))) continue;
      const suffixes = new Set(outputs.map((output) => output.suffix));
      if (suffixes.size !== outputs.length || outputs.some((output) =>
        (output.dependsOn || []).some((dependency) => !suffixes.has(dependency) || dependency === output.suffix))) continue;
      mappings.set(factory, { parameters: [...parameters], name, outputs: outputs.map((output) => ({
        suffix: output.suffix,
        dependsOn: [...new Set(output.dependsOn || [])],
        outputClass: output.outputClass
      })) });
    } else {
      if (!parameters.includes(command) || name === command
        || (pattern !== undefined && (!parameters.includes(pattern) || pattern === name || pattern === command))) continue;
      mappings.set(factory, { parameters: [...parameters], name, command, pattern });
    }
  }
  return mappings;
}

function getTargetFactoryMapping(call, mappings = new Map()) {
  const name = typeof call === "string" ? call : getCallName(call);
  return mappings.get(name) || mappings.get(getShortCallName(name));
}

function getMappedFactoryArguments(callNode, mapping, assignedName = false) {
  const args = unpackArguments(callNode);
  const matched = new Map();
  for (const argument of args) {
    if (!argument.name) continue;
    // Unmapped named options may be passed through ..., but never guess
    // partial matches to a formal parameter.
    if (!mapping.parameters.includes(argument.name)) {
      if (mapping.parameters.some((parameter) => parameter.startsWith(argument.name))) return null;
      continue;
    }
    if (matched.has(argument.name)) return null;
    matched.set(argument.name, argument);
  }
  const remaining = mapping.parameters.filter((parameter) =>
    !matched.has(parameter) && !(assignedName && parameter === mapping.name));
  for (const [index, argument] of args.filter((argument) => !argument.name).entries()) {
    if (index >= remaining.length) return null;
    matched.set(remaining[index], argument);
  }
  return {
    nameArgument: matched.get(mapping.name),
    commandArgument: matched.get(mapping.command),
    patternArgument: matched.get(mapping.pattern)
  };
}

function extractTargetName(node) {
  if (!node) {
    return null;
  }

  if (node.type === "identifier") {
    return node.text;
  }

  if (isStringNode(node)) {
    return getStringValue(node);
  }

  return null;
}

function extractTargetOptions(callNode) {
  const options = {
    cue: null,
    parallel: []
  };

  // Preserve option text verbatim so hover can show the exact user code for
  // cueing and parallel-related settings.
  for (const argument of unpackArguments(callNode)) {
    if (!argument.name) {
      continue;
    }

    if (CUE_ARGUMENT_NAMES.has(argument.name)) {
      const valueNode = getArgumentValue(argument.node);
      options.cue = valueNode ? valueNode.text : argument.node.text;
      continue;
    }

    if (PARALLEL_ARGUMENT_NAMES.has(argument.name)) {
      options.parallel.push(argument.node.text);
    }
  }

  return options;
}

function readTargetDescription(callNode) {
  const value = unwrapNode(getNamedArgument(callNode, "description")?.value);
  if (!isStringNode(value)) return {};
  const text = value.text;
  const raw = text.match(/^[rR]["'](-*)[(\[{]/);
  const closing = raw && (raw[0].endsWith("(") ? ")" : raw[0].endsWith("[") ? "]" : "}");
  const rawEnd = raw && closing + raw[1] + raw[0][1];
  // Keep source text inert. Decode common R escapes for display, including
  // the explicit newline between the optional class and the prose.
  const decoded = raw && text.endsWith(rawEnd)
    ? text.slice(raw[0].length, -rawEnd.length)
    : getStringValue(value)?.replace(/\\([nrt'"\\])/g, (_escape, character) => (
      { n: "\n", r: "\r", t: "\t" }[character] ?? character
    ));
  const lines = decoded?.trim().split(/\r\n|\n|\r/) || [];
  const annotation = /^\s*Output class:[ \t]*(\S.*)$/i;
  const outputClass = lines.map((line) => line.match(annotation)?.[1].trim()).find(Boolean);
  const description = lines.filter((line) => !annotation.test(line)).join("\n").trim();
  return {
    ...(description ? { description } : {}),
    ...(outputClass ? { outputClass } : {})
  };
}

function createTargetDefinition(file, callNode, options) {
  const targetOptions = options.targetOptions || extractTargetOptions(callNode);

  return {
    name: options.name,
    ...readTargetDescription(callNode),
    file,
    nameRange: rangeFromNode(options.nameNode || callNode),
    fullRange: rangeFromNode(options.fullNode || callNode),
    commandRange: options.commandNode ? rangeFromNode(options.commandNode) : null,
    inferredObjectType: options.patternNode ? null : inferObjectType(options.commandNode),
    patternRange: options.patternNode ? rangeFromNode(options.patternNode) : null,
    origin: options.origin || "tar_target",
    generated: Boolean(options.generated),
    generator: options.generator || undefined,
    options: targetOptions,
    _analysis: {
      bindings: options.bindings || null,
      commandNode: options.commandNode || null,
      externalRefs: options.externalRefs || [],
      patternNode: options.patternNode || null,
      templateName: options.templateName || options.name,
      templateNameMap: options.templateNameMap || null
    }
  };
}

// Unlike a mapped single-target call, a multi-target factory declares its
// own internal graph. Its generated commands do not exist in the caller's
// source, so do not manufacture command ranges or infer dependencies from
// configuration arguments evaluated by the factory itself.
function parseMappedTargetList(callNode, file, mapping) {
  const matched = getMappedFactoryArguments(callNode, mapping);
  const nameNode = matched?.nameArgument?.value;
  const name = extractTargetName(nameNode);
  if (!name || !/^[A-Za-z.][A-Za-z0-9._]*$/.test(name)) {
    return { ok: false, reason: "Could not statically resolve custom factory base name" };
  }
  // Prefer the actual base-name target when several generated names share
  // the source location, so cursor hover/navigation selects it first.
  const outputs = [...mapping.outputs].sort((a, b) => Number(b.suffix === "") - Number(a.suffix === ""));
  const targets = outputs.map((output) => {
    const target = createTargetDefinition(file, callNode, {
      name: name + output.suffix,
      nameNode,
      origin: getCallName(callNode),
      generated: true,
      externalRefs: output.dependsOn.map((dependency) => ({
        targetName: name + dependency,
        synthetic: true
      }))
    });
    if (output.outputClass) target.outputClass = output.outputClass;
    return target;
  });
  return { ok: true, targets };
}

function parseTarTargetCall(callNode, file, options = {}) {
  const mapping = options.mapping;
  const explicitNameArgument = getNamedArgument(callNode, mapping ? mapping.name : "name");
  const hasAssignedName = Boolean(options.nameOverride && !explicitNameArgument);
  const mapped = mapping && getMappedFactoryArguments(callNode, mapping, hasAssignedName);
  if (mapping && !mapped) {
    return { ok: false, reason: "Could not statically match custom factory arguments" };
  }
  const nameArgument = mapping ? mapped.nameArgument : explicitNameArgument || getPositionalArgument(callNode, 0);
  const commandArgument = mapping ? mapped.commandArgument : getNamedArgument(callNode, "command") || getPositionalArgument(callNode, hasAssignedName ? 0 : 1);
  const patternArgument = mapping ? mapped.patternArgument : getNamedArgument(callNode, "pattern");
  const rawCommandNode = options.commandNodeOverride || (commandArgument ? getArgumentValue(commandArgument.node) : null);
  const rawPatternNode = patternArgument ? getArgumentValue(patternArgument.node) : null;

  if ((!nameArgument || !nameArgument.value) && !options.nameOverride) {
    return {
      ok: false,
      reason: "Could not statically resolve tar_target()/target-like factory name"
    };
  }

  if (!rawCommandNode) {
    return {
      ok: false,
      reason: "Could not statically resolve tar_target()/target-like factory arguments"
    };
  }

  const name = options.nameOverride || extractTargetName(nameArgument.value);
  if (!name) {
    return {
      ok: false,
      reason: "Could not statically resolve tar_target()/target-like factory name"
    };
  }

  // Keep the raw command/pattern nodes around so later passes can extract refs
  // and completion regions without reparsing strings.
  const target = createTargetDefinition(file, callNode, {
    bindings: options.bindings,
    commandNode: rawCommandNode || null,
    externalRefs: options.externalRefs,
    fullNode: callNode,
    generated: options.generated,
    generator: options.generator,
    name,
    nameNode: options.nameNodeOverride || nameArgument?.value,
    origin: options.origin,
    patternNode: rawPatternNode || null,
    targetOptions: options.targetOptions,
    templateName: options.templateName || name,
    templateNameMap: options.templateNameMap || null
  });

  return {
    ok: true,
    target
  };
}

module.exports = {
  createTargetDefinition,
  createTargetFactoryMappings,
  getTargetFactoryMapping,
  getMappedFactoryArguments,
  extractTargetName,
  extractTargetOptions,
  parseTarTargetCall,
  parseMappedTargetList
};
