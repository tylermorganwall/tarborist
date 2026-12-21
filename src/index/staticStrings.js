"use strict";

const {
  getCallName,
  getStringValue,
  isStringNode,
  unpackArguments,
  unwrapNode
} = require("../parser/ast");

// Interpret only literal strings, prior static bindings and simple base-R
// string constructors. Never resolve paths by running the pipeline or R.
function resolveStaticStrings(node, env) {
  const current = unwrapNode(node);
  if (!current) {
    return null;
  }
  if (isStringNode(current)) {
    const value = getStringValue(current);
    return typeof value === "string" ? [value] : null;
  }
  if (current.type === "identifier") {
    const binding = env.get(current.text);
    return binding?.kind === "StaticStrings" ? binding.values : null;
  }
  const callee = getCallName(current);
  const name = callee?.replace(/^base::/, "");
  if (!["c", "file.path", "paste0"].includes(name)) {
    return null;
  }
  // Respect a locally redefined function instead of interpreting it as base R.
  if (callee === name && env.has(name)) {
    return null;
  }
  const args = unpackArguments(current);
  if (!args.length || args.some((argument) => argument.name)) {
    return null;
  }
  const values = args.map((argument) => resolveStaticStrings(argument.value, env));
  if (values.some((value) => !value)) {
    return null;
  }
  if (name === "c") {
    return values.flat();
  }
  if (values.some((value) => value.length !== 1)) {
    return null;
  }
  // R's file.path() skips empty components and defaults to '/' on all hosts.
  const parts = values.map(([value]) => value);
  return [name === "paste0" ? parts.join("") : parts.filter(Boolean).join("/")];
}

module.exports = { resolveStaticStrings };
