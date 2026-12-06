# Fabric CI/CD learning plan

## Goal and recommendation

Build a learning-sized Fabric delivery workflow with a Lakehouse, deterministic sample tables, a Direct Lake semantic model, and a Power BI report. Use GitHub for collaboration and CI, an isolated Fabric workspace per feature branch, and one native Fabric deployment pipeline for Dev → Test → Prod.

Use Microsoft's Option 3 for release deployment and Fabric branch workspaces for feature isolation. Keep `development` as the sole long-lived branch and default branch. A trusted same-repository feature-branch push provisions its isolated workspace. The user reviews and manually merges PRs; after a merge, automation syncs Development to the merge commit and cleans up the feature workspace and remote feature branch only after the sync succeeds.

## Target feature flow

When the user requests implementation of a task/file:

1. Create a task-scoped `feature/<name>` branch from `development` and push its initial branch ref.
2. A trusted same-repository push to `feature/*` creates/connects the isolated Fabric workspace before a PR is opened. Verify the workspace/branch mapping before using it; when the PR opens, associate it only after checking that its head is the feature branch and its base is `development`.
3. Use TDD: define contracts, write tests first, confirm they fail, implement, and rerun focused and CI checks.
4. Commit/push the validated feature changes and open or update a PR to `development`.
5. The user reviews and manually merges the PR. Automation never merges it, and a review approval alone does not trigger cleanup.
6. On merge, sync the Development workspace to the exact merge commit and verify success. Only then clean up the workspace recorded as owned by that PR and its remote feature branch. If sync fails or ownership is uncertain, preserve the feature workspace and report the failure. A PR closed without merging may clean up its owned feature resources without syncing Development. Preserve any dirty local branch/worktree.

Do not use the feature workspace for shared Dev/Test/Prod data. Do not merge automatically. A workspace identity or ownership ambiguity is a hard stop, not a reason to guess.

## Current repository and Fabric state

- The repository contains a `LabLakehouse` scaffold and a GitHub Actions metadata smoke-test workflow; later task PRs extend its contract checks.
- `development` is the intended protected integration branch; `main` has been retired.
- Fabric workspace/capacity and branch-workspace API availability must be discovered and verified by Task 04; do not assume a workspace ID or capacity.
- The task backlog is an implementation roadmap, not evidence that Fabric operations have already been performed.

## Recommended implementation order

The numeric prefixes and links in [`tasks/README.md`](../tasks/README.md) match this execution order:

1. **Task 01 — Development branch policy.** Keep `development` default and protected; retain `main` temporarily until CI and history checks pass.
2. **Task 02 — Unit-test CI.** Establish the small metadata/contract test and required PR check.
3. **Task 03 — Retire `main`.** Verify history/references and remove it only with explicit approval.
4. **Task 04 — Feature-workspace provisioning proof.** Establish/verify the connected Dev base workspace and validate Fabric Branch out or the supported API/fallback.
5. **Task 05 — Feature-workspace lifecycle automation.** Provision one feature workspace for each qualifying branch; associate it with the PR and clean up only after merge sync succeeds (or after an unmerged close).
6. **Task 06 — Lakehouse data foundation.** Build deterministic sample data and transformations with contract tests written first.
7. **Task 07 — Direct Lake model and report.** Define expected relationships/measures/report binding before authoring, then validate.
8. **Task 08 — Fabric environments and deployment pipeline.** Reuse Dev; create Test/Prod and the native three-stage deployment pipeline.
9. **Task 09 — Feature-workspace integration tests.** Verify Lakehouse/model/report behavior in the isolated PR workspace.
10. **Task 10 — Sync Dev after merge.** On the user's manual merge, update the shared Dev workspace to the exact merge commit and report a verified result to the cleanup flow.
11. **Task 11 — Deploy and validate Test.** Use the native pipeline UI and stage-specific data.
12. **Task 12 — Approve and deploy Production.** Obtain explicit production deployment approval and validate.
13. **Task 13 — Automate release promotion (optional).** Orchestrate the native pipeline only after the manual process is understood.
14. **Task 14 — Document the learning workflow.** Record tested procedures and limitations.

Task 13 is optional; defer it until Tasks 01–12 work manually.

## Test responsibilities

- **Unit tests (GitHub Actions, no Fabric capacity):** deterministic fixtures, transformation/business rules, schema/data-quality contracts, and static item/workflow checks. Keep pure logic separable from Fabric orchestration.
- **Feature-workspace integration tests:** verify workspace items and bindings, load a small fixture dataset, check Lakehouse results, and run supported semantic-model smoke queries. These checks use Fabric resources and may incur capacity/runtime costs.
- **Release validation:** rerun essential end-to-end checks in Test before user approval for Test → Prod.
- Follow TDD for code and automation: test first, confirm red, implement, then verify green. For Fabric-only behavior, test local decision logic and record the authorized non-production live check separately.

## Safety and implementation constraints

- Fabric deployment pipelines move supported item definitions, not Lakehouse table data; each feature/Test/Prod workspace needs its own load or refresh.
- Revalidate the Preview Create Workspace Relation API in Task 04. Use Fabric UI Branch out as the fallback when the API or tenant configuration is unsuitable.
- GitHub Actions needs a least-privilege identity authorized in Fabric and configured GitHub credentials. Never commit secrets; do not use privileged `pull_request_target` to execute untrusted PR code.
- Use an auditable PR/branch-to-workspace mapping, idempotent provisioning, ownership verification, and visible cleanup failures. Never delete an ambiguous or shared workspace.
- The user manually merges PRs; automation never merges. After a merge, Development must sync successfully to the exact merge commit before the feature workspace or remote branch is deleted. A sync failure preserves the feature workspace for recovery. An unmerged PR close may clean up its owned feature resources without a Development sync. Production deployment remains separately approval-gated.
- Keep commits on feature branches; after validation, commit/push and open the task PR without a separate commit-approval prompt. Do not merge without the user's direction.
- Preserve unrelated dirty work in its own worktree. Never stash, overwrite, commit, or push held task changes as part of another request.

## References

- [Microsoft Fabric CI/CD workflow options](https://learn.microsoft.com/en-us/fabric/cicd/manage-deployment) — Option 3 and release guidance.
- [Development process using branch workspaces](https://learn.microsoft.com/en-us/fabric/cicd/git-integration/branched-workspace) — isolated feature workspace workflow and Preview relationship API.
- [Automate Git integration by using APIs](https://learn.microsoft.com/en-us/fabric/cicd/git-integration/git-automation) — workspace Git automation and credentials.
- [Git Connect REST API](https://learn.microsoft.com/en-us/rest/api/fabric/core/git/connect) — workspace-to-branch connection requirements.
- [Git Update From Git REST API](https://learn.microsoft.com/en-us/rest/api/fabric/core/git/update-from-git) — workspace synchronization and identity support.

## Scope boundary

This plan and the backlog describe the desired implementation; they do not themselves create workspaces, Actions workflows, or deployment stages. Execute one requested task at a time and verify external changes in Fabric/GitHub before reporting success.
