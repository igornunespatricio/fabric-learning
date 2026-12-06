# Task 06: Lakehouse data foundation

## Goal

Turn the existing `LabLakehouse` scaffold into a small, reproducible learning dataset with transformations that can be unit-tested.

## Dependencies

- Task 02: the initial PR test workflow is green and required.
- Task 03: `main` has been retired after the history/reference audit.
- Task 05: a feature workspace can be provisioned for the implementation PR.

## Scope

- Define a compact, fictional domain and a few related tables suitable for a Fabric Data Engineer exercise.
- Use deterministic sample input data that can be loaded again in a feature workspace, Test, and Prod.
- Load and validate the first copy in the task's isolated feature workspace; do not use shared Test/Prod data.
- Keep transformation and data-quality logic testable outside Fabric where practical.
- Do not create the semantic model, report, CI workflows, workspace pipeline, or GitHub branch rules in this task.

## Steps

1. Inspect the Lakehouse scaffold and choose the smallest useful schema (for example, dimensions plus a fact table).
2. Before implementing transformations, define expected output schemas, key relationships, and meaningful data-quality rules.
3. Write tests for those contracts first and run them to confirm the new behavior is not yet implemented. Use TDD for transformation and data-quality changes.
4. Add fictional synthetic source fixtures and transformation logic using the repository's chosen language and existing item conventions.
5. Run the tests again and refine the implementation until they pass.
6. Document how to load the same sample data into the feature workspace, Test, and Prod without committing credentials or environment-specific IDs.

## Acceptance criteria

- The dataset is small, fictional, and repeatable.
- The target tables and their relationships are clearly named and documented.
- Transformations are separable from Fabric-specific orchestration where practical.
- Contract tests were written before the implementation and now pass locally and in GitHub Actions.
- Loading the fixture twice produces the same expected result, without depending on external/private data.
- The README explains how the dataset will be used by the semantic model and later test tasks.

## Validation

Run any local validation available for the chosen data format and verify the fixture/schema agree. Record any Fabric-only load step that cannot be exercised locally.

## Risks and access

The current repository has only Lakehouse metadata, not an existing data-engineering implementation. Keep the first dataset intentionally small and avoid introducing a new runtime or dependency unless it is needed for the learning objective.

## Commit and PR

Follow root `AGENTS.md`: after local tests pass, commit/push the feature branch and open a PR automatically. The user controls PR approval/merge. Do not include the separate held, uncommitted implementation unless this task is explicitly requested.
