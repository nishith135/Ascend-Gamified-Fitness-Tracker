---
name: ascend-audit
description: Inspect a requested feature, module, or repository area in ASCEND without modifying files.
---

# ascend-audit

The `ascend-audit` skill inspects an area of the ASCEND repository in a strictly read-only manner to diagnose behavior, map architecture, analyze data flows, or prepare for planning.

## When to Use

- When asked to investigate a bug, module, model, or UI component.
- Before formulating any implementation plan or modifying code.
- Triggered via `/ascend-audit <target>` or when entering the AUDIT phase of the standard engineering workflow.

## Rules & Safety Constraints

1. **Strictly Read-Only:** Absolutely no code modifications, file deletions, or configuration changes.
2. **Inspect Code, Not Assumptions:** Read actual source files, serializers, models, views, and components.
3. **Respect Authority Boundaries:** Check whether business logic is properly located in the backend service layer or leaking into serializers/frontend.
4. **Protect Working Tree:** Never run git commands that discard or stage uncommitted changes.

## Workflow

1. Identify the target module, feature, or directory.
2. Read the relevant backend models, views, serializers, services, and tests.
3. Read the relevant frontend components, routes, API clients, and styles.
4. Trace data flow from database query -> backend service -> API endpoint -> frontend component.
5. Identify edge cases, missing error handling, and performance bottlenecks.
6. Check compliance with `AGENTS.md` and `.specify/memory/constitution.md`.

## Expected Output Structure

Generate a concise audit report containing:
- **Scope & Target:** Exact modules/files examined.
- **Existing Implementation:** Summary of current behavior and structure.
- **Data Flow & Dependencies:** Database models, foreign keys, API endpoints, and frontend components involved.
- **Authority Analysis:** Verify whether backend authority is preserved (no frontend calculation leaks).
- **Identified Issues & Risks:** Bugs, performance bottlenecks, technical debt, or safety risks.
- **Recommendations:** Objective next steps to address findings (without executing changes).

