# Task 08: Feature-workspace lifecycle automation

## Goal

Automate creation of one isolated Fabric workspace for a feature PR and clean it up when the PR merges or closes.

## Dependencies

- Task 02: unit-test CI exists.
- Task 01: `development` is the protected PR target.
- Task 07: the workspace provisioning path and identity have been proven.

## Scope

- Add a narrowly scoped GitHub Actions workflow for PRs from `feature/*` to `development`.
- Provision and connect the branch workspace using approved Fabric APIs/configuration.
- Record a reliable mapping from PR/branch to the workspace created by this workflow.
- Clean up only the exact workflow-owned workspace on PR close/merge.
- Do not change the three release workspaces or pipeline.

## Steps

1. Define safe workflow triggers and least-privilege GitHub/Fabric identity configuration.
2. Create the workspace idempotently; avoid duplicate workspaces on synchronize/retry events.
3. Connect it to the PR head branch using the configured GitHub credentials connection; initialize and sync definitions.
4. Establish the branch-workspace relationship if the validated API path supports it.
5. Persist workspace identity in a safe, auditable PR-scoped record.
6. Add a cleanup job for merged/closed PRs that checks ownership metadata and refuses ambiguous matches.
7. Restrict secrets to trusted same-repository events; do not use privileged `pull_request_target` to execute untrusted PR code.

## Acceptance criteria

- A qualifying PR creates at most one feature workspace and connects it to the matching branch.
- Retries do not create duplicates or silently mask provisioning failures.
- Closing/merging a PR removes only its recorded ephemeral workspace; cleanup failures are visible.
- Fork PRs and unrelated base branches cannot access Fabric credentials or trigger provisioning.
- Dev/Test/Prod workspace IDs cannot be targeted by the cleanup job.

## Validation

Exercise create, retry, and cleanup paths on an approved test PR; inspect workflow permissions and logs for secret exposure.

## Risks and access

Requires GitHub Actions configuration, Fabric API access, configured GitHub credentials, tenant settings, workspace admin rights, and capacity. Use the Task 07 fallback if the Preview API path is unavailable.

## Commit gate

Present workflow changes and run evidence. Wait for explicit user approval before committing.
