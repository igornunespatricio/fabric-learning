# Task 07: Feature-workspace provisioning proof

## Goal

Prove a safe, repeatable way to create a Fabric branch workspace for one feature branch before putting provisioning into GitHub Actions.

## Dependencies

- Task 06: Dev workspace is Git-connected and the base workspaces exist.

## Scope

- Evaluate the Fabric branch-out UI and the current Create Workspace Relation API support/preview status.
- Validate the GitHub provider credentials path required for automated Git connection.
- Use a clearly named temporary feature branch/workspace only with explicit user approval.
- Do not build the full lifecycle workflow or run against Test/Prod.

## Steps

1. Recheck current Microsoft documentation for branch workspace behavior and API version/preview status.
2. Determine how the automation identity authenticates to Fabric and to the GitHub repository; service-principal Git connection requires configured credentials.
3. Perform the smallest approved proof, using Fabric UI Branch out if that is the supported learning path.
4. If testing APIs, verify workspace creation, Git connection, initialization/sync, and workspace-relation behavior, including long-running operation handling.
5. Record a go/no-go decision and documented fallback before automating.
6. Clean up the temporary workspace only after verifying its identity and receiving approval for deletion.

## Acceptance criteria

- The selected provisioning path is validated with evidence, or its blocker is clearly documented.
- The Preview API limitation and tenant setting/identity requirements are recorded.
- A tested fallback using UI Branch out is available if API automation is unsuitable.
- No Test/Prod workspace or deployment pipeline state is changed.

## Validation

Confirm the feature branch and workspace are connected and related as expected, then verify cleanup if a temporary workspace was created.

## Risks and access

The workspace-relation API is Preview and may change or be unavailable. Workspace creation/deletion consumes capacity and needs admin permissions; do not proceed without explicit task-specific approval.

## Commit gate

Present the evidence and recommendation. Wait for explicit user approval before committing documentation or deleting a temporary resource.
