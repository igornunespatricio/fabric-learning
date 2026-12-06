# Task 02: Unit-test harness and GitHub Actions CI bootstrap

## Goal

Establish a passing, stable PR check against the current Lakehouse scaffold before feature/data development begins.

## Dependencies

- Task 01: `development` is the default branch and PR-only protection is active.

## Scope

- Add a minimal repository-metadata smoke test and a GitHub Actions workflow for PRs targeting `development`.
- Keep this workflow independent from Fabric capacity, credentials, and feature workspaces.
- Once the workflow passes, configure its stable check as required on `development`.
- Leave domain-specific data/model tests to Tasks 04 and 05, which add assertions before implementation.
- Do not add integration tests or deployment automation here.

## Steps

1. Select a lightweight test runner, preferably using the existing runtime or standard library.
2. Add a smoke test for the existing Lakehouse `.platform` metadata (valid JSON and expected item type/name/logical ID).
3. Configure GitHub Actions to run the test on PRs targeting `development`, with minimal read-only permissions and no Fabric credentials.
4. Verify the workflow passes and that a deliberate metadata-test failure produces a failed PR check.
5. Configure the stable passing check as required for `development` PRs.

## Acceptance criteria

- The scaffold smoke test passes locally and in GitHub Actions.
- A failing test causes a visible failed PR check.
- The workflow requires no Fabric credentials and does not expose secrets to forked/untrusted PR code.
- The check name is stable and suitable for later use as a required branch-protection check.
- `development` requires this check only after its first successful workflow run.

## Validation

Run the same test command locally, inspect the workflow triggers/permissions, verify a green PR run, then read back the required-check rule.

## Risks and access

The repository currently has no test harness or Actions workflows. Do not copy secrets into workflow YAML; integration credentials are out of scope for this task. Keep the smoke test intentionally small; Task 06 adds data-contract tests test-first.

## Commit gate

Present the tests, workflow, and run result. Wait for explicit user approval before committing.
