# Agent instructions

## One-task feature workflow

When the user asks to implement a task or file:

1. Work only on the requested task. Inspect the worktree first; preserve unrelated or uncommitted changes. If another task has dirty files, use a separate worktree rather than switching branches or stashing those changes.
2. Create `feature/<short-name>` from `development` and push the branch to create its remote ref. A trusted same-repository `feature/*` branch-push workflow provisions the isolated Fabric workspace before the PR is opened. Verify the workspace/branch mapping and provisioning result before using it; when the PR opens, associate it only after confirming its head is that branch and its base is `development`.
3. Use the feature workspace for task-scoped Fabric data checks. Do not use shared Dev/Test/Prod data for feature tests.
4. Implement test-first: define expected contracts, add focused tests, run them and confirm the missing behavior fails, then implement the smallest change and rerun focused and CI checks.
5. After validation passes, create a task-scoped commit, push it, and open or update the PR targeting `development`. Do not ask for a separate commit approval for this normal workflow. Never commit directly to `development` or merge the PR; the user reviews and manually controls the merge.
6. When the user merges the PR, sync the shared Development workspace to that exact merge commit and verify the sync succeeded before cleaning up. Only then may automation delete the feature workspace recorded as owned by that PR and its remote feature branch. If the sync fails, or ownership is missing or ambiguous, preserve the feature workspace and report the failure. A PR closed without merging may clean up its owned feature resources without syncing Development. A review approval alone is not a cleanup signal. If an abandoned feature branch is deleted before a PR exists, clean up only its recorded workspace. Remove a local branch only if it is clean and no worktree is using it; otherwise preserve it and report why.

## Test-driven development

- Write tests for observable contracts before implementation and verify the tests fail for the missing behavior.
- Keep fixtures deterministic, fictional, and independent of credentials, network access, and private data.
- Implement only after the red test demonstrates the requirement; rerun focused tests, then the repository's CI command.
- For Fabric-only behavior that cannot run locally, test pure transformation/decision logic locally and document the exact authorized non-production integration check. Do not treat mocks as proof that a live Fabric operation succeeded.
- Keep tests focused on introduced behavior and meaningful invalid-input/failure cases.

## Fabric workspace and security boundaries

- Provision at most one feature workspace for a feature branch; use an auditable branch/PR-to-workspace record and make retries idempotent.
- Before cleanup, verify repository, branch, PR state, workflow ownership, and exact workspace identity. If the record is missing or ambiguous, stop and report; never guess a workspace ID.
- Feature-workspace creation and cleanup are part of the user's requested feature workflow. Creation or changes to shared Dev/Test/Prod workspaces, deployment stages, or production data remain task-scoped and require the relevant task authorization.
- Do not expose credentials in source or logs. Restrict Fabric credentials to trusted same-repository workflows; do not use privileged `pull_request_target` to execute untrusted PR code.
- If capacity, tenant settings, permissions, or API support block the feature workflow, report the blocker and use the task's documented fallback. Do not silently skip a required check.

## Commits and pull requests

- Use a descriptive, task-scoped commit after tests pass.
- Include this trailer unless the user explicitly opts out:

  `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`

- PR approval and merge belong to the user. Cleanup happens only after the PR is closed or merged, not when a review is merely approved.
