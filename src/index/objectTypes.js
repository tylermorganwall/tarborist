"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { getCallName, getStringValue, isStringNode, unpackArguments, unwrapNode } = require("../parser/ast");

const atomicTypes = ["logical", "integer", "numeric", "character"];
const supportedTypes = new Set([...atomicTypes, "list", "data.frame", "tibble", "class"]);

function inferObjectType(node) {
  const current = unwrapNode(node);
  // Comments after a final expression are named Tree-sitter nodes, but
  // don't change the value of an R command block.
  if (current?.type === "comment" && node?.type === "braced_expression") {
    const last = node.namedChildren.filter((child) => child.type !== "comment").at(-1);
    return last ? inferObjectType(last) : null;
  }
  if (!current) return null;
  if (isStringNode(current)) return "character";
  if (current.type === "integer" || /^(?:NA_integer_|[0-9]+L)$/.test(current.text)) return "integer";
  if (current.type === "float" || /^(?:NA_real_|Inf|NaN)$/.test(current.text)) return "numeric";
  if (/^(?:TRUE|FALSE|NA)$/.test(current.text)) return "logical";
  if (current.text === "NA_character_") return "character";
  const call = getCallName(current);
  const baseCall = call?.replace(/^base::/, "");
  if ([...atomicTypes, "list", "data.frame"].includes(baseCall)) return baseCall;
  if (baseCall === "double" || baseCall === "as.double" || baseCall === "as.numeric") return "numeric";
  if (["as.integer", "as.character", "as.logical", "as.list", "as.data.frame"].includes(baseCall)) {
    return baseCall.slice(3);
  }
  if (["tibble", "tibble::tibble", "tibble::as_tibble", "tibble::tribble",
    "readr::read_csv", "readr::read_tsv"].includes(call)) return "tibble";
  if (["read.csv", "utils::read.csv", "read.table", "utils::read.table",
    "DBI::dbGetQuery"].includes(call)) return "data.frame";
  if (["data.table::data.table", "data.table::as.data.table"].includes(call)) return "data.table";
  if (call === "data.table::fread") {
    // The omitted option can come from getOption(), so infer only an explicit value.
    const output = unpackArguments(current).find((argument) => argument.name === "data.table")?.value?.text;
    return output === "FALSE" ? "data.frame" : output === "TRUE" ? "data.table" : null;
  }
  if (baseCall === "structure") {
    const classValue = unpackArguments(current).find((a) => a.name === "class")?.value;
    const className = isStringNode(classValue) ? getStringValue(classValue) : null;
    if (className === "data.frame") return "data.frame";
    return className || null;
  }
  if (baseCall === "c") {
    const types = unpackArguments(current).map((argument) => inferObjectType(argument.value));
    if (types.some((type) => type === "list")) return types.every((type) => type === "list" || atomicTypes.includes(type)) ? "list" : null;
    if (!types.length || types.some((type) => !atomicTypes.includes(type))) return null;
    return atomicTypes[Math.max(...types.map((type) => atomicTypes.indexOf(type)))];
  }
  return null;
}

const displayTypes = {
  __proto__: null, list: "list", numeric: "numeric", double: "numeric", character: "character",
  logical: "logical", integer: "integer", "data.frame": "data.frame", "data.table": "data.frame",
  tibble: "tibble", tbl_df: "tibble"
};
const classAliases = { __proto__: null, double: "numeric", tbl_df: "tibble" };

function targetOutputClass(target, recorded) {
  const declared = target?.outputClass;
  const inferred = target?.inferredObjectType;
  const detected = recorded?.className || recorded?.type || inferred;
  const output = declared || detected;
  if (!output) return {};
  const objectType = displayTypes[output] || "class";
  const hasConflict = declared && detected && detected !== "class"
    && (classAliases[declared] || declared) !== (classAliases[detected] || detected);
  const detectionMethod = recorded ? "recorded" : "inferred";
  return {
    objectType,
    objectTypeSource: declared ? "declared" : detectionMethod,
    ...(declared || output !== "class" ? { outputClass: output } : {}),
    ...(hasConflict ? {
      classWarning: `Target '${target.name}' declares output class '${declared}', but its ${detectionMethod} class is '${detected}'. Showing the declared class.`
    } : {})
  };
}

function readObjectTypes(root, metadata) {
  const result = new Map();
  try {
    const file = path.join(root, "_targets", "meta", "tarborist_object_types");
    const info = fs.statSync(file);
    if (!info.isFile() || info.size > 2 * 1024 * 1024) return result;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const [name, hash, type, className] = line.split("\t");
      if (hash && supportedTypes.has(type) && metadata?.get(name)?.raw?.data === hash) {
        result.set(name, { type, className: className || undefined });
      }
    }
  } catch (_error) {
    // The optional cache is never required for static graphing.
  }
  return result;
}

module.exports = { inferObjectType, readObjectTypes, targetOutputClass };
