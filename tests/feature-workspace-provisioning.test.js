const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const evidencePath = path.join(
  __dirname,
  "..",
  "tasks",
  "04-feature-workspace-provisioning-proof.evidence.json",
);

test("feature workspace provisioning proof has auditable evidence", () => {
  const evidence = JSON.parse(fs.readFileSync(evidencePath, "utf8"));

  assert.equal(evidence.repository, "igornunespatricio/fabric-learning");
  assert.equal(evidence.sourceBranch, "development");
  assert.equal(evidence.proofBranch, "feature/provisioning-proof");
  assert.equal(evidence.status, "partial");
  assert.equal(
    evidence.sourceWorkspaceId,
    "654c80bb-240e-4851-959b-3568263eacf7",
  );
  assert.ok(evidence.sourceWorkspaceName);
  assert.equal(
    evidence.capacityId,
    "6eb98880-abd5-4dba-98cc-a6529df5951b",
  );
  assert.equal(
    evidence.tenantId,
    "eade29a1-4124-4878-b1fc-1da2776269da",
  );
  assert.ok(
    ["blocked", "ui-branch-out", "workspace-relation-api"].includes(
      evidence.provisioningMethod,
    ),
  );
  assert.equal(typeof evidence.apiPreviewStatus, "string");
  assert.equal(typeof evidence.uiFallbackTested, "boolean");
  assert.ok(evidence.goNoGoDecision);
  assert.equal(typeof evidence.cleanupProofOwned, "boolean");
  assert.equal(typeof evidence.testProdUnaffected, "boolean");
});
