# Fabric learning CI/CD and deployment plan

## Goal and recommendation

Build a learning-sized Fabric delivery workflow for the Microsoft Certified: Fabric Data Engineer Associate course: a Lakehouse with sample tables, a Direct Lake semantic model, and a Power BI report. Use GitHub for collaboration and CI, isolated Fabric branch workspaces for feature testing, and one native Fabric deployment pipeline for Dev → Test → Prod.

Use **Microsoft’s Option 3 for release deployment**, combined with Fabric’s **branch-workspace development** flow for feature isolation. Keep `development` as the sole long-lived branch and default branch. Protect it so changes reach it only through pull requests (PRs). Do not maintain a `main` or per-stage Test/Prod branch. Use GitHub Actions for fast PR checks and feature-workspace lifecycle automation; initially promote Dev → Test → Prod through the Fabric deployment pipeline UI so the Fabric-native behavior remains visible while learning. Automate promotion with Fabric APIs only as a later step.

## Current state

- The repository contains a `LabLakehouse` scaffold and Git metadata.
- Local and remote branches include `development` and `main`; GitHub currently points its default branch at `main`.
- There are no GitHub Actions workflows, data tables, semantic model, report, or Fabric workspaces/pipeline represented in the repository.
- This design is decomposed into individually requestable work in [`tasks/README.md`](../tasks/README.md); the task files are a roadmap, not a claim that implementation is complete.

## Target flow

`feature/<name>` + isolated Fabric feature workspace → PR into protected `development` → update shared Dev workspace → native deployment pipeline Dev → Test → Prod.

On PR open, an Action should provision a feature workspace connected to the feature branch; run unit tests and Fabric integration checks; then delete only that workflow-created workspace when the PR is merged or closed. The selected lifecycle is automatic creation and cleanup. The development branch remains the integration line; only Dev/Test/Prod are stages in the native release pipeline.

## Recommended implementation order

The ordered, independently requestable tasks are indexed in [`tasks/README.md`](../tasks/README.md); the numeric prefixes now match execution order.

1. **Bootstrap repository governance (Task 01).** Make `development` the default and require PRs; protect it from force pushes/deletion. Do not require a status check that has not been created. Keep `main` temporarily as a rollback branch.
2. **Bootstrap CI (Task 02).** Add a minimal test harness and GitHub Actions PR check for the current Lakehouse scaffold metadata. Once the check passes, require it for PRs to `development`.
3. **Retire `main` (Task 03).** After CI is green, verify all needed commits and repository references, then delete `main` with explicit approval. Keep the repository history.
4. **Build the Lakehouse with TDD (Task 04).** Write schema and data-quality assertions first, confirm they fail before implementation, then add deterministic sample data and transformations until tests pass.
5. **Build the Direct Lake model and report with TDD (Task 05).** Define model relationships, measure expectations, and report binding/smoke checks before authoring the model/report; validate against the Lakehouse fixture.
6. **Set up Fabric environments (Task 06).** Create Dev, Test, and Prod workspaces with required capacity/permissions. Connect only Dev to the repository's `development` branch. Create a native three-stage deployment pipeline and assign the corresponding workspaces.
7. **Add feature workspaces and integration CI (Tasks 07–09).** Validate the branch-workspace path, automate PR workspace create/cleanup, then test Lakehouse data and model/report binding in isolated feature workspaces.
8. **Sync and release (Tasks 10–12).** After PR merge, update Dev, deploy Dev → Test, validate in Test, then obtain approval before Test → Prod. Each environment loads/refreshes its own Lakehouse data because deployment moves item definitions, not table data.
9. **Automate release promotion optionally (Task 13).** Once the UI flow is understood, optionally orchestrate native deployment-pipeline API calls from GitHub Actions with Test validation and a protected Production approval.
10. **Document results (Task 14).** Record branch/workspace lifecycle, test evidence, deployment history, binding behavior, stage-specific configuration, and limitations encountered.

## Test responsibilities

- **Unit tests (GitHub Actions, no Fabric capacity required):** Python transformation/business rules against small fixtures, schema and data-quality logic, and static checks of repository item definitions. Keep notebook orchestration separate from pure logic where practical so it can be tested locally.
- **Integration tests (feature workspace per PR):** Verify the deployed workspace content and dependencies, load a small fixture dataset, check Lakehouse results, and smoke-test the Direct Lake semantic model/report integration. These tests use Fabric resources and can incur capacity/runtime costs.
- **Release validation (Test workspace):** Repeat essential end-to-end data/model/report checks on the content promoted through the native deployment pipeline before approving Prod.

## Important constraints and safeguards

- Fabric deployment pipelines move supported item definitions, not Lakehouse table data; each feature/Test/Prod workspace must load or refresh data separately.
- Fabric’s Create Workspace Relation API for reproducing branch-out relationships is currently Preview. Validate its availability and tenant suitability before relying on it; if it is unsuitable, use Fabric’s UI Branch out for the first iteration and keep Actions for CI/test orchestration until automation is supported.
- GitHub Actions calling Fabric APIs needs an identity authorized in the Fabric tenant and workspaces. Service-principal API use may require a Fabric admin setting; Fabric GitHub connections for service-principal flows require configured credentials. Use federated/short-lived credentials where supported and least privilege; never commit secrets.
- Feature workspaces require capacity and workspace-admin permissions, and may accumulate cost. Restrict creation to PRs targeting `development`, use deterministic ownership/labels, and clean up only identified ephemeral workspaces.
- Apply branch protection only after CI checks exist or initially require PRs without selecting unavailable required checks. Keep deployment to Prod separately approval-gated.
- Require PRs before CI exists, but do not select a nonexistent check as required. Once Task 02 passes, make its stable check required.
- Keep `main` temporarily as a rollback after switching the default to `development`; retire it in Task 03 only after CI passes and its commits/references are accounted for.
- With `development` protected as PR-only, commit on feature branches and merge by PR; do not commit directly to `development`.
- Use test-first acceptance criteria for Lakehouse data transformations and the semantic model/report; the initial CI bootstrap only validates the existing scaffold.
- This is a learning plan, not a full production security, governance, resilience, or multi-developer operating model.

## References

- [Microsoft Fabric CI/CD workflow options](https://learn.microsoft.com/en-us/fabric/cicd/manage-deployment) — Option 3 and release guidance.
- [Development process using branch workspaces](https://learn.microsoft.com/en-us/fabric/cicd/git-integration/branched-workspace) — isolated feature workspace workflow and Preview relationship API.
- [Automate Git integration by using APIs](https://learn.microsoft.com/en-us/fabric/cicd/git-integration/git-automation) — workspace Git automation and credentials.
- [Git Connect REST API](https://learn.microsoft.com/en-us/rest/api/fabric/core/git/connect) — workspace-to-branch connection requirements.
- [Git Update From Git REST API](https://learn.microsoft.com/en-us/rest/api/fabric/core/git/update-from-git) — workspace synchronization and identity support.

## Scope boundary

This file and the task backlog record the proposed implementation. Creating these documents does not itself change GitHub branch settings, delete branches, provision Fabric workspaces, create Actions workflows, or deploy Fabric content.

## Task execution agreement

- The learner requests one numbered task at a time; later tasks do not start automatically.
- For each requested task, implement and validate it, present the diff and results, then wait for explicit approval before creating a task-scoped commit.
- Obtain task-specific approval before destructive GitHub operations or material Fabric workspace/capacity changes.
- Add the required Copilot co-author trailer to commits unless the user asks otherwise.
