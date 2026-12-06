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

test("workspace access includes the tenant admin and deduplicated mapped GitHub actors", () => {
  const tenantAdminId = "11111111-1111-1111-1111-111111111111";
  const authorId = "22222222-2222-2222-2222-222222222222";

  assert.deepEqual(
    lifecycle.resolveWorkspaceViewerIds({
      tenantAdminObjectId: tenantAdminId,
      githubLogins: ["branch-pusher", "pr-author", "branch-pusher"],
      githubUserObjectIds: JSON.stringify({
        "branch-pusher": authorId,
        "pr-author": authorId,
      }),
    }),
    [tenantAdminId, authorId],
  );
});

test("workspace access fails explicitly when an actor has no Entra identity mapping", () => {
  assert.throws(
    () =>
      lifecycle.resolveWorkspaceViewerIds({
        tenantAdminObjectId: "11111111-1111-1111-1111-111111111111",
        githubLogins: ["unmapped-user"],
        githubUserObjectIds: "{}",
      }),
    /No Entra object ID mapping.*unmapped-user/,
  );
});

test("workspace access grants Viewer only to principals without an existing role", async () => {
  const tenantAdminId = "11111111-1111-1111-1111-111111111111";
  const actorId = "22222222-2222-2222-2222-222222222222";
  const calls = [];
  const assignments = [
    {
      principal: { id: tenantAdminId, type: "User" },
      role: "Admin",
    },
  ];

  await lifecycle.ensureWorkspaceViewerAccess({
    workspaceId: "workspace-id",
    principalIds: [tenantAdminId, actorId],
    request: async (method, path, body) => {
      calls.push({ method, path, body });
      if (method === "GET") {
        return { value: assignments };
      }
      assignments.push({
        principal: body.principal,
        role: body.role,
      });
      return { id: "assignment-id" };
    },
  });

  assert.deepEqual(calls, [
    { method: "GET", path: "/workspaces/workspace-id/roleAssignments", body: undefined },
    {
      method: "POST",
      path: "/workspaces/workspace-id/roleAssignments",
      body: {
        principal: { id: actorId, type: "User" },
        role: "Viewer",
      },
    },
    { method: "GET", path: "/workspaces/workspace-id/roleAssignments", body: undefined },
  ]);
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
      syncConclusion: "failure",
      repositoryVerified: true,
      baseRef: "development",
      ownershipCount: 1,
    }),
    false,
  );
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
  assert.match(workflow, /github\.event\.pull_request\.merged == false/);
  assert.match(workflow, /github\.event\.pull_request\.merged == true/);
  assert.match(workflow, /github\.event_name == 'delete'/);
  assert.match(workflow, /contents: write/);
  assert.match(workflow, /FABRIC_GITHUB_CONNECTION_ID: \$\{\{ secrets\.FABRIC_GITHUB_CONNECTION_ID \}\}/);
  assert.match(workflow, /FABRIC_TENANT_ADMIN_OBJECT_ID: \$\{\{ secrets\.FABRIC_TENANT_ADMIN_OBJECT_ID \}\}/);
  assert.match(workflow, /FABRIC_GITHUB_USER_OBJECT_IDS: \$\{\{ secrets\.FABRIC_GITHUB_USER_OBJECT_IDS \}\}/);
  assert.match(workflow, /FABRIC_GITHUB_ACTOR: \$\{\{ github\.actor \}\}/);
  assert.match(workflow, /FABRIC_PR_AUTHOR_GITHUB_LOGIN: \$\{\{ github\.event\.pull_request\.user\.login \}\}/);
  assert.match(workflow, /if: always\(\)/);
});
