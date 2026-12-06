# Task 09: Feature-workspace integration tests

## Goal

Run small end-to-end Fabric checks in the isolated feature workspace after its branch definitions are synced.

## Dependencies

- Task 04: sample data and data-quality expectations exist.
- Task 05: Direct Lake model/report are available.
- Task 08: feature workspaces can be safely created and addressed by PR.

## Scope

- Add PR-gated integration checks using small, deterministic fixtures.
- Check Lakehouse item/table/schema and expected transformed data.
- Check that the model and report exist and are correctly bound.
- Add one semantic-model smoke query if the required API and identity support are available.
- Do not run these tests against Test or Prod.

## Steps

1. Seed/load a minimal dataset into the PR workspace using a repeatable, isolated method.
2. Verify expected tables, schema, relationships, and data-quality assertions.
3. Verify model/report presence and item pairing/binding.
4. Run a small model query if supported; otherwise clearly report the limitation and retain item/binding checks.
5. Publish stable, required PR check results and ensure cleanup runs after failures.

## Acceptance criteria

- A valid feature PR passes all supported checks.
- Deliberately invalid fixture data causes the relevant check to fail.
- The tests never target shared Dev/Test/Prod data or expose credentials.
- Failed or cancelled checks do not leave an untracked feature workspace.

## Validation

Run the workflow against valid and intentionally invalid fixtures. Inspect target workspace IDs in logs to confirm isolation.

## Risks and access

Integration checks consume Fabric capacity and require data-load/API permissions. Model query APIs may impose identity or tenant restrictions; use the documented fallback when unavailable.

## Commit gate

Present passing/failing test evidence and the diff. Wait for explicit user approval before committing.
