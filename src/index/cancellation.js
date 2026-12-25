"use strict";

// A deliberately small, non-executing interpreter for scalar guard expressions.
// Unknown values remain unknown: no R process, environment lookup, file read,
// arbitrary function call, vector recycling, or numeric/string coercion.
const { getCallName, unpackArguments, isStringNode, getStringValue } = require("../parser/ast");

function scalarValue(node, lookup, shadowed = () => false, depth = 0) {
  if (!node || node.hasError || depth > 128) return undefined;
  const field = (name) => node.childForFieldName(name);
  const resolve = (child) => scalarValue(child, lookup, shadowed, depth + 1);
  if (node.type === "true") return true;
  if (node.type === "false") return false;
  if (node.type === "identifier") return lookup(node.text);
  if (isStringNode(node)) {
    // R's escape and raw-string rules are not JavaScript's string rules.
    // Only accept ordinary, unescaped scalar strings.
    if (!/^(['"])[^\\\r\n]*\1$/.test(node.text) || node.text.includes("\\")) return undefined;
    return getStringValue(node) ?? undefined;
  }
  if (["integer", "float"].includes(node.type)) {
    const text = node.text;
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?L?$/.test(text)) return undefined;
    const number = Number(text.replace(/L$/, ""));
    if (!Number.isFinite(number) || (text.endsWith("L") && (!Number.isInteger(number) || number > 2147483647))) return undefined;
    return number;
  }
  if (["parenthesized_expression", "expression", "braced_expression"].includes(node.type)) {
    const children = node.namedChildren.filter((child) => child.type !== "comment");
    return children.length === 1 ? resolve(children[0]) : undefined;
  }
  if (node.type === "unary_operator") {
    const operator = field("operator")?.text;
    if (shadowed(operator)) return undefined;
    const rhs = resolve(field("rhs"));
    if (operator === "!" && typeof rhs === "boolean") return !rhs;
    if (["+", "-"].includes(operator) && typeof rhs === "number") return operator === "-" ? -rhs : rhs;
    return undefined;
  }
  if (node.type === "call") {
    const callee = getCallName(node);
    const name = callee?.replace(/^base::/, "");
    if (!["isTRUE", "isFALSE"].includes(name) || (callee === name && shadowed(name))) return undefined;
    const args = unpackArguments(node);
    if (args.length !== 1 || (args[0].name && args[0].name !== "x")) return undefined;
    const result = resolve(args[0].node.childForFieldName("value"));
    return result === undefined ? undefined : name === "isTRUE" ? result === true : result === false;
  }
  if (node.type !== "binary_operator") return undefined;
  const operator = field("operator")?.text;
  if (shadowed(operator)) return undefined;
  const lhs = resolve(field("lhs"));
  // Preserve R's actual left-to-right short circuit; never inspect a
  // runtime operand just because the other side could determine the result.
  if (operator === "&&" && lhs === false) return false;
  if (operator === "||" && lhs === true) return true;
  const rhs = resolve(field("rhs"));
  if (lhs === undefined || rhs === undefined || typeof lhs !== typeof rhs) return undefined;
  if (typeof lhs === "boolean") {
    if (operator === "&&" || operator === "&") return lhs && rhs;
    if (operator === "||" || operator === "|") return lhs || rhs;
  }
  if (operator === "==") return lhs === rhs;
  if (operator === "!=") return lhs !== rhs;
  // R orders strings according to locale; only order finite numbers.
  if (typeof lhs !== "number") return undefined;
  switch (operator) {
    case "<": return lhs < rhs;
    case "<=": return lhs <= rhs;
    case ">": return lhs > rhs;
    case ">=": return lhs >= rhs;
    default: return undefined;
  }
}

function isCancelCall(node) {
  return ["tar_cancel", "targets::tar_cancel"].includes(getCallName(node));
}

function containsCancel(node) {
  if (!node) return false;
  const pending = [node];
  while (pending.length) {
    const current = pending.pop();
    if (isCancelCall(current)) return true;
    for (const child of current.namedChildren) pending.push(child);
  }
  return false;
}

// Visit only command positions known to execute eagerly. A guard inside a
// function, quoted/lazy argument, loop or unresolved branch is marked but
// never assumed to run. Opaque preceding statements might return or mutate
// bindings, so they prevent a later guard from being resolved.
function analyzeCommand(node, lookup, shadowed) {
  if (!containsCancel(node)) return null;
  const local = new Map();
  const localLookup = (name) => local.has(name) ? local.get(name) : lookup(name);
  const localShadowed = (name) => local.has(name) || shadowed(name);
  const value = (expression) => scalarValue(expression, localLookup, localShadowed);
  function visit(current, depth = 0, needAfter = false) {
    if (!current || current.hasError || depth > 128) return "unknown";
    if (isCancelCall(current)) {
      if (getCallName(current) === "tar_cancel" && localShadowed("tar_cancel")) return "unknown";
      const args = unpackArguments(current);
      const raw = args[0]?.node.childForFieldName("value");
      const noArgs = !args.length && current.childForFieldName("arguments")?.namedChildren.every((child) => child.type === "comment");
      const condition = noArgs ? true
        : args.length === 1 && (!args[0].name || args[0].name === "condition") ? value(raw) : undefined;
      return condition === true ? "true" : condition === false ? "false" : "unknown";
    }
    if (["braced_expression", "parenthesized_expression", "expression"].includes(current.type)) {
      const children = current.namedChildren.filter((child) => child.type !== "comment");
      // Only walk a sequence until the last explicit guard; later work is
      // irrelevant to whether an earlier guard cancels.
      const last = needAfter ? children.length - 1 : children.findLastIndex(containsCancel);
      for (let i = 0; i <= last; i++) {
        const result = visit(children[i], depth + 1, needAfter || i < last);
        if (result !== "false") return result;
      }
      return "false";
    }
    if (current.type === "if_statement") {
      const condition = value(current.childForFieldName("condition"));
      if (typeof condition !== "boolean") return "unknown";
      const branch = current.childForFieldName(condition ? "consequence" : "alternative");
      return branch && (needAfter || containsCancel(branch)) ? visit(branch, depth + 1, needAfter) : "false";
    }
    if (current.type === "binary_operator") {
      const operator = current.childForFieldName("operator")?.text;
      const lhs = current.childForFieldName("lhs");
      const rhs = current.childForFieldName("rhs");
      if (["<-", "="].includes(operator) && lhs?.type === "identifier" && !containsCancel(rhs)) {
        const result = value(rhs);
        local.set(lhs.text, result);
        // Unknown calls may change control flow or global bindings.
        return result === undefined ? "unknown" : "false";
      }
    }
    return !containsCancel(current) && (!needAfter || value(current) !== undefined) ? "false" : "unknown";
  }
  return visit(node);
}

// Resolve simple literal/boolean target commands and aliases on demand. Never
// inspect the store or assume the current value of a dynamic branch/custom cue.
function annotateCancellation(targets, graph, globals, exportedSymbols) {
  const memo = new Map();
  const visiting = new Set();
  const names = new Set([...exportedSymbols.keys()].map((name) => name.replace(/^\x60|\x60$/g, "")));
  const shadowed = (name) => names.has(name) || targets.has(name);
  function fixedValue(name, depth = 0) {
    if (!targets.has(name)) return globals.get(name);
    if (memo.has(name)) return memo.get(name);
    const target = targets.get(name);
    if (depth > 128 || visiting.has(name) || target.options?.cue || target._analysis?.patternNode || target.generated) return undefined;
    visiting.add(name);
    const result = scalarValue(target._analysis?.commandNode, (symbol) => fixedValue(symbol, depth + 1), shadowed);
    visiting.delete(name);
    memo.set(name, result);
    return result;
  }
  const pending = [];
  for (const target of targets.values()) {
    const analysis = target._analysis;
    if (!analysis || !containsCancel(analysis.commandNode)) continue;
    // Dynamic branch values and tar_map templates may differ per instance.
    // The guard remains marked, but only unambiguous static commands gray out.
    target.cancelGuard = target.generated || analysis.patternNode
      ? "unknown" : analyzeCommand(analysis.commandNode, fixedValue, shadowed);
    if (target.cancelGuard === "true") {
      target.predictedCancellation = { kind: "guard", target: target.name };
      pending.push(target.name);
    }
  }
  // Propagate a predicted cancellation only along actual dependency edges.
  // Record one origin per affected target, even in a partial/cyclic graph.
  for (let i = 0; i < pending.length; i++) {
    const parent = targets.get(pending[i]);
    for (const name of graph.upstreamToDownstream.get(parent.name) || []) {
      const target = targets.get(name);
      if (!target || target.predictedCancellation) continue;
      target.predictedCancellation = { kind: "upstream", target: parent.predictedCancellation.target };
      pending.push(name);
    }
  }
}

module.exports = { scalarValue, annotateCancellation };
