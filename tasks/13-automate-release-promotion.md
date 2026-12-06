# Task 13: Automate release promotion (optional)

## Goal

After the manual release path is understood, optionally orchestrate native Fabric pipeline promotions and gates from GitHub Actions.

## Dependencies

- Task 11: Dev → Test promotion and validation are understood.
- Task 12: Test → Prod approval and deployment are understood.

## Scope

- Use GitHub Actions to orchestrate the existing Fabric deployment pipeline API, not replace its stage model.
- Keep Test validation as a gate and require approval for Prod through a protected GitHub Environment.
- Record the source commit SHA, pipeline operation ID, and outcome.
- Do not proceed if identity permissions, deployment permissions, or API support are unclear.

## Steps

1. Revalidate current deployment-pipeline API support, permissions, scopes, and Fabric tenant settings.
2. Configure a least-privilege identity and protected GitHub Environment; store no credentials in source.
3. Add idempotent jobs for Dev → Test, Test validation, approval, then Test → Prod.
4. Poll long-running deployment operations and surface per-item failures.
5. Ensure failed Test validation blocks Prod and that a different/unvalidated commit cannot be promoted.
6. Document rollback/recovery limitations; do not automate destructive recovery actions.

## Acceptance criteria

- The workflow deploys only the intended adjacent stages and waits for each operation to finish.
- Test failures block Production; Production waits for the configured approval.
- Logs identify the source commit and operation outcome without exposing secrets.
- The manual UI path remains documented as a fallback.

## Validation

Test workflow logic in a non-production-safe scenario and verify approvals/checks. Any actual production run requires separate explicit approval.

## Risks and access

Requires deployment-pipeline Admin, workspace roles, `Pipeline.Deploy` authorization, tenant-approved identity, and protected environment configuration. API behavior and scopes must be checked against current Microsoft documentation at implementation time.

## Commit and PR

Follow root `AGENTS.md` for TDD, task-scoped commits, and PR creation. The user controls PR approval/merge; actual production deployment still requires separate explicit approval.
