# Task 10: Sync Development workspace after merge

## Goal

Ensure each PR manually merged to `development` is reflected in the shared Development Fabric workspace before its feature workspace is cleaned up.

## Dependencies

- Task 01: PR-only branch policy is active.
- Task 04: Dev workspace is connected to `development`.
- Task 09: the feature PR integration checks are passing.

## Scope

- On the PR `closed` event with `merged == true`, sync Development to the exact merge commit through a narrowly scoped GitHub Actions/Fabric API workflow.
- Poll the Fabric operation, surface conflicts or failures, and report a verified success result to the feature-workspace cleanup flow.
- Document and retain the Fabric UI update-from-Git procedure as a recovery/fallback path when API automation is unavailable.
- Do not deploy Dev to Test or Prod in this task.

## Steps

1. The user manually merges an approved PR into `development`; automation must never merge it.
2. Capture the merge commit SHA from the PR event and validate that the target branch is `development`.
3. Update Development from Git to that commit, wait for the operation to finish, and resolve conflicts explicitly rather than automatically overwriting content.
4. Verify that Development reflects the intended commit and contains the expected items and relationships.
5. Report the exact commit SHA and sync result. Permit feature-workspace cleanup only after verified sync success; on failure, keep the feature workspace and surface an actionable error.

## Acceptance criteria

- Dev matches the intended merged commit and contains the expected Lakehouse/model/report definitions.
- Conflicts or missing dependencies are surfaced; there is no success-shaped fallback.
- Sync success is verified before the associated feature workspace or remote branch is deleted; sync failure preserves the feature workspace.
- The workflow never merges a PR and runs only after the user has merged it.
- Test and Prod remain untouched.
- The exact commit SHA and sync result are recorded.

## Validation

Exercise successful and failed sync paths in an approved non-production setup. Compare workspace Git status before/after update, verify the expected commit and required items in Dev, and confirm cleanup is gated on successful sync.

## Risks and access

Requires workspace contributor/admin permissions and Fabric Git credentials. The automation configures the Development workspace to use the repository's `FABRIC_GITHUB_CONNECTION_ID` as its `ConfiguredConnection`; that connection must be shared with the workflow service principal. This is necessary because app-only Git API calls cannot use interactive Git credentials. API identity support differs by item type; if the API path is unavailable, retain the UI fallback and do not signal cleanup until a successful sync is verified.

## Recovery after a missed cleanup event

When a merged PR's cleanup event was missed or failed, use the lifecycle workflow's manual `workflow_dispatch` recovery on `development`, supplying the feature branch, PR number, and merge commit SHA. Recovery preserves the same safety guarantee without rewinding Development: it requires the PR to be merged into this repository's `development` branch, its merge commit to be an ancestor of the current Development head, a successful sync run for that exact current head, an unchanged branch head during verification, and a unique ownership manifest that matches the PR and workspace. It deletes only the recorded feature workspace; it does not delete the feature branch. If any check fails, the workspace is preserved.

## Commit and PR

For source or documentation changes, follow root `AGENTS.md` and open a PR after validation. The user controls PR approval/merge. Do not commit unrelated changes.
