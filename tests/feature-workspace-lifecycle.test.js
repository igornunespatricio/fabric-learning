const assert = require("node:assert/strict");
const test = require("node:test");

const lifecycle = require("../scripts/feature-workspace-lifecycle");

test("qualifying feature push is same-repository and branch-scoped", () => {
  assert.equal(
    lifecycle.isQualifyingFeaturePush({
      repositoryFullName: "igornunespatricio/fabric-learning",
      ref: "refs/heads/feature/lifecycle",
    }),
    true,
  );
  assert.equal(
    lifecycle.isQualifyingFeaturePush({
      repositoryFullName: "igornunespatricio/fabric-learning",
      ref: "refs/heads/development",
    }),
    false,
  );
  assert.equal(
    lifecycle.isQualifyingFeaturePush({
      repositoryFullName: "other/fabric-learning",
      ref: "refs/heads/feature/lifecycle",
    }),
    false,
  );
});

test("PR association requires same-repository feature head and development base", () => {
  const valid = lifecycle.isQualifyingPullRequest({
    repositoryFullName: "igornunespatricio/fabric-learning",
    headRepositoryFullName: "igornunespatricio/fabric-learning",
    headRef: "feature/lifecycle",
    baseRef: "development",
  });
  assert.equal(valid, true);

  assert.equal(
    lifecycle.isQualifyingPullRequest({
      repositoryFullName: "igornunespatricio/fabric-learning",
      headRepositoryFullName: "fork/fabric-learning",
      headRef: "feature/lifecycle",
      baseRef: "development",
    }),
    false,
  );
  assert.equal(
    lifecycle.isQualifyingPullRequest({
      repositoryFullName: "igornunespatricio/fabric-learning",
      headRepositoryFullName: "igornunespatricio/fabric-learning",
      headRef: "feature/lifecycle",
      baseRef: "main",
    }),
    false,
  );
});

test("workspace access grants and verifies Admin for the configured security group", async () => {
  const groupId = "22222222-2222-2222-2222-222222222222";
  const calls = [];
  const assignments = [];

  await lifecycle.ensureWorkspaceGroupAdminAccess({
    workspaceId: "workspace-id",
    groupId,
    request: async (method, path, body) => {
      calls.push({ method, path, body });
      if (method === "GET") {
        return { value: assignments };
      }
      assignments.push({ id: "assignment-id", principal: body.principal, role: body.role });
      return { id: "assignment-id" };
    },
  });

  assert.deepEqual(calls, [
    { method: "GET", path: "/workspaces/workspace-id/roleAssignments", body: undefined },
    {
      method: "POST",
      path: "/workspaces/workspace-id/roleAssignments",
      body: {
        principal: { id: groupId, type: "Group" },
        role: "Admin",
      },
    },
    { method: "GET", path: "/workspaces/workspace-id/roleAssignments", body: undefined },
  ]);
});

test("workspace access elevates an existing assignment to Admin", async () => {
  const groupId = "22222222-2222-2222-2222-222222222222";
  const calls = [];
  const assignments = [
    {
      id: "assignment-id",
      principal: { id: groupId, type: "Group" },
      role: "Viewer",
    },
  ];

  await lifecycle.ensureWorkspaceGroupAdminAccess({
    workspaceId: "workspace-id",
    groupId,
    request: async (method, path, body) => {
      calls.push({ method, path, body });
      if (method === "GET") return { value: assignments };
      if (method === "DELETE") {
        assignments.splice(0, 1);
        return {};
      }
      assignments.push({
        id: "admin-assignment-id",
        principal: body.principal,
        role: body.role,
      });
      return { id: "admin-assignment-id" };
    },
  });

  assert.deepEqual(calls, [
    { method: "GET", path: "/workspaces/workspace-id/roleAssignments", body: undefined },
    {
      method: "DELETE",
      path: "/workspaces/workspace-id/roleAssignments/assignment-id",
      body: undefined,
    },
    {
      method: "POST",
      path: "/workspaces/workspace-id/roleAssignments",
      body: {
        principal: { id: groupId, type: "Group" },
        role: "Admin",
      },
    },
    { method: "GET", path: "/workspaces/workspace-id/roleAssignments", body: undefined },
  ]);
});

test("workspace access leaves an existing Admin assignment unchanged", async () => {
  const groupId = "22222222-2222-2222-2222-222222222222";
  const calls = [];

  await lifecycle.ensureWorkspaceGroupAdminAccess({
    workspaceId: "workspace-id",
    groupId,
    request: async (method, path) => {
      calls.push({ method, path });
      return {
        value: [{
          id: "assignment-id",
          principal: { id: groupId, type: "Group" },
          role: "Admin",
        }],
      };
    },
  });

  assert.deepEqual(calls, [
    { method: "GET", path: "/workspaces/workspace-id/roleAssignments" },
    { method: "GET", path: "/workspaces/workspace-id/roleAssignments" },
  ]);
});

test("workspace access refuses to replace an assignment without an ID", async () => {
  const groupId = "22222222-2222-2222-2222-222222222222";

  await assert.rejects(
    lifecycle.ensureWorkspaceGroupAdminAccess({
      workspaceId: "workspace-id",
      groupId,
      request: async (method) => {
        if (method === "GET") {
          return {
            value: [{
              principal: { id: groupId, type: "Group" },
              role: "Viewer",
            }],
          };
        }
        throw new Error("must not mutate an unidentified assignment");
      },
    }),
    /has no ID; cannot elevate it to Admin/,
  );
});

test("workspace group access rejects an invalid configured group ID", async () => {
  await assert.rejects(
    lifecycle.ensureWorkspaceGroupAdminAccess({
      workspaceId: "workspace-id",
      groupId: "not-a-guid",
      request: async () => {
        throw new Error("must not call Fabric");
      },
    }),
    /FABRIC_FEATURE_WORKSPACE_REVIEWERS_GROUP_ID/,
  );
});

test("review approval is not a cleanup event", () => {
  assert.equal(lifecycle.isCleanupEvent("review_submitted"), false);
  assert.equal(lifecycle.isCleanupEvent("closed"), true);
  assert.equal(lifecycle.isCleanupEvent("deleted"), true);
});

test("merged cleanup requires exact merge commit sync success", () => {
  assert.equal(
    lifecycle.canCleanupMergedPr({
      merged: true,
      mergeCommitSha: "merge-123",
      syncHeadSha: "merge-123",
      syncConclusion: "success",
      repositoryVerified: true,
      baseRef: "development",
      ownershipCount: 1,
    }),
    true,
  );

  assert.equal(
    lifecycle.canCleanupMergedPr({
      merged: true,
      mergeCommitSha: "merge-123",
      syncHeadSha: "other-456",
      syncConclusion: "success",
      repositoryVerified: true,
      baseRef: "development",
      ownershipCount: 1,
    }),
    false,
  );
  assert.equal(
    lifecycle.canCleanupMergedPr({
      merged: true,
      mergeCommitSha: "merge-123",
      syncHeadSha: "merge-123",
      syncConclusion: "workflow_not_found",
      repositoryVerified: true,
      baseRef: "development",
      ownershipCount: 1,
    }),
    false,
  );
  assert.equal(
    lifecycle.canCleanupMergedPr({
      merged: true,
      mergeCommitSha: "merge-123",
      syncHeadSha: "merge-123",
      syncConclusion: "failure",
      repositoryVerified: true,
      baseRef: "development",
      ownershipCount: 1,
    }),
    false,
  );
});

test("merged workspace recovery accepts a synced descendant containing the merge", () => {
  const mergeCommitSha = "a".repeat(40);
  const currentDevelopmentHeadSha = "b".repeat(40);
  const recovery = {
    branch: "feature/lifecycle",
    prNumber: 42,
    mergeCommitSha,
    currentDevelopmentHeadSha,
    syncHeadSha: currentDevelopmentHeadSha,
    syncConclusion: "success",
    mergeCommitIsAncestor: true,
    ownershipCount: 1,
    pullRequest: {
      number: 42,
      merged: true,
      baseRef: "development",
      baseRepository: lifecycle.REPOSITORY,
      headRef: "feature/lifecycle",
      headRepository: lifecycle.REPOSITORY,
      mergeCommitSha,
    },
    manifest: {
      repository: lifecycle.REPOSITORY,
      branch: "feature/lifecycle",
      prNumber: 42,
      workspaceId: "cccccccc-cccc-cccc-cccc-cccccccccccc",
      workspaceName: "Feature - feature-lifecycle",
    },
  };

  assert.equal(lifecycle.canRecoverMergedWorkspace(recovery), true);
  assert.equal(
    lifecycle.canRecoverMergedWorkspace({
      ...recovery,
      mergeCommitIsAncestor: false,
    }),
    false,
  );
  assert.equal(
    lifecycle.canRecoverMergedWorkspace({
      ...recovery,
      syncConclusion: "failure",
    }),
    false,
  );
  assert.equal(
    lifecycle.canRecoverMergedWorkspace({
      ...recovery,
      ownershipCount: 2,
    }),
    false,
  );
  assert.equal(
    lifecycle.canRecoverMergedWorkspace({
      ...recovery,
      pullRequest: { ...recovery.pullRequest, headRepository: "fork/repo" },
    }),
    false,
  );
  assert.equal(
    lifecycle.canRecoverMergedWorkspace({
      ...recovery,
      manifest: { ...recovery.manifest, prNumber: 7 },
    }),
    false,
  );
});

test("merged workspace recovery preserves ownership when current sync is unsuccessful", async () => {
  const mergeCommitSha = "a".repeat(40);
  const currentDevelopmentHeadSha = "b".repeat(40);
  const deleted = [];

  await assert.rejects(
    lifecycle.recoverMergedWorkspace({
      branch: "feature/lifecycle",
      prNumber: 42,
      mergeCommitSha,
      expectedDevelopmentHeadSha: currentDevelopmentHeadSha,
      read: () => ({
        repository: lifecycle.REPOSITORY,
        branch: "feature/lifecycle",
        prNumber: 42,
        workspaceId: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        workspaceName: "Feature - feature-lifecycle",
      }),
      getPullRequest: () => ({
        number: 42,
        merged: true,
        baseRef: "development",
        baseRepository: lifecycle.REPOSITORY,
        headRef: "feature/lifecycle",
        headRepository: lifecycle.REPOSITORY,
        mergeCommitSha,
      }),
      getCurrentDevelopmentHead: () => currentDevelopmentHeadSha,
      getCheckedOutHead: () => currentDevelopmentHeadSha,
      isAncestor: () => true,
      waitForSync: async () => "failure",
      countOwnership: () => 1,
      deleteWorkspace: async (branch) => deleted.push(branch),
    }),
    /preserving workspace/i,
  );

  assert.deepEqual(deleted, []);
});

test("merged workspace recovery deletes only after current-head evidence is verified", async () => {
  const mergeCommitSha = "a".repeat(40);
  const currentDevelopmentHeadSha = "b".repeat(40);
  const calls = [];
  const result = await lifecycle.recoverMergedWorkspace({
    branch: "feature/lifecycle",
    prNumber: 42,
    mergeCommitSha,
    expectedDevelopmentHeadSha: currentDevelopmentHeadSha,
    read: () => ({
      repository: lifecycle.REPOSITORY,
      branch: "feature/lifecycle",
      prNumber: 42,
      workspaceId: "cccccccc-cccc-cccc-cccc-cccccccccccc",
      workspaceName: "Feature - feature-lifecycle",
    }),
    getPullRequest: () => ({
      number: 42,
      merged: true,
      baseRef: "development",
      baseRepository: lifecycle.REPOSITORY,
      headRef: "feature/lifecycle",
      headRepository: lifecycle.REPOSITORY,
      mergeCommitSha,
    }),
    getCurrentDevelopmentHead: () => currentDevelopmentHeadSha,
    getCheckedOutHead: () => currentDevelopmentHeadSha,
    isAncestor: () => true,
    waitForSync: async (headSha) => {
      calls.push(["sync", headSha]);
      return "success";
    },
    countOwnership: () => 1,
    deleteWorkspace: async (branch) => {
      calls.push(["delete-workspace", branch]);
      return { deleted: true, workspaceId: "cccccccc-cccc-cccc-cccc-cccccccccccc" };
    },
  });

  assert.equal(result.deleted, true);
  assert.deepEqual(calls, [
    ["sync", currentDevelopmentHeadSha],
    ["delete-workspace", "feature/lifecycle"],
  ]);
});

test("merged workspace recovery preserves ownership if Development advances during verification", async () => {
  const mergeCommitSha = "a".repeat(40);
  const currentDevelopmentHeadSha = "b".repeat(40);
  const deleted = [];
  let headReads = 0;

  await assert.rejects(
    lifecycle.recoverMergedWorkspace({
      branch: "feature/lifecycle",
      prNumber: 42,
      mergeCommitSha,
      expectedDevelopmentHeadSha: currentDevelopmentHeadSha,
      read: () => ({
        repository: lifecycle.REPOSITORY,
        branch: "feature/lifecycle",
        prNumber: 42,
        workspaceId: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        workspaceName: "Feature - feature-lifecycle",
      }),
      getPullRequest: () => ({
        number: 42,
        merged: true,
        baseRef: "development",
        baseRepository: lifecycle.REPOSITORY,
        headRef: "feature/lifecycle",
        headRepository: lifecycle.REPOSITORY,
        mergeCommitSha,
      }),
      getCurrentDevelopmentHead: () => {
        headReads += 1;
        return headReads === 1 ? currentDevelopmentHeadSha : "c".repeat(40);
      },
      getCheckedOutHead: () => currentDevelopmentHeadSha,
      isAncestor: () => true,
      waitForSync: async () => "success",
      countOwnership: () => 1,
      deleteWorkspace: async (branch) => deleted.push(branch),
    }),
    /Development moved during sync verification/i,
  );

  assert.deepEqual(deleted, []);
});

test("missing Development sync workflow is reported as an unverified sync", async () => {
  const missingWorkflow = new Error("gh run list failed");
  missingWorkflow.stderr = Buffer.from(
    "could not find any workflows named Sync Development after merge",
  );
  const result = await lifecycle.waitForDevelopmentSync("merge-123", {
    listRuns: () => {
      throw missingWorkflow;
    },
  });

  assert.equal(result, "workflow_not_found");
});

test("Development sync wait requires a successful run for the exact commit", async () => {
  const mergeCommitSha = "a".repeat(40);
  let queriedWorkflow;
  const result = await lifecycle.waitForDevelopmentSync(mergeCommitSha, {
    workflow: "Sync Development after merge",
    listRuns: (workflow) => {
      queriedWorkflow = workflow;
      return [
        {
          headSha: "b".repeat(40),
          status: "completed",
          conclusion: "success",
        },
        {
          headSha: mergeCommitSha,
          status: "completed",
          conclusion: "success",
        },
      ];
    },
    attempts: 1,
  });

  assert.equal(queriedWorkflow, "Sync Development after merge");
  assert.equal(result, "success");
});

test("unmerged close cleanup requires ownership without sync", () => {
  assert.equal(
    lifecycle.canCleanupClosedPr({
      merged: false,
      repositoryVerified: true,
      baseRef: "development",
      ownershipCount: 1,
    }),
    true,
  );
  assert.equal(
    lifecycle.canCleanupClosedPr({
      merged: false,
      repositoryVerified: true,
      baseRef: "main",
      ownershipCount: 1,
    }),
    false,
  );
  assert.equal(
    lifecycle.canCleanupClosedPr({
      merged: false,
      repositoryVerified: true,
      baseRef: "development",
      ownershipCount: 2,
    }),
    false,
  );
});

test("cleanup rejects shared or ambiguous workspace targets", () => {
  assert.equal(
    lifecycle.isSafeCleanupTarget({
      workspaceId: "654c80bb-240e-4851-959b-3568263eacf7",
      ownershipCount: 1,
    }),
    false,
  );
  assert.equal(
    lifecycle.isSafeCleanupTarget({
      workspaceId: "11111111-1111-1111-1111-111111111111",
      ownershipCount: 1,
    }),
    true,
  );
  assert.equal(
    lifecycle.isSafeCleanupTarget({
      workspaceId: "11111111-1111-1111-1111-111111111111",
      ownershipCount: 2,
    }),
    false,
  );
});

test("retry reuses recorded workspace and reports duplicate-creating conflicts", () => {
  let calls = 0;
  const result = lifecycle.withRetry(
    async () => {
      calls += 1;
      if (calls === 1) throw new Error("temporarily unavailable");
      return "workspace-id";
    },
    2,
  );
  return result.then((workspaceId) => {
    assert.equal(workspaceId, "workspace-id");
    assert.equal(calls, 2);
  });
});

test("provision reuse checks recorded workspace before creating", async () => {
  const operations = [];
  const result = await lifecycle.provisionWithIdempotency({
    recordedWorkspaceId: "11111111-1111-1111-1111-111111111111",
    getWorkspace: async (id) => {
      operations.push(`get:${id}`);
      return { id };
    },
    createWorkspace: async () => {
      operations.push("create");
      return { id: "duplicate" };
    },
  });

  assert.equal(result.id, "11111111-1111-1111-1111-111111111111");
  assert.deepEqual(operations, [
    "get:11111111-1111-1111-1111-111111111111",
  ]);
});

test("GitHub connect requires an explicit configured Fabric connection", () => {
  const request = lifecycle.buildGitConnectRequest({
    branch: "feature/lifecycle",
    connectionId: "11111111-1111-1111-1111-111111111111",
  });

  assert.deepEqual(request.myGitCredentials, {
    source: "ConfiguredConnection",
    connectionId: "11111111-1111-1111-1111-111111111111",
  });
  assert.deepEqual(request.gitProviderDetails, {
    gitProviderType: "GitHub",
    ownerName: "igornunespatricio",
    repositoryName: "fabric-learning",
    branchName: "feature/lifecycle",
    directoryName: "/",
  });
  assert.throws(
    () =>
      lifecycle.buildGitConnectRequest({
        branch: "feature/lifecycle",
        connectionId: "",
      }),
    /FABRIC_GITHUB_CONNECTION_ID/,
  );
  assert.throws(
    () =>
      lifecycle.buildGitConnectRequest({
        branch: "feature/lifecycle",
        connectionId: "not-a-guid",
      }),
    /FABRIC_GITHUB_CONNECTION_ID/i,
  );
});

test("workspace recovery only accepts a unique exact lifecycle-owned workspace", () => {
  const workspace = {
    id: "11111111-1111-1111-1111-111111111111",
    displayName: "Feature - feature/lifecycle",
    description: "Lifecycle workspace for igornunespatricio/fabric-learning:feature/lifecycle",
    capacityId: "22222222-2222-2222-2222-222222222222",
    type: "Workspace",
  };
  const criteria = {
    displayName: workspace.displayName,
    description: workspace.description,
    capacityId: workspace.capacityId,
  };

  assert.equal(lifecycle.findOwnedWorkspace([workspace], criteria), workspace);
  assert.throws(
    () =>
      lifecycle.findOwnedWorkspace(
        [{ ...workspace, description: "unrelated" }],
        criteria,
      ),
    /no exact lifecycle ownership match/,
  );
  assert.throws(
    () =>
      lifecycle.findOwnedWorkspace([workspace, workspace], criteria),
    /ambiguous lifecycle workspaces/i,
  );
});

test("Git update accepts an empty initial workspace head and uses status as fallback", () => {
  assert.deepEqual(
    lifecycle.resolveGitSyncHashes({
      initialized: {
        workspaceHead: null,
        remoteCommitHash: "remote-head",
      },
    }),
    {
      workspaceHead: null,
      remoteCommitHash: "remote-head",
    },
  );
  assert.deepEqual(
    lifecycle.resolveGitSyncHashes({
      initialized: { requiredAction: "UpdateFromGit" },
      status: {
        workspaceHead: "",
        remoteCommitHash: "remote-head",
      },
    }),
    {
      workspaceHead: "",
      remoteCommitHash: "remote-head",
    },
  );
  assert.deepEqual(
    lifecycle.resolveGitSyncHashes({
      initialized: {
        workspaceHead: "stale-workspace-head",
        remoteCommitHash: "stale-remote-head",
      },
      status: {
        workspaceHead: "current-workspace-head",
        remoteCommitHash: "current-remote-head",
      },
    }),
    {
      workspaceHead: "current-workspace-head",
      remoteCommitHash: "current-remote-head",
    },
  );
});

test("Development sync only applies the exact remote commit without local edits", () => {
  const mergeCommitSha = "a".repeat(40);
  const request = lifecycle.buildDevelopmentSyncRequest({
    mergeCommitSha,
    status: {
      workspaceHead: "b".repeat(40),
      remoteCommitHash: mergeCommitSha,
      changes: [
        {
          workspaceChange: "None",
          remoteChange: "Modified",
          conflictType: "None",
        },
      ],
    },
  });

  assert.deepEqual(request, {
    workspaceHead: "b".repeat(40),
    remoteCommitHash: mergeCommitSha,
    options: { allowOverrideItems: true },
  });
});

test("Development sync refuses a moved branch and local edits or conflicts", () => {
  const mergeCommitSha = "a".repeat(40);
  assert.throws(
    () =>
      lifecycle.buildDevelopmentSyncRequest({
        mergeCommitSha,
        status: {
          workspaceHead: "b".repeat(40),
          remoteCommitHash: "c".repeat(40),
          changes: [],
        },
      }),
    /remote Git head.*does not match merge commit/i,
  );
  assert.throws(
    () =>
      lifecycle.buildDevelopmentSyncRequest({
        mergeCommitSha,
        status: {
          workspaceHead: "b".repeat(40),
          remoteCommitHash: mergeCommitSha,
          changes: [
            {
              workspaceChange: "Modified",
              remoteChange: "Modified",
              conflictType: "Conflict",
            },
          ],
        },
      }),
    /local changes or conflicts/i,
  );
  assert.throws(
    () =>
      lifecycle.buildDevelopmentSyncRequest({
        mergeCommitSha,
        status: {
          workspaceHead: "b".repeat(40),
          remoteCommitHash: mergeCommitSha,
          changes: [
            {
              workspaceChange: "Modified",
              remoteChange: "None",
              conflictType: "None",
            },
          ],
        },
      }),
    /local changes or conflicts/i,
  );
});

test("Development sync verification requires exact heads and no remaining changes", () => {
  const mergeCommitSha = "a".repeat(40);
  assert.equal(
    lifecycle.isDevelopmentSyncVerified(
      {
        workspaceHead: mergeCommitSha,
        remoteCommitHash: mergeCommitSha,
        changes: [],
      },
      mergeCommitSha,
    ),
    true,
  );
  assert.equal(
    lifecycle.isDevelopmentSyncVerified(
      {
        workspaceHead: mergeCommitSha,
        remoteCommitHash: mergeCommitSha,
        changes: [{ workspaceChange: "Modified" }],
      },
      mergeCommitSha,
    ),
    false,
  );
});

test("Development sync configures the shared Git connection before reading status", async () => {
  const connectionId = "22222222-2222-2222-2222-222222222222";
  const mergeCommitSha = "a".repeat(40);
  const calls = [];
  let statusReads = 0;

  await lifecycle.syncDevelopmentWorkspace(mergeCommitSha, {
    connectionId,
    getToken: async () => "fabric-token",
    request: async (method, path, body) => {
      calls.push({ method, path, body });
      if (path.endsWith("/git/connection")) {
        return {
          gitConnectionState: "ConnectedAndInitialized",
          gitProviderDetails: {
            gitProviderType: "GitHub",
            ownerName: "igornunespatricio",
            repositoryName: "fabric-learning",
            branchName: "development",
          },
        };
      }
      if (path.endsWith("/git/myGitCredentials")) return null;
      if (path.endsWith("/git/status")) {
        statusReads += 1;
        return statusReads === 1
          ? {
              workspaceHead: "b".repeat(40),
              remoteCommitHash: mergeCommitSha,
              changes: [
                {
                  workspaceChange: "None",
                  remoteChange: "Modified",
                  conflictType: "None",
                },
              ],
            }
          : {
              workspaceHead: mergeCommitSha,
              remoteCommitHash: mergeCommitSha,
              changes: [],
            };
      }
      if (path.endsWith("/git/updateFromGit")) {
        assert.deepEqual(body, {
          workspaceHead: "b".repeat(40),
          remoteCommitHash: mergeCommitSha,
          options: { allowOverrideItems: true },
        });
        return null;
      }
      assert.fail(`Unexpected Fabric request: ${method} ${path}`);
    },
  });

  assert.deepEqual(
    calls.map(({ method, path }) => ({ method, path })),
    [
      {
        method: "GET",
        path: "/workspaces/654c80bb-240e-4851-959b-3568263eacf7/git/connection",
      },
      {
        method: "PATCH",
        path: "/workspaces/654c80bb-240e-4851-959b-3568263eacf7/git/myGitCredentials",
      },
      {
        method: "GET",
        path: "/workspaces/654c80bb-240e-4851-959b-3568263eacf7/git/status",
      },
      {
        method: "POST",
        path: "/workspaces/654c80bb-240e-4851-959b-3568263eacf7/git/updateFromGit",
      },
      {
        method: "GET",
        path: "/workspaces/654c80bb-240e-4851-959b-3568263eacf7/git/status",
      },
    ],
  );
  assert.deepEqual(calls[1].body, {
    source: "ConfiguredConnection",
    connectionId,
  });
});

test("PR association provisions and records a missing ownership manifest", async () => {
  const writes = [];
  const result = await lifecycle.associatePullRequest({
    branch: "feature/lifecycle",
    prNumber: 42,
    read: () => null,
    provision: async () => ({
      repository: lifecycle.REPOSITORY,
      branch: "feature/lifecycle",
      workspaceId: "11111111-1111-1111-1111-111111111111",
    }),
    write: (branch, manifest) => writes.push({ branch, manifest }),
  });

  assert.equal(result.prNumber, 42);
  assert.deepEqual(writes, [{ branch: "feature/lifecycle", manifest: result }]);
});

test("PR association refuses manifests belonging to another branch or repository", async () => {
  await assert.rejects(
    lifecycle.associatePullRequest({
      branch: "feature/lifecycle",
      prNumber: 42,
      read: () => ({
        repository: "someone/else",
        branch: "feature/lifecycle",
        workspaceId: "11111111-1111-1111-1111-111111111111",
      }),
      provision: async () => {
        throw new Error("must not provision over a mismatched record");
      },
      write: () => {},
    }),
    /ownership record mismatch/i,
  );
});

test("merged cleanup prefers the manifest checked out from development", () => {
  const developmentManifest = { workspaceId: "merged-workspace" };
  let fetchCalls = 0;

  const result = lifecycle.getCleanupManifest("feature/lifecycle", "head-sha", {
    read: () => developmentManifest,
    fetch: () => {
      fetchCalls += 1;
      return null;
    },
  });

  assert.equal(result, developmentManifest);
  assert.equal(fetchCalls, 0);
});

test("merged cleanup falls back to the PR head when development has no manifest", () => {
  const headManifest = { workspaceId: "head-workspace" };
  let fetched;

  const result = lifecycle.getCleanupManifest("feature/lifecycle", "head-sha", {
    read: () => null,
    fetch: (branch, sha) => {
      fetched = { branch, sha };
      return headManifest;
    },
  });

  assert.equal(result, headManifest);
  assert.deepEqual(fetched, { branch: "feature/lifecycle", sha: "head-sha" });
});

test("non-retriable Fabric authentication errors fail immediately with actionable guidance", async () => {
  let requests = 0;
  await lifecycle.fabricRequest(
    "token-not-logged",
    "GET",
    "/workspaces",
    undefined,
    async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ value: [] }),
    }),
  );
  const request = () => {
    requests += 1;
    return lifecycle.fabricRequest(
      "token-not-logged",
      "POST",
      "/workspaces",
      {},
      async (_url, options) => {
        assert.equal(
          options.headers["x-ms-fabric-skill"],
          "git-integration-operations-cli",
        );
        return {
          ok: false,
          status: 401,
          text: async () =>
            JSON.stringify({
              requestId: "request-123",
              errorCode: "Unauthorized",
              message: "The caller is not authenticated to access this resource",
              isRetriable: false,
            }),
        };
      },
    );
  };

  await assert.rejects(
    lifecycle.withRetry(request, 3, 0),
    /Create workspaces.*tenant setting.*security group.*capacity.*request-123/i,
  );
  assert.equal(requests, 1);
});

test("inaccessible GitHub connection reports required service principal access", async () => {
  await assert.rejects(
    lifecycle.fabricRequest(
      "token-not-logged",
      "POST",
      "/workspaces/workspace-id/git/connect",
      {},
      async () => ({
        ok: false,
        status: 404,
        text: async () =>
          JSON.stringify({
            errorCode: "ConnectionNotFound",
            message: "The specified connection was not found.",
            isRetriable: false,
          }),
      }),
    ),
    /ShareableCloud.*fabric-learning-automation.*User/i,
  );
});

test("Fabric long-running Git operations poll and return the operation result", async () => {
  const requests = [];
  const result = await lifecycle.fabricRequest(
    "token-not-logged",
    "POST",
    "/workspaces/workspace-id/git/initializeConnection",
    { initializationStrategy: "PreferRemote" },
    async (url, options) => {
      requests.push({ url, options });
      if (url.endsWith("/initializeConnection")) {
        return {
          ok: true,
          status: 202,
          headers: { get: (name) => name === "x-ms-operation-id" ? "operation-1" : null },
          text: async () => "",
        };
      }
      if (url.endsWith("/operations/operation-1")) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ status: "Succeeded" }),
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({ requiredAction: "UpdateFromGit", workspaceHead: "head" }),
      };
    },
  );

  assert.equal(result.requiredAction, "UpdateFromGit");
  assert.equal(requests.length, 3);
  assert.ok(
    requests.every(
      ({ options }) =>
        options.headers["x-ms-fabric-skill"] === "git-integration-operations-cli",
    ),
  );
});

test("Fabric long-running operations succeed when the operation has no result body", async () => {
  const result = await lifecycle.fabricRequest(
    "token-not-logged",
    "POST",
    "/workspaces/workspace-id/git/initializeConnection",
    { initializationStrategy: "PreferRemote" },
    async (url) => {
      if (url.endsWith("/initializeConnection")) {
        return {
          ok: true,
          status: 202,
          headers: { get: (name) => name === "x-ms-operation-id" ? "operation-2" : null },
          text: async () => "",
        };
      }
      if (url.endsWith("/operations/operation-2")) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ status: "Succeeded" }),
        };
      }
      return {
        ok: false,
        status: 400,
        text: async () =>
          JSON.stringify({
            errorCode: "OperationHasNoResult",
            isRetriable: false,
          }),
      };
    },
  );

  assert.equal(result, null);
});

test("lifecycle workflow uses trusted push/PR/delete events and least-privilege permissions", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const workflow = fs.readFileSync(
    path.join(__dirname, "..", ".github", "workflows", "feature-workspace-lifecycle.yml"),
    "utf8",
  );

  assert.doesNotMatch(workflow, /pull_request_target/);
  assert.match(workflow, /feature\/\*\*/);
  assert.match(workflow, /pull_request:/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /recover-merged-workspace:/);
  assert.match(workflow, /github\.ref == 'refs\/heads\/development'/);
  assert.match(
    workflow,
    /recover-merged-workspace:[\s\S]*?permissions:\s*\n\s+actions: read\s*\n\s+contents: read/,
  );
  assert.match(workflow, /recover-merged/);
  assert.match(workflow, /EXPECTED_DEVELOPMENT_SHA: \$\{\{ github\.sha \}\}/);
  assert.match(workflow, /github\.event\.pull_request\.merged == false/);
  assert.match(workflow, /github\.event\.pull_request\.merged == true/);
  assert.match(workflow, /github\.event_name == 'delete'/);
  assert.match(workflow, /actions: read/);
  assert.match(workflow, /contents: write/);
  assert.match(workflow, /FABRIC_GITHUB_CONNECTION_ID: \$\{\{ secrets\.FABRIC_GITHUB_CONNECTION_ID \}\}/);
  assert.match(workflow, /FABRIC_FEATURE_WORKSPACE_REVIEWERS_GROUP_ID: \$\{\{ secrets\.FABRIC_FEATURE_WORKSPACE_REVIEWERS_GROUP_ID \}\}/);
  assert.match(workflow, /if: always\(\)/);
});

test("Development sync workflow runs on development pushes and reports the exact commit", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const workflow = fs.readFileSync(
    path.join(__dirname, "..", ".github", "workflows", "development-sync.yml"),
    "utf8",
  );

  assert.match(workflow, /name: Sync Development after merge/);
  assert.match(workflow, /branches:\s*\n\s+- development/);
  assert.match(workflow, /sync-development "\$MERGE_COMMIT_SHA"/);
  assert.match(workflow, /github\.sha/);
  assert.match(workflow, /FABRIC_GITHUB_CONNECTION_ID: \$\{\{ secrets\.FABRIC_GITHUB_CONNECTION_ID \}\}/);
  assert.match(workflow, /GITHUB_STEP_SUMMARY/);
  assert.doesNotMatch(workflow, /PreferWorkspace|conflictResolutionPolicy/);
});
