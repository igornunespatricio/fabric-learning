# Task 01: Development branch policy bootstrap

## Goal

Make `development` the default integration branch and establish PR-only protection before adding required CI checks.

## Dependencies

None.

## Scope

- Check the current GitHub default branch and references before changing settings.
- Set `development` as the default branch.
- Require PRs and prevent force pushes/deletion of `development`.
- Do not require a CI status check yet; Task 02 adds and enables that check after it passes.
- Keep `main` temporarily as a rollback. Task 03 handles its retirement after CI is green.
- Do not delete commits, tags, or the repository in this task.

## Steps

1. Compare the branch tips enough to know whether `development` is suitable as the integration branch; do not discard any unique commits.
2. Set `development` as the GitHub default.
3. Configure protection so changes require a PR and `development` cannot be force-pushed to or deleted. Leave required status checks unset until Task 02 creates one.
4. Verify the default branch and PR-only rule. Leave `main` intact as a temporary rollback.

## Acceptance criteria

- GitHub's default branch is `development`.
- Direct pushes/force pushes to `development` are prevented according to the agreed branch rule; changes require a PR.
- No nonexistent required CI check is selected.
- `main` remains available until Task 03 verifies CI, branch contents, and repository references.

## Validation

Read back repository branch/default-branch and protection state. Confirm PR-only protection is active and `main` remains intact.

## Risks and access

Requires repository administration permission. If the repository cannot enforce PR-only protection without checks yet, report the limitation and keep `main`; do not silently weaken protections.

## Commit gate

Present the settings and branch outcome. Wait for explicit user approval before any repository commit. Deleting `main` is out of scope here and belongs to Task 03.
