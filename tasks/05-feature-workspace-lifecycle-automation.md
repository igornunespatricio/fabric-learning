# Task 05: Feature-workspace lifecycle automation

## Goal

Automate one isolated Fabric workspace for each feature branch. After the user manually merges its PR, remove that workspace and the remote feature branch only after Development has synced successfully to the merge commit.

## Dependencies

- Task 01: `development` is the protected PR target.
- Task 02: unit-test CI exists.
- Task 04: the Dev base workspace and a safe provisioning path have been proven.

## Scope

- Add a narrowly scoped GitHub Actions workflow that provisions on trusted same-repository pushes to `feature/*`; when a PR opens, associate it only if its head is that branch and its base is `development`.
- Provision and connect the branch workspace using the approved Fabric APIs/configuration or validated UI fallback.
- Persist a reliable, auditable mapping between a feature branch/PR and its workflow-owned workspace.
- After a merged PR has synced Development to its exact merge commit and the sync is verified, clean up only that recorded workspace and remote feature branch. If the sync fails, preserve the workspace and report the failure.
- A PR closed without merging may clean up its owned feature resources without syncing Development; review approval alone is not a cleanup event.
- Clean up an abandoned feature workspace if its remote feature branch is deleted before a PR is opened.
- Do not change the shared Dev/Test/Prod workspaces or deployment pipeline outside the feature-workspace lifecycle.

## Steps

1. Write tests for event filters, ownership checks, retries, and cleanup targeting before implementing workflow logic; demonstrate the tests fail for the missing behavior.
2. Define safe workflow triggers and least-privilege GitHub/Fabric identity configuration. A same-repository `feature/*` branch creation provisions the workspace before a PR is opened; when a PR appears, require the same-repository head and `development` base before associating it.
3. Create the workspace idempotently; retries must reuse the recorded workspace or report an explicit failure, never silently create duplicates.
4. Connect it to the matching feature branch using the configured GitHub credentials connection; initialize and sync definitions.
5. Grant the `fabric-learning-feature-workspace-reviewers` Entra security group the least-privilege Viewer role on each feature workspace. Store its object ID in the `FABRIC_FEATURE_WORKSPACE_REVIEWERS_GROUP_ID` repository secret. Add authorized reviewers to the group; for this tenant, the requested members are `igornunespatricio@igornunespatriciogmail.onmicrosoft.com` and `fabric_user@igornunespatriciogmail.onmicrosoft.com`. Verify both are existing tenant work/school accounts before adding them.
6. Persist workspace identity and ownership metadata so the PR-close cleanup can prove the exact target.
7. For merged PRs, wait for the Development sync workflow to report success for the exact merge commit. Verify repository, base branch, feature branch, sync result, and ownership record before deleting the workspace and remote branch. On sync failure or missing/ambiguous ownership, retain the workspace and report the failure; make already-absent resources an explicit, logged idempotent outcome.
8. Add cleanup for PRs closed without merging. Verify repository, base branch, feature branch, and ownership record before deleting the workspace and remote branch; do not run a Development sync.
9. Add the same ownership-checked cleanup for a deleted `feature/*` branch that never received a PR.
10. Restrict secrets to trusted same-repository events; do not use privileged `pull_request_target` to execute untrusted PR code.

## Acceptance criteria

- A qualifying feature branch creates at most one connected feature workspace before implementation proceeds.
- The configured reviewers security group receives Viewer access to each feature workspace, and its membership controls which tenant users can review it.
- Retries do not create duplicates or hide provisioning failures.
- A PR review approval leaves the workspace and branch intact. An unmerged close removes only its recorded feature resources; a merge removes them only after a successful Development sync to the merge commit.
- If Development sync fails, the feature workspace remains available and the failure is visible for recovery.
- Deleting an abandoned feature branch removes only the workspace recorded for that branch.
- Fork PRs and PRs targeting unrelated base branches cannot access Fabric credentials or trigger provisioning/cleanup.
- Dev/Test/Prod workspace IDs cannot be targeted by the cleanup job.
- Unit tests cover allowed/denied events, idempotency, ambiguous ownership, and cleanup failure reporting.

## Validation

Run unit tests for event, ownership, sync ordering, and cleanup logic, then exercise create, retry, unmerged-close, merge/sync-success, merge/sync-failure, and abandoned-branch cleanup paths on an approved non-production feature. Inspect workflow permissions and logs for secret exposure. Confirm cleanup failures remain visible and a failed sync never deletes the feature workspace.

## Risks and access

Requires GitHub Actions configuration, Fabric API access, configured GitHub credentials, tenant settings, workspace-admin rights, and capacity. Use the Task 04 fallback if the Preview API path is unavailable. Do not test against shared Dev/Test/Prod data.

## Commit and PR

Follow root `AGENTS.md`: use test-first changes, then commit/push the feature branch and open a PR. The user controls PR approval/merge; cleanup runs only when the PR closes or merges.
