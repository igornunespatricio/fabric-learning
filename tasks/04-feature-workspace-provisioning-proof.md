# Task 04: Feature-workspace provisioning proof

## Goal

Establish the connected Dev workspace and prove a safe, repeatable way to create a Fabric branch workspace before implementing the automated feature lifecycle.

## Dependencies

- Task 01: `development` is the protected PR target.
- Task 02: the initial CI check is green and required.
- Task 03: `main` has been retired.

## Scope

- Verify or establish the Dev workspace, capacity, and Git connection to `development`.
- Evaluate Fabric Branch out and the current Create Workspace Relation API support/preview status.
- Validate the GitHub provider credentials path required for automated Git connection.
- Prove one isolated feature workspace; do not create Test/Prod or a deployment pipeline.

## Steps

1. Recheck current Microsoft documentation for branch workspace behavior and API version/preview status.
2. Verify the Dev workspace is connected to `development` and has suitable capacity. If it does not exist, confirm the required name, capacity, and authorization before creating this shared resource.
3. Determine how the automation identity authenticates to Fabric and GitHub; service-principal Git connection requires configured credentials.
4. Create a task-scoped feature branch/workspace proof using Fabric UI Branch out when supported. If testing APIs, verify workspace creation, Git connection, initialization/sync, and workspace-relation behavior, including long-running operation handling.
5. Record the workspace/branch mapping, a go/no-go decision, and the fallback before automating.
6. Associate the proof workspace with its PR and clean it up only after that PR is merged or closed, verifying the workspace identity before deletion.

## Acceptance criteria

- A Dev workspace connected to protected `development` is available as the branch-out base.
- The selected feature-workspace provisioning path is validated with evidence, or its blocker is clearly documented.
- The Preview API limitation and tenant setting/identity requirements are recorded.
- A tested UI Branch out fallback is available if API automation is unsuitable.
- No Test/Prod workspace or deployment-pipeline state is changed.

## Validation

Confirm the feature branch and workspace are connected and related as expected. Verify that cleanup targets only the proof PR's workspace and occurs after PR close/merge.

## Provisioning proof status

The repository-side evidence contract and live-access blocker are recorded in
[`04-feature-workspace-provisioning-proof.evidence.json`](04-feature-workspace-provisioning-proof.evidence.json).

The Azure service principal `fabric-learning-automation` was created and assigned the
`Fabric Administrator` directory role. The client credentials are stored only as
GitHub repository secrets and are not committed to this repository.

The live base-workspace proof is complete: the service principal can access the
exact Development workspace, and Fabric reports a GitHub connection to
`igornunespatricio/fabric-learning` on `development` with an initialized sync.

The isolated feature-workspace and workspace-relation proof remain blocked until
explicit authorization is given to create Fabric objects. No feature, Test, or
Production workspace or deployment-pipeline state was changed.

## Risks and access

The workspace-relation API is Preview and may change or be unavailable. Workspace creation/deletion consumes capacity and needs workspace-admin permissions. Do not modify shared Dev settings beyond this task's approved scope.

## Commit and PR

Follow the repository `AGENTS.md` TDD and feature workflow. Push task-scoped changes and open a PR after local checks; the user reviews and merges it. Do not delete the proof workspace on review approval alone.
