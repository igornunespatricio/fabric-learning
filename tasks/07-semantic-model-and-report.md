# Task 07: Direct Lake semantic model and report

## Goal

Add a simple Power BI semantic model using Direct Lake over the Task 06 Lakehouse tables in the feature workspace, plus a small report that proves the end-to-end relationship.

## Dependencies

- Task 05: a feature workspace can be provisioned for the implementation PR.
- Task 06: Lakehouse schemas and sample data are stable.

## Scope

- Create the semantic model over the feature workspace Lakehouse.
- Add only the relationships and measures needed to answer a few basic questions about the sample data.
- Create a readable report with a small number of visuals.
- Keep item names/logical identities consistent across stages.
- Do not add a different semantic model deployment strategy or production dashboard scope.

## Steps

1. Confirm the Task 06 Lakehouse tables and stable names in the feature workspace.
2. Before authoring, write down the model contract: included tables, relationships, expected measure results for the fixture, and report-to-model binding.
3. Add tests for the model contract before authoring; where the item format does not support local execution, define repeatable Fabric smoke checks that Task 09 can automate.
4. Create and validate the Direct Lake model against the feature workspace Lakehouse.
5. Add the minimum relationships and measures, then verify expected values against the fixture.
6. Create the report, verify its model dependency, and check its visuals against the same expected outcomes.
7. Save supported definitions to Git using the existing Fabric Git workflow.

## Acceptance criteria

- The model is Direct Lake and resolves the intended Lakehouse tables.
- Relationships and measures produce expected results for the sample data.
- The report is bound to this semantic model and renders the selected visuals.
- The expected model/report contract was defined before authoring and its checks pass.
- Definitions are stored in the repository in a form supported by Fabric Git integration.

## Validation

Refresh/load the sample data and test the model and report in the feature workspace against the previously defined contract. Record any Direct Lake prerequisites or unsupported Git representation that requires a portal action.

## Risks and access

The model/report may require Fabric or Power BI permissions and capacity. Confirm item support in Fabric Git integration and deployment pipelines before relying on automatic promotion.

## Commit and PR

Follow root `AGENTS.md`: after local validation passes, commit/push the feature branch and open a PR. The user controls PR approval/merge; the feature workspace remains available until the PR closes or merges.
