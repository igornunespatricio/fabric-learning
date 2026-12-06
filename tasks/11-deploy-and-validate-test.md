# Task 11: Deploy and validate Test

## Goal

Promote the current Dev stage to Test through the native Fabric deployment pipeline and validate the Test environment before considering Production.

## Dependencies

- Task 08: pipeline and stage assignments exist.
- Task 10: Dev has been synced to an approved merge.

## Scope

- Use the Fabric deployment pipeline UI for the initial learning deployment.
- Verify Lakehouse, semantic model, report, and their relationships in Test.
- Load/refresh Test data separately; item-definition deployment does not copy Lakehouse table data.
- Do not deploy to Prod.

## Steps

1. Preview the Dev → Test deployment and confirm the selected content.
2. Deploy through the pipeline UI and capture the outcome/history.
3. Load a small, stage-appropriate Test dataset.
4. Run Lakehouse data checks and model/report smoke tests.
5. Record any deployment rules, binding behavior, or manual post-deployment actions required.

## Acceptance criteria

- Dev items are deployed to the assigned Test workspace without unrelated items being changed.
- The Test model is bound to the Test Lakehouse and the report to the deployed semantic model.
- Test data and key assertions are present and passing.
- No production deployment occurs in this task.

## Validation

Inspect deployment history and target item relationships; execute the agreed Test checks and save evidence.

## Risks and access

Requires pipeline Admin and suitable workspace permissions on both stages. Workspaces must have initialized workloads and capacity. A deployment promotes definitions, not data.

## Commit and PR

For source or documentation changes, follow root `AGENTS.md` and open a PR after validation. The user controls PR approval/merge. Do not commit unrelated changes.
