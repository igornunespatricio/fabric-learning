# Task 03: Retire `main` after CI passes

## Goal

Remove the unused `main` branch only after `development` is protected, the initial CI workflow is green, and the repository is safe to operate without `main`.

## Dependencies

- Task 01: `development` is the default branch and PR-only protection is active.
- Task 02: the initial Actions check has passed and is required on `development`.

## Scope

- Verify branch contents and repository references.
- Delete only the remote `main` branch after the user explicitly approves this task.
- Preserve commit history, tags, repository settings, and all other branches.
- Do not change Fabric workspaces or pipeline configuration.

## Steps

1. Confirm the GitHub default branch is `development` and required CI checks are passing.
2. Compare `main` and `development`; identify any commits unique to `main` and preserve/merge them before deletion.
3. Search workflows, documentation, badges, integrations, and repository settings for references to `main`; update any active references.
4. Confirm no open PR or release workflow still depends on `main`.
5. Present the exact branch and verification findings to the user and obtain explicit approval to delete it.
6. Delete the remote `main` branch and verify `development` remains the default and protected branch.

## Acceptance criteria

- Initial CI is green and required on PRs to `development`.
- All valuable commits/configuration on `main` are accounted for.
- No active workflow or repository setting depends on `main`.
- The remote `main` branch is deleted only after explicit user approval.
- Repository history, tags, and `development` remain intact.

## Validation

Read back the GitHub default branch, branch list, and protection/check state after deletion. Verify the CI workflow still runs on PRs targeting `development`.

## Risks and access

Requires repository administration permission. If branch tips differ unexpectedly, CI is not green, or dependencies remain, stop and report rather than deleting `main`.

## Commit gate

This may be an administrative action rather than a source change. Report the result; do not create a commit unless source files changed and the user explicitly approves it.
