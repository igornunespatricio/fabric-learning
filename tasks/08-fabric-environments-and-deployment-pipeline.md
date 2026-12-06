# Task 08: Fabric environments and deployment pipeline

## Goal

Create the three isolated Fabric environments and a native deployment pipeline for Development → Test → Production.

## Dependencies

- Task 04: the Dev workspace is connected to `development`.
- Task 07: the Lakehouse, model, and report definitions are ready.
- Task 01: the `development` branch is the protected integration branch.

## Scope

- Reuse the Dev workspace established in Task 04; create the Test and Prod workspaces.
- Connect only Dev to the repository's `development` branch.
- Create one native Fabric deployment pipeline with three ordered stages and assign the workspaces.
- Keep Test and Prod unconnected to Git.
- Do not deploy content or load data into Test/Prod in this task.

## Steps

1. Confirm capacity availability, workspace naming, tenant settings, and the user's workspace/pipeline permissions.
2. Verify the Dev workspace from Task 04 is connected to the expected repository branch/directory.
3. Create Test and Prod workspaces, using consistent names and the appropriate capacity.
4. Create the pipeline and assign Dev, Test, and Prod to the corresponding stages.
5. Verify stage order and assignments in the Fabric UI.

## Acceptance criteria

- The existing Dev workspace and new Test/Prod workspaces have the intended names and capacity assignment.
- Dev is Git-connected to `development`; Test and Prod are not Git-connected.
- The native pipeline has Development, Test, and Production in the correct order, each assigned to its corresponding workspace.
- No content is promoted until the user requests the relevant later task.

## Validation

Inspect the pipeline stages and workspace Git state in Fabric. Record workspace and pipeline identifiers in the approved task notes without exposing credentials.

## Risks and access

Workspace creation and capacity use can incur cost. Confirm capacity and obtain explicit authorization before provisioning resources. The user must have required Fabric workspace and pipeline roles.

## Commit and PR

This task may produce no source changes. For any task-scoped documentation or automation changes, follow root `AGENTS.md` and open a PR after validation. Do not commit unrelated changes or deploy content.
