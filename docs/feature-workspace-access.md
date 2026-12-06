# Feature workspace review access

Feature workspaces use the Entra security group `fabric-learning-feature-workspace-reviewers` for read-only review access.

| Setting | Value |
|---|---|
| Tenant ID | `eade29a1-4124-4878-b1fc-1da2776269da` |
| Group object ID | `66853795-c80b-4ad5-9ebe-584b92a415b3` |
| Workspace role | Viewer |
| GitHub Actions secret | `FABRIC_FEATURE_WORKSPACE_REVIEWERS_GROUP_ID` |

The group currently contains:

- `igornunespatricio@igornunespatriciogmail.onmicrosoft.com` (owner and member)
- `fabric_user@igornunespatriciogmail.onmicrosoft.com` (member)

The lifecycle workflow reads the group ID from the repository secret, grants the group Viewer on each feature workspace, and reads back the workspace role assignment to verify it. Future reviewers should be added to this group rather than granted individual workspace roles. Group membership changes may take a short time to propagate.

Each member must be able to sign in with a work or school account in this tenant and meet the tenant's Fabric licensing and access requirements. Viewer is sufficient for review but does not permit editing workspace items.
