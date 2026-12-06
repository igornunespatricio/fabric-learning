# Task 05: Feature-workspace lifecycle automation

## Goal

Automate one isolated Fabric workspace for each feature branch, then remove that workspace and the remote feature branch only after its PR is merged or closed.

## Dependencies

- Task 01: `development` is the protected PR target.
- Task 02: unit-test CI exists.
- Task 04: the Dev base workspace and a safe provisioning path have been proven.

## Scope

- Add a narrowly scoped GitHub Actions workflow for remote creation of `feature/*` branches and their PRs targeting `development`.
- Provision and connect the branch workspace using the approved Fabric APIs/configuration or validated UI fallback.
- Persist a reliable, auditable mapping between a feature branch/PR and its workflow-owned workspace.
- Clean up only that recorded workspace and remote feature branch after PR close/merge; review approval alone is not a cleanup event.
- Clean up an abandoned feature workspace if its remote feature branch is deleted before a PR is opened.
- Do not change the shared Dev/Test/Prod workspaces or deployment pipeline outside the feature-workspace lifecycle.

## Steps

1. Write tests for event filters, ownership checks, retries, and cleanup targeting before implementing workflow logic; demonstrate the tests fail for the missing behavior.
2. Define safe workflow triggers and least-privilege GitHub/Fabric identity configuration. A same-repository `feature/*` branch creation provisions the workspace before a PR is opened; when a PR appears, require the same-repository head and `development` base before associating it.
3. Create the workspace idempotently; retries must reuse the recorded workspace or report an explicit failure, never silently create duplicates.
4. Connect it to the matching feature branch using the configured GitHub credentials connection; initialize and sync definitions.
5. Persist workspace identity and ownership metadata so the PR-close cleanup can prove the exact target.
6. Add cleanup for merged/closed PRs. Verify repository, base branch, feature branch, and ownership record before deleting the workspace and remote branch; make already-absent resources an explicit, logged idempotent outcome.
7. Add the same ownership-checked cleanup for a deleted `feature/*` branch that never received a PR.
8. Restrict secrets to trusted same-repository events; do not use privileged `pull_request_target` to execute untrusted PR code.

## Acceptance criteria

- A qualifying feature branch creates at most one connected feature workspace before implementation proceeds.
- Retries do not create duplicates or hide provisioning failures.
- A PR review approval leaves the workspace and branch intact; closing or merging the PR removes only its recorded workspace and remote feature branch.
- Deleting an abandoned feature branch removes only the workspace recorded for that branch.
- Fork PRs and PRs targeting unrelated base branches cannot access Fabric credentials or trigger provisioning/cleanup.
- Dev/Test/Prod workspace IDs cannot be targeted by the cleanup job.
- Unit tests cover allowed/denied events, idempotency, ambiguous ownership, and cleanup failure reporting.

## Validation

Run unit tests for event and ownership logic, then exercise create, retry, PR-close, merge, and abandoned-branch cleanup paths on an approved non-production feature. Inspect workflow permissions and logs for secret exposure. Confirm cleanup failures remain visible.

## Risks and access

Requires GitHub Actions configuration, Fabric API access, configured GitHub credentials, tenant settings, workspace-admin rights, and capacity. Use the Task 04 fallback if the Preview API path is unavailable. Do not test against shared Dev/Test/Prod data.

## Commit and PR

Follow root `AGENTS.md`: use test-first changes, then commit/push the feature branch and open a PR. The user controls PR approval/merge; cleanup runs only when the PR closes or merges.
