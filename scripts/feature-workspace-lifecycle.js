const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const REPOSITORY = "igornunespatricio/fabric-learning";
const DEVELOPMENT_WORKSPACE_ID = "654c80bb-240e-4851-959b-3568263eacf7";
const GUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORBIDDEN_WORKSPACE_IDS = new Set([
  DEVELOPMENT_WORKSPACE_ID,
]);

function isQualifyingFeaturePush(event) {
  return (
    event.repositoryFullName === REPOSITORY &&
    /^refs\/heads\/feature\/[^/]+(?:\/[^/]+)*$/.test(event.ref)
  );
}

function isQualifyingPullRequest(event) {
  return (
    event.repositoryFullName === REPOSITORY &&
    event.headRepositoryFullName === REPOSITORY &&
    /^feature\/[^/]+(?:\/[^/]+)*$/.test(event.headRef) &&
    event.baseRef === "development"
  );
}

function isCleanupEvent(action) {
  return action === "closed" || action === "deleted";
}

function isSafeCleanupTarget({ workspaceId, ownershipCount }) {
  return (
    typeof workspaceId === "string" &&
    workspaceId.length > 0 &&
    !FORBIDDEN_WORKSPACE_IDS.has(workspaceId) &&
    ownershipCount === 1
  );
}

function buildGitConnectRequest({ branch, connectionId }) {
  if (
    typeof connectionId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      connectionId,
    )
  ) {
    throw new Error(
      "Missing or invalid FABRIC_GITHUB_CONNECTION_ID; configure a Fabric GitHub source-control connection and set its ID as a repository secret.",
    );
  }
  return {
    gitProviderDetails: {
      gitProviderType: "GitHub",
      ownerName: "igornunespatricio",
      repositoryName: "fabric-learning",
      branchName: branch,
      directoryName: "/",
    },
    myGitCredentials: {
      source: "ConfiguredConnection",
      connectionId,
    },
  };
}

function resolveWorkspaceViewerIds({
  tenantAdminObjectId,
  githubLogins,
  githubUserObjectIds,
}) {
  if (!GUID_PATTERN.test(tenantAdminObjectId || "")) {
    throw new Error("Missing or invalid FABRIC_TENANT_ADMIN_OBJECT_ID");
  }

  let userMap;
  try {
    userMap = JSON.parse(githubUserObjectIds);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error("FABRIC_GITHUB_USER_OBJECT_IDS must be valid JSON");
  }
  if (!userMap || typeof userMap !== "object" || Array.isArray(userMap)) {
    throw new Error("FABRIC_GITHUB_USER_OBJECT_IDS must be a JSON object");
  }

  const objectIds = [tenantAdminObjectId];
  for (const login of new Set(githubLogins.filter(Boolean))) {
    const objectId = userMap[login];
    if (!objectId) {
      throw new Error(`No Entra object ID mapping configured for GitHub user ${login}`);
    }
    if (!GUID_PATTERN.test(objectId)) {
      throw new Error(`Invalid Entra object ID mapping for GitHub user ${login}`);
    }
    if (!objectIds.includes(objectId)) objectIds.push(objectId);
  }
  return objectIds;
}

async function ensureWorkspaceViewerAccess({
  workspaceId,
  principalIds,
  token,
  fetchImpl = fetch,
  request,
}) {
  const fabricCall =
    request ||
    ((method, path, body) =>
      fabricRequest(token, method, path, body, fetchImpl));
  const basePath = `/workspaces/${workspaceId}/roleAssignments`;
  const readAssignments = async () => {
    const assignments = [];
    let continuationToken;
    do {
      const query = continuationToken
        ? `?continuationToken=${encodeURIComponent(continuationToken)}`
        : "";
      const page = await fabricCall("GET", `${basePath}${query}`);
      if (!Array.isArray(page?.value)) {
        throw new Error(
          `Fabric returned an invalid role assignment list for ${workspaceId}`,
        );
      }
      assignments.push(...page.value);
      continuationToken = page.continuationToken;
    } while (continuationToken);
    return assignments;
  };
  const assignments = await readAssignments();

  for (const principalId of principalIds) {
    const existing = assignments.filter(
      (assignment) => assignment.principal?.id === principalId,
    );
    if (existing.length > 1) {
      throw new Error(`Multiple workspace role assignments found for ${principalId}`);
    }
    if (existing.length === 1) continue;

    await fabricCall("POST", basePath, {
      principal: { id: principalId, type: "User" },
      role: "Viewer",
    });
  }

  const verifiedAssignments = await readAssignments();
  for (const principalId of principalIds) {
    if (
      !verifiedAssignments.some(
        (assignment) => assignment.principal?.id === principalId,
      )
    ) {
      throw new Error(`Workspace Viewer access was not recorded for ${principalId}`);
    }
  }
}

function workflowGithubLogins() {
  return [
    process.env.FABRIC_GITHUB_ACTOR,
    process.env.FABRIC_PR_AUTHOR_GITHUB_LOGIN,
  ].filter(Boolean);
}

async function grantWorkflowWorkspaceAccess(token, workspaceId) {
  const principalIds = resolveWorkspaceViewerIds({
    tenantAdminObjectId: process.env.FABRIC_TENANT_ADMIN_OBJECT_ID,
    githubLogins: workflowGithubLogins(),
    githubUserObjectIds: process.env.FABRIC_GITHUB_USER_OBJECT_IDS || "{}",
  });
  await ensureWorkspaceViewerAccess({ token, workspaceId, principalIds });
}

function findOwnedWorkspace(workspaces, { displayName, description, capacityId }) {
  const named = workspaces.filter((workspace) => workspace.displayName === displayName);
  if (named.length === 0) return null;
  if (named.length !== 1) {
    throw new Error(`Ambiguous lifecycle workspaces named ${displayName}`);
  }

  const [workspace] = named;
  if (
    workspace.type !== "Workspace" ||
    workspace.description !== description ||
    workspace.capacityId !== capacityId ||
    !isSafeCleanupTarget({ workspaceId: workspace.id, ownershipCount: 1 })
  ) {
    throw new Error(
      `Workspace ${displayName} exists but has no exact lifecycle ownership match`,
    );
  }
  return workspace;
}

function resolveGitSyncHashes({ initialized, status }) {
  const isWorkspaceHead = (value) => value === null || typeof value === "string";
  const workspaceHead = isWorkspaceHead(status?.workspaceHead)
    ? status.workspaceHead
    : initialized?.workspaceHead;
  const remoteCommitHash =
    typeof status?.remoteCommitHash === "string" &&
    status.remoteCommitHash.length > 0
      ? status.remoteCommitHash
      : initialized?.remoteCommitHash;

  if (
    !isWorkspaceHead(workspaceHead) ||
    typeof remoteCommitHash !== "string" ||
    remoteCommitHash.length === 0
  ) {
    throw new Error(
      "Git initialization and status did not provide valid workspace and remote commit hashes",
    );
  }
  return { workspaceHead, remoteCommitHash };
}

function canCleanupClosedPr({
  merged,
  repositoryVerified,
  baseRef,
  ownershipCount,
}) {
  return (
    merged === false &&
    repositoryVerified === true &&
    baseRef === "development" &&
    ownershipCount === 1
  );
}

function canCleanupMergedPr({
  merged,
  mergeCommitSha,
  syncHeadSha,
  syncConclusion,
  repositoryVerified,
  baseRef,
  ownershipCount,
}) {
  return (
    merged === true &&
    typeof mergeCommitSha === "string" &&
    mergeCommitSha.length > 0 &&
    syncHeadSha === mergeCommitSha &&
    syncConclusion === "success" &&
    repositoryVerified === true &&
    baseRef === "development" &&
    ownershipCount === 1
  );
}

async function withRetry(operation, attempts = 3, delayMs = 1000) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (error.retriable === false) throw error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw new Error(
    `Provisioning retry exhausted after ${attempts} attempts: ${lastError?.message || "unknown failure"}`,
  );
}

async function provisionWithIdempotency({
  recordedWorkspaceId,
  getWorkspace,
  createWorkspace,
}) {
  if (recordedWorkspaceId) {
    return withRetry(() => getWorkspace(recordedWorkspaceId), 3);
  }
  return withRetry(createWorkspace, 3);
}

async function associatePullRequest({
  branch,
  prNumber,
  read,
  provision,
  write,
}) {
  if (
    !isQualifyingFeaturePush({
      repositoryFullName: REPOSITORY,
      ref: `refs/heads/${branch}`,
    }) ||
    !Number.isInteger(prNumber) ||
    prNumber < 1
  ) {
    throw new Error("Invalid feature branch or pull request number");
  }

  const manifest = read() || (await provision());
  if (
    manifest.repository !== REPOSITORY ||
    manifest.branch !== branch ||
    !isSafeCleanupTarget({ workspaceId: manifest.workspaceId, ownershipCount: 1 })
  ) {
    throw new Error(`Ownership record mismatch for ${branch}`);
  }
  if (manifest.prNumber && manifest.prNumber !== prNumber) {
    throw new Error(`Workspace for ${branch} is already associated with PR ${manifest.prNumber}`);
  }

  manifest.prNumber = prNumber;
  write(branch, manifest);
  return manifest;
}

function manifestPath(branch) {
  const safeBranch = branch.replace(/^feature\//, "").replace(/[^a-zA-Z0-9_-]/g, "-");
  return path.join(
    process.cwd(),
    ".fabric",
    "feature-workspaces",
    `${safeBranch}.json`,
  );
}

function readManifest(branch) {
  const file = manifestPath(branch);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeManifest(branch, manifest) {
  const file = manifestPath(branch);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  return file;
}

async function fabricRequest(token, method, urlPath, body, fetchImpl = fetch) {
  const response = await fetchImpl(`https://api.fabric.microsoft.com/v1${urlPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "x-ms-fabric-skill": "git-integration-operations-cli",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 202) {
    const operationId = response.headers?.get("x-ms-operation-id");
    if (!operationId) {
      throw new Error(`Fabric ${method} ${urlPath} returned 202 without an operation ID`);
    }
    return waitForFabricOperation(token, operationId, fetchImpl);
  }
  const text = await response.text();
  if (!response.ok) {
    let details = null;
    try {
      details = JSON.parse(text);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }

    if (response.status === 401) {
      const requestId = details?.requestId ? ` Request ID: ${details.requestId}.` : "";
      const workspaceCreate =
        method === "POST" && urlPath === "/workspaces";
      const message = workspaceCreate
        ? "Fabric rejected workspace creation (401) after the same token successfully listed workspaces. " +
          "Check the separate 'Create workspaces' tenant setting and ensure the service principal " +
          "or its security group is allowed. Also confirm the app is in the allowed security group " +
          "for 'Service principals can create workspaces, connections, and deployment pipelines', " +
          "and has Contributor or Admin access to the target capacity."
        : `Fabric rejected the app-only token for ${method} ${urlPath} (401). ` +
          "Verify the AZURE_TENANT_ID/client credentials and Fabric API token audience. " +
          "Confirm this service principal is in an allowed security group for the applicable Fabric API setting.";
      const fullMessage =
        message +
        " Git API calls also require 'Service principals can call Fabric public APIs'." +
        requestId;
      const error = new Error(fullMessage);
      error.retriable = false;
      throw error;
    }

    if (
      response.status === 404 &&
      method === "POST" &&
      urlPath.endsWith("/git/connect") &&
      details?.errorCode === "ConnectionNotFound"
    ) {
      const error = new Error(
        "Fabric cannot resolve the configured GitHub connection for this service principal. " +
          "Verify the ID is a ShareableCloud GitHub source-control connection and grant " +
          "the 'fabric-learning-automation' service principal the 'User' role or higher on it. " +
          "Personal connections or connections not shared with the caller are unavailable.",
      );
      error.retriable = false;
      throw error;
    }

    const error = new Error(
      `Fabric ${method} ${urlPath} failed (${response.status}): ${text}`,
    );
    if (details?.errorCode) error.fabricErrorCode = details.errorCode;
    if (details?.isRetriable === false) error.retriable = false;
    throw error;
  }
  return text ? JSON.parse(text) : null;
}

async function waitForFabricOperation(token, operationId, fetchImpl) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const operation = await fabricRequest(
      token,
      "GET",
      `/operations/${operationId}`,
      undefined,
      fetchImpl,
    );
    if (operation.status === "Succeeded") {
      try {
        return await fabricRequest(
          token,
          "GET",
          `/operations/${operationId}/result`,
          undefined,
          fetchImpl,
        );
      } catch (error) {
        if (error.fabricErrorCode === "OperationHasNoResult") return null;
        throw error;
      }
    }
    if (operation.status === "Failed" || operation.status === "Undefined") {
      throw new Error(
        `Fabric operation ${operationId} ended with status ${operation.status}`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  throw new Error(`Fabric operation ${operationId} timed out`);
}

async function getFabricToken() {
  const tenantId = process.env.AZURE_TENANT_ID;
  const clientId = process.env.AZURE_CLIENT_ID;
  const clientSecret = process.env.AZURE_CLIENT_SECRET;
  if (!tenantId || !clientId || !clientSecret) {
    throw new Error("Missing AZURE_TENANT_ID, AZURE_CLIENT_ID, or AZURE_CLIENT_SECRET");
  }
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    scope: "https://api.fabric.microsoft.com/.default",
  });
  const response = await fetch(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    },
  );
  const result = await response.json();
  if (!response.ok || !result.access_token) {
    throw new Error(`Fabric token acquisition failed (${response.status})`);
  }
  return result.access_token;
}

async function provisionFeatureWorkspace(branch) {
  const capacityId = process.env.FABRIC_CAPACITY_ID;
  if (!capacityId) throw new Error("Missing FABRIC_CAPACITY_ID");

  const token = await getFabricToken();
  const workspaceName = `Feature - ${branch}`.replace(/[^a-zA-Z0-9 -]/g, "-");
  const description = `Lifecycle workspace for ${REPOSITORY}:${branch}`;
  let manifest = readManifest(branch);
  let workspace;

  if (manifest) {
    if (
      manifest.repository !== REPOSITORY ||
      manifest.branch !== branch ||
      !isSafeCleanupTarget({ workspaceId: manifest.workspaceId, ownershipCount: 1 })
    ) {
      throw new Error(`Ownership record mismatch for ${branch}`);
    }
    workspace = await withRetry(
      () => fabricRequest(token, "GET", `/workspaces/${manifest.workspaceId}`),
      3,
    );
    findOwnedWorkspace([workspace], {
      displayName: workspaceName,
      description,
      capacityId,
    });
    console.log(`Reusing recorded workspace ${workspace.id}`);
  } else {
    const list = await fabricRequest(token, "GET", "/workspaces");
    const named = (list.value || []).filter(
      (item) => item.displayName === workspaceName,
    );
    if (named.length > 1) {
      throw new Error(`Ambiguous lifecycle workspaces named ${workspaceName}`);
    }
    if (named.length === 1) {
      const candidate = await withRetry(
        () => fabricRequest(token, "GET", `/workspaces/${named[0].id}`),
        3,
      );
      workspace = findOwnedWorkspace([candidate], {
        displayName: workspaceName,
        description,
        capacityId,
      });
      console.log(`Recovering unrecorded lifecycle workspace ${workspace.id}`);
    }

    if (!workspace) {
      buildGitConnectRequest({
        branch,
        connectionId: process.env.FABRIC_GITHUB_CONNECTION_ID,
      });
      workspace = await withRetry(
        () =>
          fabricRequest(token, "POST", "/workspaces", {
            displayName: workspaceName,
            description,
            capacityId,
          }),
        3,
      );
    }

    manifest = {
      schemaVersion: 1,
      repository: REPOSITORY,
      branch,
      workspaceId: workspace.id,
      workspaceName,
      capacityId,
      sourceWorkspaceId: DEVELOPMENT_WORKSPACE_ID,
      status: "created",
      prNumber: null,
    };
    writeManifest(branch, manifest);
  }

  await grantWorkflowWorkspaceAccess(token, workspace.id);

  const connectRequest = buildGitConnectRequest({
    branch,
    connectionId: process.env.FABRIC_GITHUB_CONNECTION_ID,
  });
  let gitConnection = await withRetry(
    () =>
      fabricRequest(token, "GET", `/workspaces/${workspace.id}/git/connection`),
    3,
  );
  if (gitConnection.gitConnectionState === "NotConnected") {
    await withRetry(
      () =>
        fabricRequest(
          token,
          "POST",
          `/workspaces/${workspace.id}/git/connect`,
          connectRequest,
        ),
      3,
    );
    gitConnection = await withRetry(
      () =>
        fabricRequest(token, "GET", `/workspaces/${workspace.id}/git/connection`),
      3,
    );
  }

  const gitProvider = gitConnection.gitProviderDetails;
  if (
    gitProvider?.gitProviderType !== "GitHub" ||
    gitProvider.ownerName !== "igornunespatricio" ||
    gitProvider.repositoryName !== "fabric-learning" ||
    gitProvider.branchName !== branch ||
    gitProvider.directoryName !== "/"
  ) {
    throw new Error(
      `Workspace ${workspace.id} is connected to an unexpected Git repository or branch`,
    );
  }

  let initialized;
  if (gitConnection.gitConnectionState !== "ConnectedAndInitialized") {
    initialized = await withRetry(
      () =>
        fabricRequest(
          token,
          "POST",
          `/workspaces/${workspace.id}/git/initializeConnection`,
          { initializationStrategy: "PreferRemote" },
        ),
      3,
    );
    if (initialized?.requiredAction === "CommitToGit") {
      throw new Error(
        `Git initialization requested CommitToGit for ${workspace.id}; refusing to push workspace contents`,
      );
    } else if (
      initialized?.requiredAction !== undefined &&
      initialized.requiredAction !== "UpdateFromGit" &&
      initialized.requiredAction !== "None"
    ) {
      throw new Error(
        `Git initialization returned unsupported required action: ${initialized.requiredAction}`,
      );
    }
  }

  let status = await withRetry(
    () =>
      fabricRequest(token, "GET", `/workspaces/${workspace.id}/git/status`),
    3,
  );
  let { workspaceHead, remoteCommitHash } = resolveGitSyncHashes({
    initialized,
    status,
  });
  if (workspaceHead !== remoteCommitHash) {
    await withRetry(
      () =>
        fabricRequest(
          token,
          "POST",
          `/workspaces/${workspace.id}/git/updateFromGit`,
          {
            workspaceHead,
            remoteCommitHash,
            conflictResolution: {
              conflictResolutionType: "Workspace",
              conflictResolutionPolicy: "PreferRemote",
            },
            options: { allowOverrideItems: true },
          },
        ),
      3,
    );
    status = await withRetry(
      () =>
        fabricRequest(token, "GET", `/workspaces/${workspace.id}/git/status`),
      3,
    );
    ({ workspaceHead, remoteCommitHash } = resolveGitSyncHashes({ status }));
  }
  if (workspaceHead !== remoteCommitHash) {
    throw new Error(
      `Workspace ${workspace.id} did not sync to the connected Git branch`,
    );
  }
  if (!Array.isArray(status.changes) || status.changes.length > 0) {
    throw new Error(
      `Workspace ${workspace.id} still has Git changes after initialization`,
    );
  }

  manifest = {
    ...manifest,
    status: "connected",
    gitConnectionId: process.env.FABRIC_GITHUB_CONNECTION_ID,
    gitConnectionState: "ConnectedAndInitialized",
  };
  writeManifest(branch, manifest);
  console.log(`Provisioned and recorded workspace ${workspace.id} for ${branch}`);
  return manifest;
}

async function deleteFeatureWorkspace(branch) {
  const manifest = readManifest(branch);
  if (!manifest) {
    console.log(`No ownership record for ${branch}; refusing cleanup.`);
    return { deleted: false, reason: "missing-ownership" };
  }
  if (!isSafeCleanupTarget({ workspaceId: manifest.workspaceId, ownershipCount: 1 })) {
    console.log(`Ambiguous or unsafe ownership for ${branch}; refusing cleanup.`);
    return { deleted: false, reason: "ambiguous-or-unsafe-ownership" };
  }
  if (manifest.repository !== REPOSITORY || manifest.branch !== branch) {
    console.log(`Ownership record mismatch for ${branch}; refusing cleanup.`);
    return { deleted: false, reason: "ownership-mismatch" };
  }

  const token = await getFabricToken();
  try {
    await withRetry(
      () => fabricRequest(token, "DELETE", `/workspaces/${manifest.workspaceId}`),
      3,
    );
  } catch (error) {
    if (/\(404\)/.test(error.message)) {
      console.log(`Workspace ${manifest.workspaceId} is already absent.`);
      return { deleted: true, alreadyAbsent: true, workspaceId: manifest.workspaceId };
    }
    throw error;
  }
  console.log(`Deleted workspace ${manifest.workspaceId} for ${branch}`);
  return { deleted: true, workspaceId: manifest.workspaceId };
}

function ghJson(args) {
  return JSON.parse(
    execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }),
  );
}

function fetchManifestFromGitHub(branch, sha) {
  const safeBranch = branch.replace(/^feature\//, "").replace(/[^a-zA-Z0-9_-]/g, "-");
  const file = `.fabric/feature-workspaces/${safeBranch}.json`;
  try {
    const result = ghJson([
      "api",
      `repos/${REPOSITORY}/contents/${file}`,
      "-f",
      `ref=${sha}`,
    ]);
    if (!result.content) return null;
    return JSON.parse(Buffer.from(result.content, "base64").toString("utf8"));
  } catch {
    return null;
  }
}

async function waitForDevelopmentSync(mergeCommitSha) {
  const workflow = process.env.DEVELOPMENT_SYNC_WORKFLOW || "Sync Development after merge";
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const runs = ghJson([
      "run",
      "list",
      "--workflow",
      workflow,
      "--json",
      "status,conclusion,headSha",
      "--limit",
      "100",
    ]);
    const matching = runs.filter((run) => run.headSha === mergeCommitSha);
    if (matching.length > 0) {
      const completed = matching.find((run) => run.status === "completed");
      if (completed) return completed.conclusion || "unknown";
    }
    await new Promise((resolve) => setTimeout(resolve, 30000));
  }
  return "not_reported";
}

async function runCli() {
  const mode = process.argv[2];
  const branch = process.argv[3];
  if (mode === "provision") {
    await provisionFeatureWorkspace(branch);
    return;
  }
  if (mode === "associate") {
    const prNumber = Number(process.argv[4]);
    const manifest = await associatePullRequest({
      branch,
      prNumber,
      read: () => readManifest(branch),
      provision: () => provisionFeatureWorkspace(branch),
      write: writeManifest,
    });
    const token = await getFabricToken();
    await grantWorkflowWorkspaceAccess(token, manifest.workspaceId);
    console.log(`Associated ${branch} workspace with PR #${prNumber}`);
    return;
  }
  if (mode === "delete") {
    const outcome = await deleteFeatureWorkspace(branch);
    if (outcome.deleted) {
      execFileSync(
        "gh",
        [
          "api",
          "-X",
          "DELETE",
          `repos/${REPOSITORY}/git/refs/heads/${encodeURIComponent(branch)}`,
        ],
        { stdio: "inherit" },
      );
    }
    return;
  }
  if (mode === "close-unmerged") {
    const headSha = process.argv[4];
    const manifest = fetchManifestFromGitHub(branch, headSha);
    if (!manifest) {
      console.error(`Missing ownership record for ${branch}; preserving workspace.`);
      process.exitCode = 1;
      return;
    }
    writeManifest(branch, manifest);
    const allowed = canCleanupClosedPr({
      merged: false,
      repositoryVerified: manifest.repository === REPOSITORY,
      baseRef: "development",
      ownershipCount: 1,
    });
    if (!allowed) {
      console.error(`Unmerged PR cleanup guard rejected ${branch}; preserving workspace.`);
      process.exitCode = 1;
      return;
    }
    const outcome = await deleteFeatureWorkspace(branch);
    if (outcome.deleted) {
      execFileSync(
        "gh",
        [
          "api",
          "-X",
          "DELETE",
          `repos/${REPOSITORY}/git/refs/heads/${encodeURIComponent(branch)}`,
        ],
        { stdio: "inherit" },
      );
    }
    return;
  }
  if (mode === "close-merged") {
    const mergeCommitSha = process.argv[4];
    const headSha = process.argv[5] || mergeCommitSha;
    const manifest = fetchManifestFromGitHub(branch, headSha);
    if (!manifest) {
      console.error(`Missing ownership record for ${branch}; preserving workspace.`);
      process.exitCode = 1;
      return;
    }
    writeManifest(branch, manifest);
    const syncConclusion = await waitForDevelopmentSync(mergeCommitSha);
    const allowed = canCleanupMergedPr({
      merged: true,
      mergeCommitSha,
      syncHeadSha: mergeCommitSha,
      syncConclusion,
      repositoryVerified: manifest.repository === REPOSITORY,
      baseRef: "development",
      ownershipCount: 1,
    });
    if (!allowed) {
      console.error(
        `Development sync did not succeed for ${mergeCommitSha} (${syncConclusion}); preserving workspace.`,
      );
      process.exitCode = 1;
      return;
    }
    const outcome = await deleteFeatureWorkspace(branch);
    if (outcome.deleted) {
      execFileSync(
        "gh",
        [
          "api",
          "-X",
          "DELETE",
          `repos/${REPOSITORY}/git/refs/heads/${encodeURIComponent(branch)}`,
        ],
        { stdio: "inherit" },
      );
    }
    return;
  }
  throw new Error("Usage: feature-workspace-lifecycle.js <provision|associate|delete|close-unmerged|close-merged>");
}

if (require.main === module) {
  runCli().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  REPOSITORY,
  isQualifyingFeaturePush,
  isQualifyingPullRequest,
  isCleanupEvent,
  isSafeCleanupTarget,
  buildGitConnectRequest,
  resolveWorkspaceViewerIds,
  ensureWorkspaceViewerAccess,
  findOwnedWorkspace,
  resolveGitSyncHashes,
  canCleanupClosedPr,
  canCleanupMergedPr,
  withRetry,
  provisionWithIdempotency,
  associatePullRequest,
  fabricRequest,
  provisionFeatureWorkspace,
  deleteFeatureWorkspace,
  readManifest,
  writeManifest,
};
