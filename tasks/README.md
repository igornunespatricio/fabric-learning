# Fabric CI/CD learning task backlog

This backlog breaks the goal in [`llm/plan.md`](../llm/plan.md) into one-request-at-a-time tasks. Complete a task only when the user asks for that task; do not continue to the next task automatically.

## Recommended execution order

The numeric prefix is the execution order. Start with repository governance, bootstrap CI against the existing scaffold, retire `main` after CI passes, then build the data/model layers test-first.

| Step | Task | Depends on | Purpose |
|---|---|---|---|
| 01 | [Development branch policy](01-development-branch-policy.md) | — | Set `development` as default and PR-only; temporarily retain `main`. |
| 02 | [Unit tests and GitHub Actions CI](02-unit-tests-and-github-actions-ci.md) | 01 | Establish an initial metadata smoke test and PR check; make it required after it passes. |
| 03 | [Retire `main` after CI](03-retire-main-after-ci.md) | 01, 02 | After green CI and history/reference checks, retire `main` with approval. |
| 04 | [Lakehouse data foundation](04-lakehouse-data-foundation.md) | 02, 03 | Write data/schema tests first, then implement the sample data/transforms. |
| 05 | [Direct Lake model and report](05-semantic-model-and-report.md) | 04 | Define model/report contracts first, then author and test them. |
| 06 | [Fabric environments and deployment pipeline](06-fabric-environments-and-deployment-pipeline.md) | 01, 05 | Establish Dev/Test/Prod workspaces and native promotion stages. |
| 07 | [Feature-workspace provisioning proof](07-feature-workspace-provisioning-proof.md) | 06 | Validate the supported/safe branch-workspace provisioning path. |
| 08 | [Feature-workspace lifecycle automation](08-feature-workspace-lifecycle-automation.md) | 01, 02, 07 | Create a workspace for a feature PR and clean it up safely. |
| 09 | [Feature-workspace integration tests](09-feature-workspace-integration-tests.md) | 04, 05, 08 | Test the Lakehouse, model, and report in the isolated workspace. |
| 10 | [Sync Dev after merge](10-sync-development-workspace-after-merge.md) | 01, 06, 09 | Bring approved changes into the shared Dev workspace. |
| 11 | [Deploy and validate Test](11-deploy-and-validate-test.md) | 06, 10 | Promote Dev to Test and perform release checks. |
| 12 | [Approve and deploy Production](12-approve-and-deploy-production.md) | 11 | Promote validated Test content to Prod with an approval gate. |
| 13 | [Automate release promotion](13-automate-release-promotion.md) | 11, 12 | Optional advanced GitHub Actions/Fabric API orchestration. |
| 14 | [Document the learning workflow](14-document-the-learning-workflow.md) | 12; 13 if completed | Record the final process and evidence. |

Task 13 is an optional extension; it is not required to learn the native Fabric deployment pipeline UI. For an efficient learning path, keep it deferred until Tasks 01–12 work manually.

## Execution and commit agreement

- The user will request a task by number or filename. Work on that task only and stop before starting dependent tasks.
- Implement the task, run the checks named in its acceptance criteria, and present the outcome and diff.
- **Do not commit until the user explicitly approves the completed task.** After approval, create a task-scoped commit with the required co-author trailer.
- With `development` protected as PR-only, make task commits on feature branches and merge them by PR; do not commit directly to `development`.
- For destructive GitHub operations or changes that create/delete Fabric resources or incur capacity cost, get explicit approval for that specific operation before executing it.
- If an implementation depends on an unavailable Fabric feature, tenant setting, identity, or capacity, report the blocker and use the task's documented fallback rather than silently bypassing it.

## Shared assumptions

- The target long-lived Git branch is `development`. Feature branches use `feature/<short-name>` and merge by PR.
- Require PRs before CI exists, but do not select a nonexistent check as required. Once Task 02 passes, require its stable check.
- Keep `main` temporarily as a rollback after switching the default to `development`; retire it in Task 03 only after CI passes and its commits/references are accounted for.
- GitHub Actions handles CI and, after its prerequisites are proven, feature workspace lifecycle. Fabric's native deployment pipeline handles Dev → Test → Prod.
- Only Dev is connected to the long-lived Git branch. Test and Prod remain pipeline stages, not Git branches.
- Feature workspaces are ephemeral and should be removed after the PR closes or merges, but cleanup must target only a workspace created and recorded by this workflow.
- Fabric deployment pipelines deploy supported item definitions, not Lakehouse table data; each environment needs its own data load/refresh.
- Workspace-relation automation relies on a Preview API in the current design. Revalidate its availability before implementing Task 07; use Fabric UI Branch out as the fallback.
