# Task 10: Sync Development workspace after merge

## Goal

Ensure an approved PR merged to `development` is reflected in the shared Dev Fabric workspace.

## Dependencies

- Task 01: PR-only branch policy is active.
- Task 04: Dev workspace is connected to `development`.
- Task 09: the feature PR integration checks are passing.

## Scope

- First document and exercise the Fabric UI update-from-Git flow after merge.
- Optionally add a narrowly scoped GitHub Actions/API sync once the manual behavior is understood.
- Do not deploy Dev to Test or Prod in this task.

## Steps

1. Merge only a task-approved PR into `development`.
2. Capture the merge commit SHA and inspect Git status for the Dev workspace.
3. Update Dev from Git using the Fabric UI; resolve conflicts explicitly rather than automatically overwriting content.
4. Verify the expected items and relationships in Dev.
5. If requested, automate the same sync through Fabric Git APIs, including operation polling and visible error reporting.

## Acceptance criteria

- Dev matches the intended merged commit and contains the expected Lakehouse/model/report definitions.
- Conflicts or missing dependencies are surfaced; there is no success-shaped fallback.
- Test and Prod remain untouched.
- The exact commit SHA and sync result are recorded.

## Validation

Compare workspace Git status before/after update and verify required items in Dev.

## Risks and access

Requires workspace contributor/admin permissions and Fabric Git credentials. API identity support differs by item type; preserve the UI path if an item is not automatable.

## Commit and PR

For source or documentation changes, follow root `AGENTS.md` and open a PR after validation. The user controls PR approval/merge. Do not commit unrelated changes.
