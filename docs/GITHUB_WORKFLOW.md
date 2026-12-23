# GitHub Workflow

## Branch rules

- Keep `main` as the stable primary branch.
- Perform initialization and feature work on task-specific branches.
- Current cleanup branch: `chore/code-cleanup` (based on `feature/more-page-redesign`).
- Never push implementation directly to `main`.
- Do not force-push.
- Do not merge without explicit user approval.

## Change workflow

1. Inspect implementation and working tree.
2. Identify risks and edge cases.
3. Explain the intended approach.
4. Obtain approval for significant product or architecture changes.
5. Implement the smallest coherent change.
6. Run relevant lint, tests, and build checks.
7. Review the complete diff.
8. Update documentation and development status.

Never claim a test passed unless it was actually executed.
