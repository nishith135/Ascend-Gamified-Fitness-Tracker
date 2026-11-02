---
name: ascend-implement
description: Implement an explicitly approved plan in ASCEND within strict scope and safety boundaries.
---

# ascend-implement

The `ascend-implement` skill executes an approved implementation plan. It delivers clean, functional, tested increments without exceeding approved scope boundaries.

## When to Use

- Only AFTER a plan has been reviewed and approved by the project owner.
- Triggered via `/ascend-implement` or when entering the IMPLEMENT phase of the standard engineering workflow.

## Rules & Safety Constraints

1. **Follow Approved Scope:** Implement only the changes agreed upon in the plan. Do not add unapproved "enhancements" or speculative abstractions.
2. **Stop on Architectural Surprises:** If implementation reveals an unforeseen dependency, database constraint violation, or need for architectural modification, STOP and ask for approval rather than improvising silently.
3. **Preserve Business Logic & Contracts:** Maintain backend authority, nutrition math accuracy, and API response structures.
4. **No Unapproved Dependencies:** Do not add npm or pip packages without explicit justification and owner approval.
5. **No Destructive Git Operations:** Never discard uncommitted work.
6. **Task-Specific Boundaries:** Approval to implement a specific feature does not permit modifying unrelated files, database schemas, or API contracts.

## Workflow (Layer-Agnostic)

1. **Re-verify Scope:** Confirm the approved task scope, affected file list, and risk category from the plan.
2. **Apply Changes According to Planned Dependency Order:**
   - For **frontend-only** work: Modify only the relevant frontend components, utilities, and styles.
   - For **backend-only** work: Modify only the relevant backend services, models, views, or serializers.
   - For **cross-layer** work: Follow the explicit dependency sequence established in the approved plan.
   - Do **NOT** touch layers that are outside the approved scope.
3. **Execute Proportionate Verification:**
   - Execute tests according to the impact-based testing matrix in `docs/engineering/ENGINEERING_RULES.md`.
   - Run the narrowest relevant tests first (e.g. specific app unit tests or component builds).
4. **Handle Edge Cases & Defensive Checks:**
   - Verify boundary conditions (empty states, null vs. zero in nutrition data, mobile viewport heights).
5. **Clean Debug Artifacts:**
   - Remove temporary `console.log` statements, commented-out dead code, or debug scaffolding.
6. **Hand Off to Review & Documentation:**
   - Hand off to `/ascend-review` for quality inspection and `/ascend-document` for state synchronization.

## Expected Output Structure

Upon completion, provide a concise increment report:
- **Files Modified / Created:** Complete list of touched files using repository-relative paths (e.g. `frontend/src/components/...` or `backend/nutrition/...`).
- **Summary of Changes:** Specific explanation of what was changed and why.
- **Verification Commands & Results:** Exact commands executed (e.g., `python manage.py test nutrition`, `npm run build`), their actual terminal output, and explicit identification of any untested areas.
- **Deviations from Plan:** Explicit notice of any minor adaptations made (or confirmation that none occurred).
- **Handoff:** Prompt to proceed to `/ascend-review` and `/ascend-document`.
