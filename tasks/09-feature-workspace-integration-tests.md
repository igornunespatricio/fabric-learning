# Task 09: Feature-workspace integration tests

## Goal

Run small end-to-end Fabric checks in the isolated feature workspace after its branch definitions are synced.

## Dependencies

- Task 05: feature workspaces can be safely created and addressed by PR.
- Task 06: sample data and data-quality expectations exist.
- Task 07: Direct Lake model/report are available.

## Scope

- Add PR-gated integration checks in the PR's isolated feature workspace using small, deterministic fixtures.
- Check Lakehouse item/table/schema and expected transformed data.
- Check that the model and report exist and are correctly bound.
- Add one semantic-model smoke query if the required API and identity support are available.
- Do not run these tests against Test or Prod.

## Steps

1. Write integration checks for the agreed data/model contracts before adding new test behavior; run them against a controlled invalid fixture and confirm failure.
2. Seed/load a minimal dataset into the PR workspace using a repeatable, isolated method.
3. Verify expected tables, schema, relationships, and data-quality assertions.
4. Verify model/report presence and item pairing/binding.
5. Run a small model query if supported; otherwise clearly report the limitation and retain item/binding checks.
6. Publish stable, required PR check results and ensure cleanup runs when the PR closes or merges, including after failed checks.

## Acceptance criteria

- A valid feature PR passes all supported checks.
- Deliberately invalid fixture data causes the relevant check to fail.
- The tests never target shared Dev/Test/Prod data or expose credentials.
- Failed or cancelled checks do not leave an untracked feature workspace after its PR is closed.

## Validation

Run the workflow against valid and intentionally invalid fixtures. Inspect target workspace IDs in logs to confirm isolation.

## Risks and access

Integration checks consume Fabric capacity and require data-load/API permissions. Model query APIs may impose identity or tenant restrictions; use the documented fallback when unavailable.

## Commit and PR

Follow root `AGENTS.md`: use TDD, then commit/push the feature branch and open/update its PR. The user controls PR approval/merge; cleanup remains tied to PR close/merge, not review approval.
