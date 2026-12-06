# Task 12: Approve and deploy Production

## Goal

Promote only the Test content that passed validation to the Production stage.

## Dependencies

- Task 11: Test deployment and validation are complete.

## Scope

- Obtain explicit user approval for the Production deployment.
- Deploy Test → Prod using the native Fabric deployment pipeline UI.
- Verify production bindings and load/refresh production data independently.
- Do not add CI/CD API automation here; that is the optional Task 13.

## Steps

1. Confirm Test has not changed since its successful validation; rerun validation if it has.
2. Record the content/commit version that passed Test and prepare a concise release note.
3. Obtain explicit approval before starting the Production deployment.
4. Deploy Test → Prod and verify item-level success and deployment history.
5. Load/refresh Production data and perform a minimal production smoke check.

## Acceptance criteria

- The approved Test version is the version promoted to Prod.
- Production Lakehouse/model/report bindings are correct and its data is independently populated.
- Deployment outcome, release note, and smoke-test result are recorded.
- No unrelated branch or workspace is modified.

## Validation

Review the pipeline operation result and verify the production item relationships and agreed smoke checks.

## Risks and access

Production deployment is a material external change. Requires explicit approval, pipeline Admin, appropriate workspace roles, capacity, and operational readiness.

## Commit and PR

Production deployment still requires the explicit approval described above. For source or documentation changes, follow root `AGENTS.md` and open a PR after validation; the user controls PR approval/merge.
