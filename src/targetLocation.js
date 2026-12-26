"use strict";

const path = require("node:path");

// Keep editor, graph, and console navigation consistent for generated targets.
function getTargetLocation(target) {
  if (target && target.generated && target.generator) {
    return {
      file: target.generator.file,
      range: target.generator.range
    };
  }

  return {
    file: target.file,
    range: target.nameRange
  };
}

function isValidTargetLocation(location) {
  const start = location.range?.start;
  return typeof location.file === "string" && path.isAbsolute(location.file)
    && Number.isSafeInteger(start?.line) && start.line >= 0
    && Number.isSafeInteger(start?.character) && start.character >= 0;
}

module.exports = {
  getTargetLocation,
  isValidTargetLocation
};
