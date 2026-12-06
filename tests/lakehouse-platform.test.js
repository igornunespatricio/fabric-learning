const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const platformPath = path.join(
  __dirname,
  "..",
  "LabLakehouse.Lakehouse",
  ".platform",
);

test("Lakehouse platform metadata has the expected scaffold identity", () => {
  const platform = JSON.parse(fs.readFileSync(platformPath, "utf8"));

  assert.equal(platform.metadata.type, "Lakehouse");
  assert.equal(platform.metadata.displayName, "LabLakehouse");
  assert.equal(
    platform.config.logicalId,
    "1c3cc0f8-0304-436f-b922-8312170c1ba6",
  );
});
