---
name: ascend-review
description: Review implementation quality, security, accessibility, and architectural compliance in ASCEND.
---

# ascend-review

The `ascend-review` skill performs a structured quality, security, and architectural review of recently implemented code before it is finalized.

## When to Use

- Immediately following code modifications in the IMPLEMENT phase.
- Prior to declaring any task complete or committing changes.
- Triggered via `/ascend-review` or when entering the REVIEW phase of the standard engineering workflow.

## Review Checklist

1. **Scope Compliance:** Does the diff match the approved plan? Are there extraneous or unrelated changes?
2. **Business Logic Integrity:** Does the frontend attempt any authoritative calculations? Are unknown values preserved as `NULL` instead of zero?
3. **API Contract Compatibility:** Do modified endpoints maintain existing response field names and data types?
4. **Data Integrity & Security:** Are database queries parameterized? Are user-owned records properly scoped to `request.user`? Are secrets kept out of frontend code?
5. **Accessibility & Baseline UI:** Do icon buttons have `aria-label`? Are destructive actions confirmed? Are dynamic viewport units (`h-dvh`) used?
6. **Performance:** Are there unindexed queries or N+1 loops? Are expensive React components properly structured?
7. **Test Coverage:** Are unit tests present and passing? Do tests cover boundary conditions?

## Output Classification

Classify review findings using standard severity levels:
- **BLOCKER:** Critical bugs, security vulnerabilities, business logic leaks, or breaking API changes. Must be fixed before completion.
- **WARNING:** Missing edge case handling, accessibility oversights, or minor performance concerns.
- **SUGGESTION:** Optional code polish or readability enhancements.

## Expected Output Structure

```markdown
# Engineering Review: [Task Name]

## 1. Scope & Diff Audit
- Verified files changed against approved scope.

## 2. Architectural & Logic Compliance
- Backend authority check: [Pass / Fail]
- Data integrity & Null vs Zero check: [Pass / Fail]
- API contract compatibility: [Pass / Fail]

## 3. Findings & Action Items
- **BLOCKER:** [Description & required remediation]
- **WARNING:** [Description & recommended fix]
- **SUGGESTION:** [Minor improvement]

## 4. Review Verdict
- [PASSED / CHANGES REQUIRED / BLOCKED]
```

