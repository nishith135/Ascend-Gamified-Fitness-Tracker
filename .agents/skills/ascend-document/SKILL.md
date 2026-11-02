---
name: ascend-document
description: Synchronize project documentation, state tracking, and ADRs after changes in ASCEND.
---

# ascend-document

The `ascend-document` skill keeps the ASCEND repository documentation in exact alignment with actual code. It ensures that changes are traceable and that subsequent agent sessions have an accurate project handoff.

## When to Use

- At the conclusion of any meaningful code change, bug fix, or feature milestone.
- Triggered via `/ascend-document` or when entering the DOCUMENT phase of the standard engineering workflow.

## Rules & Constraints

1. **Only Update Relevant Documents:** Avoid churn in unrelated documentation files.
2. **Never Fabricate State:** Document actual verified results; do not mark items complete without evidence.

## Documents to Check & Update

| File | When to Update | What to Update |
|---|---|---|
| `PROJECT_STATE.md` | Every significant task | Update completed work, known issues, priorities, and next approved step. |
| `docs/architecture/ARCHITECTURE_DECISIONS.md` | Architectural or boundary changes | Record a new ADR or update an existing ADR status (e.g. Proposed -> Accepted). |
| `docs/architecture/API_CONTRACTS.md` | Endpoint or schema changes | Update request/response contracts and query parameters. |
| `docs/design/DESIGN_SYSTEM.md` | UI tokens, component standards | Document new approved tokens or component guidelines. |
| `specs/<feature>/tasks.md` | Spec Kit task completion | Mark finished tasks `[x]` with commit/verification references. |

## Expected Output Structure

```markdown
# Documentation Update Summary

- **PROJECT_STATE.md:** [Summary of updates applied]
- **Architecture / API Docs:** [Files updated or confirmed unchanged]
- **Handoff Readiness:** Confirmation that repository state is documented for the next agent session.
```

