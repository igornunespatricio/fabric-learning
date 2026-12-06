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
2. Document how to start a feature from a file request, create its branch/workspace, use TDD, open a PR, inspect CI, and clean up its workspace and branch after PR close/merge.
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

## Commit and PR

Follow root `AGENTS.md` and open a PR after link and content validation. The user controls PR approval/merge.
