# Fabric CI/CD learning task backlog

This backlog breaks the goal in [`llm/plan.md`](../llm/plan.md) into one-request-at-a-time tasks. Follow the repository [`AGENTS.md`](../AGENTS.md) workflow when a task is requested; do not start dependent tasks automatically.

## Recommended execution order

| Step | Task | Depends on | Purpose |
|---|---|---|---|
| 01 | [Development branch policy](01-development-branch-policy.md) | — | Set `development` as default and PR-only; temporarily retain `main`. |
| 02 | [Unit tests and GitHub Actions CI](02-unit-tests-and-github-actions-ci.md) | 01 | Establish an initial metadata smoke test and required PR check. |
| 03 | [Retire `main` after CI](03-retire-main-after-ci.md) | 01, 02 | After green CI and history/reference checks, retire `main` with approval. |
| 04 | [Feature-workspace provisioning proof](04-feature-workspace-provisioning-proof.md) | 01, 02, 03 | Establish the connected Dev base workspace and validate branch-workspace provisioning. |
| 05 | [Feature-workspace lifecycle automation](05-feature-workspace-lifecycle-automation.md) | 01, 02, 04 | Provision one workspace per feature branch; clean up after successful Development sync on merge, or after an unmerged close. |
| 06 | [Lakehouse data foundation](06-lakehouse-data-foundation.md) | 02, 03, 05 | Write data/schema tests first, then implement the sample data/transforms in a feature workspace. |
| 07 | [Direct Lake model and report](07-semantic-model-and-report.md) | 05, 06 | Define model/report contracts first, then author and test them. |
| 08 | [Fabric environments and deployment pipeline](08-fabric-environments-and-deployment-pipeline.md) | 04, 07 | Reuse Dev; establish Test/Prod and native promotion stages. |
| 09 | [Feature-workspace integration tests](09-feature-workspace-integration-tests.md) | 05, 06, 07 | Test the Lakehouse, model, and report in the isolated PR workspace. |
| 10 | [Sync Dev after merge](10-sync-development-workspace-after-merge.md) | 04, 09 | After the user manually merges, sync Development to the merge commit and verify success before feature cleanup. |
| 11 | [Deploy and validate Test](11-deploy-and-validate-test.md) | 08, 10 | Promote Dev to Test and perform release checks. |
| 12 | [Approve and deploy Production](12-approve-and-deploy-production.md) | 11 | Promote validated Test content to Prod with an approval gate. |
| 13 | [Automate release promotion](13-automate-release-promotion.md) | 11, 12 | Optional advanced GitHub Actions/Fabric API orchestration. |
| 14 | [Document the learning workflow](14-document-the-learning-workflow.md) | 12; 13 if completed | Record the final process and evidence. |

Task 13 is an optional extension; it is not required to learn the native Fabric deployment pipeline UI. For an efficient learning path, keep it deferred until Tasks 01–12 work manually.

## Feature implementation workflow

- The user requests one task/file at a time. Create a task-scoped `feature/<short-name>` branch from `development`; never include unrelated or held work.
- Push the new branch to trigger trusted same-repository `feature/*` workspace provisioning before opening the PR. Use that workspace for the implementation and its isolated data checks; associate the PR only after verifying its feature head and `development` base.
- Apply TDD: define contracts, add tests first, confirm they fail for the missing behavior, implement the smallest change, and rerun focused and CI checks.
- After tests pass, commit and push the task-scoped changes and open/update the PR. The user controls PR approval and manually merges; automation must not merge it.
- After a merge, sync Development to the exact merge commit and verify success before deleting only the workspace recorded as owned by that PR and its remote feature branch. If sync fails or ownership is missing/ambiguous, preserve the workspace and report the failure. A PR closed without merging may clean up its recorded feature resources without a Development sync. Review approval alone never triggers cleanup. Deleting an abandoned remote feature branch without a PR may clean up only its recorded workspace. Delete a local branch only if it is clean and no worktree is using it.
- If workspace ownership is missing/ambiguous, cleanup fails, or an identity/tenant/capacity prerequisite is unavailable, stop and report rather than selecting a default or deleting an uncertain resource.
- Use the required Copilot co-author trailer for commits. Never commit directly to `development`.
- Preserve held uncommitted work in its own worktree. Do not stash, overwrite, commit, or push it as part of another task.

## Test responsibilities

- **Unit tests (GitHub Actions, no Fabric capacity required):** deterministic fixtures, transformation/business rules, schema and data-quality contracts, and static checks of repository item definitions. Keep notebook orchestration separate from pure logic where practical.
- **Feature-workspace integration tests:** verify deployed workspace content and dependencies, load a small fixture dataset, check Lakehouse results, and smoke-test Direct Lake semantic model/report integration. These tests use Fabric resources and can incur capacity/runtime costs.
- **Release validation (Test workspace):** repeat essential end-to-end data/model/report checks on content promoted through the native deployment pipeline before approving Prod.

## Shared assumptions

- `development` is the only long-lived Git branch and the protected PR target. Feature branches use `feature/<short-name>`.
- Keep `main` temporarily only until Task 03 retires it; do not create per-stage Test/Prod branches.
- GitHub Actions handles CI and feature-workspace lifecycle after Task 04 validates the provisioning path. Fabric's native deployment pipeline handles Dev → Test → Prod.
- Dev is connected to `development`; feature workspaces are isolated from shared Dev/Test/Prod.
- Feature workspaces are ephemeral. On merge, cleanup waits until Development is verified at the merge commit; sync failure preserves the feature workspace. An unmerged PR close may clean up its owned feature resources. Cleanup must verify workflow ownership and target identity; review approval alone is never sufficient.
- Fabric deployment pipelines deploy supported item definitions, not Lakehouse table data; each feature/Test/Prod workspace needs its own data load/refresh.
- Workspace-relation automation relies on a Preview API in the current design. Revalidate it in Task 04; use Fabric UI Branch out as the fallback.
- Test-first implementation and explicit contract validation apply to data transformations, semantic model/report definitions, and automation code. Manual Fabric operations still require a reproducible validation record.
