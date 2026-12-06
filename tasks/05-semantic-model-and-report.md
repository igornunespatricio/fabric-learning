# Task 05: Direct Lake semantic model and report

## Goal

Add a simple Power BI semantic model using Direct Lake over the Task 04 Lakehouse tables, plus a small report that proves the end-to-end relationship.

## Dependencies

- Task 04: Lakehouse schemas and sample data are stable.

## Scope

- Create the semantic model over the Dev Lakehouse.
- Add only the relationships and measures needed to answer a few basic questions about the sample data.
- Create a readable report with a small number of visuals.
- Keep item names/logical identities consistent across stages.
- Do not add a different semantic model deployment strategy or production dashboard scope.

## Steps

1. Confirm the Task 04 Lakehouse tables and stable names.
2. Before authoring, write down the model contract: included tables, relationships, expected measure results for the fixture, and report-to-model binding.
3. Add an executable validation where the item format permits; otherwise make the contract a concise set of repeatable Fabric smoke checks that Task 09 can automate later.
4. Create and validate the Direct Lake model against the Dev Lakehouse.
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

Refresh/load the sample data and test the model and report in Dev against the previously defined contract. Record any Direct Lake prerequisites or unsupported Git representation that requires a portal action.

## Risks and access

The model/report may require Fabric or Power BI permissions and capacity. Confirm item support in Fabric Git integration and deployment pipelines before relying on automatic promotion.

## Commit gate

Present the item definitions and validation evidence. Wait for explicit user approval before committing.
