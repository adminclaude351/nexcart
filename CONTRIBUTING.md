# Contributing to NexCart

## Branches

One branch per Jira issue, cut from `main`:

```
feature/NEX-108-saved-cards
fix/NEX-257-webhook-idempotency
chore/NEX-249-ci-smoke-suite
```

## Commits and PRs

- Commit messages start with the key: `NEX-257: Record processed webhook events`.
- PR title: `NEX-257: Make payment webhook idempotent`. The **PR conventions** check enforces this.
- Fill in the PR template, link the Jira issue and move it to **In Review**.
- Squash-merge after one approval and green CI. Jira moves to **Done** on merge.

## Code standards

- TypeScript strict mode everywhere. `pnpm lint`, `pnpm typecheck` and `pnpm format:check` must pass.
- **Money**: integer minor units only (`priceMinor`, `totalMinor`). Use `percentOf` / `sumMinor` from
  `@nexcart/shared`. Never use floats or `parseFloat` for amounts.
- **Entities**: every schema change ships with a TypeORM migration. Never enable `synchronize`.
- **Authorization**: every route is authenticated unless marked `@Public()`. Resource ownership must be checked
  in the service (a user can only read or change their own carts, cards, orders, addresses).
- **Webhooks / jobs**: assume at-least-once delivery. Handlers must be idempotent.
- **Logging**: no card data, tokens, passwords or full addresses in logs.
- Tests: new services need unit tests; bug fixes need a regression test that fails before the fix.

## Review checklist

1. Does it do what the Jira issue asks, and nothing surprising?
2. Authorization and ownership checks on every new endpoint.
3. Concurrency: double clicks, retries, duplicate deliveries.
4. Money maths and rounding.
5. Migrations: reversible, safe on a live table.
6. Tests cover the failure path, not only the happy path.
