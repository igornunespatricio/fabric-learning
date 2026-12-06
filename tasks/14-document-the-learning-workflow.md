# Task 14: Document the learning workflow

## Goal

Capture a concise, reproducible runbook for the completed Fabric CI/CD learning workflow.

## Dependencies

- Task 12: the native Dev → Test → Prod flow has been exercised.
- Task 13 is optional; include its instructions only if it was completed.

## Scope

- Document branch, PR, feature-workspace, CI, sync, deployment, validation, and approval steps.
- Include safe setup/cleanup guidance and known limitations.
- Do not include secrets, tenant-specific credentials, or personal data.

## Steps

1. Summarize the supported branch and workspace model.
2. Document how to start a feature, run checks, inspect CI results, and close/clean up its workspace.
3. Document Dev sync and manual Test/Prod deployment; add automated steps only if Task 13 was completed.
4. Record data refresh responsibilities, permissions, capacity assumptions, and current API/preview caveats.
5. Link the runbook to the task backlog and relevant Microsoft documentation.

## Acceptance criteria

- A learner can follow the documented path without relying on undocumented steps.
- Manual and automated procedures are clearly distinguished.
- Cleanup, approval gates, data-vs-definition behavior, and troubleshooting boundaries are stated.
- No credentials or sensitive identifiers are committed.

## Validation

Review links and instructions against the actual completed workflow; remove claims for steps that were not implemented.

## Risks and access

Fabric capabilities and APIs evolve. Confirm documentation reflects the tested behavior rather than copying aspirational items from the backlog.

## Commit gate

Present the runbook changes and verification. Wait for explicit user approval before committing.
