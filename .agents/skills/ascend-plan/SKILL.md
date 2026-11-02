---
name: ascend-plan
description: Produce a detailed, scoped implementation plan for an approved task in ASCEND without modifying files.
---

# ascend-plan

The `ascend-plan` skill takes the findings of an audit or a user feature request and produces an actionable, scoped implementation plan. It MUST NOT modify code or execute changes.

## When to Use

- When planning a bug fix, visual modernization task, service refactor, or feature addition.
- Triggered via `/ascend-plan <task description>` or when entering the PLAN phase of the standard engineering workflow.

## Rules & Safety Constraints

1. **No Implementation:** Do not create or edit application code files during planning.
2. **Strict Scoping:** Keep plans focused on the specific increment requested; explicitly define out-of-scope boundaries.
3. **Approval Required:** Every plan must culminate in a request for user approval before execution starts.
4. **Preserve Contracts:** Plans must respect existing API contracts, database relationships, and progression mechanics unless a change is explicitly justified.

## Workflow

1. State the core problem or requirement clearly.
2. Define exact in-scope tasks and out-of-scope boundaries.
3. List all files that will be created, modified, or deleted.
4. Describe proposed changes by layer (Database, Backend Services, Serializers/Views, Frontend Components, Styles).
5. Specify testing and verification commands.
6. Detail rollback considerations and risks.
7. Present the plan to the user and request approval.

## Expected Output Structure

```markdown
# Implementation Plan: [Feature / Task Name]

## 1. Problem Statement & Objective
- Concise explanation of the goal.

## 2. Scope Boundaries
- **In-Scope:** Specific tasks included.
- **Out-of-Scope:** Explicitly deferred tasks.

## 3. Impact Assessment
- **Backend / Services:** Logic or service functions affected.
- **API Contracts:** Confirm endpoints remain backwards-compatible.
- **Database / Models:** Specify if any schema changes or migrations are needed (flag approval if required).
- **Frontend / UI:** Components and styling changes.

## 4. Affected Files
- `path/to/file1.py` - Description of modification
- `path/to/file2.js` - Description of modification

## 5. Step-by-Step Implementation Sequence
1. Step 1...
2. Step 2...

## 6. Verification & Testing Strategy
- Exact commands to execute (e.g., `python manage.py test <app>`, `npm run build`).

## 7. Approval Checkpoint
- Explicit request for project owner review and sign-off before proceeding.
```

