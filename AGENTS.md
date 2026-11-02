# AGENTS.md — ASCEND Engineering Constitution & Agent Guidelines

This document is the primary instruction entry point and architectural constitution for all AI coding agents working on the ASCEND repository. Every agent interacting with this codebase MUST strictly adhere to the policies, boundaries, and workflows defined herein.

---

## 1. Project Identity & Technology Stack

**ASCEND** is a high-performance fitness platform bridging structured workout tracking, precision nutrition logging, and habit progression into a coherent, motivational training experience.

### Production Stack
- **Backend:** Python 3.12, Django 5.1+, Django REST Framework 3.15+
- **Database:** PostgreSQL with `pg_trgm` extension for trigram fuzzy search
- **Authentication:** JWT via `rest_framework_simplejwt` (stateless access tokens, rotating refresh tokens)
- **Asynchronous Tasks:** Celery with Redis broker (periodic quest rollover, streak evaluation)
- **Frontend:** React 19, React Router v6, Tailwind CSS 3.4+, Recharts, React Calendar Heatmap
- **AI Engine:** Multi-provider LLM interface (`ai/client.py`) supporting OpenAI, Anthropic, Groq, and Ollama with offline deterministic fallbacks and tool calling (`ai/tools.py`)
- **Version Control:** Git repository (Bitbucket is the primary repository and authoritative version-control source of truth; historical references to GitHub remain noted for origin mirrors or migration history where relevant, but Bitbucket is the authoritative upstream source of truth)
- **Development Environment:** Windows, PowerShell, Python venv (`backend/venv`), Node.js

---

## 2. Product Vision & Modernization Direction

ASCEND is undergoing a disciplined visual and experiential evolution from an anime-inspired interface (*Solo Leveling* "Hunter System" HUD) into a **clean, premium, modern fitness application**.

### Features & Mechanics That Must Be Retained
1. **The Six Core Fitness Attributes:** Strength (**STR**), Vitality (**VIT**), Agility (**AGI**), Endurance (**END**), Flexibility (**FLX**), Perception (**PER**).
2. **Progression Systems:** XP curve, user levels, rank tiers (E, D, C, B, A, S), daily streaks, and milestone achievements.
3. **Core Training Capabilities:** Workout session logging, set logging (weight/reps/duration), exercise library/codex, reusable workout templates.
4. **Nutrition Differentiator:** Micronutrient tracking (Core 10 RDA), household portion conversion to grams, daily macro totals, water intake tracking.
5. **Community & AI:** Friend network, leaderboard rankings, and AI performance coaching.

### Modernization Mandate
- Transition from dark obsidian/neon-crimson holographic panels to a **light theme as the primary experience** (clean off-white surfaces, deep forest green primary brand accent `#1B4D3E`, refined typography, subtle borders, restrained elevation).
- Macro visualizations use semantic colors: **Purple** for protein, **Yellow** for carbohydrates, **Coral** for fats.
- Remove overt anime jargon from the presentation layer (e.g. "Dungeon Run" -> "Workout Routine", "Status Window" -> "Overview", "Supply Depot" -> "Nutrition") while preserving the underlying mechanics, database entities, and API contracts.

---

## 3. Strict Safety Boundaries, Git Rules & Approval Levels

AI agents operate under non-negotiable safety and approval constraints:

### 3.1 Git Safety Rules & Version-Control Source of Truth
- **Bitbucket Source of Truth:** Bitbucket is the primary repository and version-control source of truth for ASCEND. Do not treat GitHub and Bitbucket as interchangeable sources of truth.
- **NEVER Discard Work:** **NEVER** run `git reset`, `git checkout --`, `git restore`, `git clean`, or any command that discards working tree changes.
- **NEVER Alter Remote or Commits Unprompted:** **NEVER** stage (`git add`), commit (`git commit`), amend, merge, rebase, or push (`git push`) unless explicitly instructed by the project owner.
- **Protect Existing Work:** **NEVER** assume uncommitted or untracked changes belong to the current task. Always inspect `git status` first and protect existing work.

### 3.2 Approval Boundaries & Risk Categories
AI coding agents must categorize proposed operations and respect their approval requirements:

- **Category A — Low-Risk Implementation Details (Autonomous within Approved Scope):**
  - *Examples:* Component-level styling within an approved design, internal component organization, small readability improvements, non-breaking refactoring within approved scope.
  - *Rule:* These may be handled independently by the agent when they remain strictly within an approved task.

- **Category B — Changes Requiring Explicit Approval (Propose First):**
  - *Examples:* Database model changes, database migrations, API contract changes, authentication or authorization changes, business logic changes, cross-module architectural changes, introducing new dependencies, or modifying core progression/nutrition rules.
  - *Rule:* These must be explicitly proposed (via `/ascend-plan` or ADR) and approved by the project owner before implementation begins.

- **Category C — Destructive or High-Risk Operations (Explicit Operation Permission Required):**
  - *Examples:* Bulk data deletion, destructive database operations, Git history changes, resetting or discarding existing work, production configuration changes.
  - *Rule:* These require explicit, standalone permission for the specific operation from the project owner.

### 3.3 Task-Specific Approval Scope
Approval is strictly task-specific. Approval to implement one feature does **NOT** imply approval to:
- Refactor unrelated modules
- Change architectural boundaries
- Introduce third-party dependencies
- Modify unrelated API contracts
- Alter database schemas
- Change unrelated business rules

If implementation uncovers a need for additional work outside the approved scope, STOP and request approval before proceeding.

### 3.4 Verification & Completion Integrity
- Never claim code is working, a test passed, or a task is finished without executing verification commands and reporting the exact terminal output.

---

## 4. Backend vs. Frontend Authority Boundaries

To prevent business logic leaks and ensure data integrity, responsibilities are strictly partitioned:

### Backend Authority (The Single Source of Truth)
The Django backend owns all:
- Domain business logic and validation rules
- Authoritative mathematical calculations:
  - Daily nutrition totals, macro grams, calorie aggregation
  - Core 10 micronutrient RDA percentages
  - XP rewards, stat distribution, level-up calculations, rank thresholds
  - Streak evaluation, maintenance, and breakage
  - Achievement unlocking and quest progress
- Persistence, data constraints, tenant isolation, and ownership checks
- State transitions (e.g., active session -> finished session)

### Frontend Authority (Presentation & Interaction Only)
The React frontend owns:
- Visual rendering, styling, and responsive layout
- User input handling, client-side form validation, and focus management
- Optimistic UI updates (where safe) and local transient interaction state
- Formatting and presenting backend-calculated values
- Structural loading skeletons, error boundaries, and empty states

> [!CAUTION]
> The frontend must **NEVER** independently calculate or recalculate authoritative values (e.g., computing XP level progression formulas, summing raw nutrient values into daily totals, or determining whether a streak is broken). Always display server-provided totals.

---

## 5. Database & Data Integrity Rules

1. **Nullability vs. Zero:** Missing nutrient data must be treated as `NULL` (unknown), **never zero**. Representing an unmeasured value as zero corrupts nutritional accuracy.
2. **Traceable Attribution:** Food items must maintain their `data_quality` designation (`reference`, `label`, `computed`, `approximate`, `user`).
3. **Gram Normalization:** All nutritional calculations must resolve through gram-normalized amounts derived from household portion weights.
4. **Tenant Isolation:** User-owned records (`FoodLogEntry`, `WorkoutSession`, `WorkoutTemplate`, `NutritionLog`, `Quest`, `Friendship`) must strictly enforce authentication and ownership filters on every read, write, update, and delete operation.
5. **No Unapproved Schema Migrations:** Database migrations must be atomic, reversible, and explicitly reviewed prior to application.

---

## 6. API Contract Preservation

1. Existing API endpoints, request schemas, and response formats are actively consumed by the frontend and must be preserved.
2. When modernizing internal logic, API contracts must remain backwards-compatible.
3. Any proposed breaking change must be logged in `docs/architecture/ARCHITECTURE_DECISIONS.md` and approved before implementation.

---

## 7. UI & Accessibility Standards (`baseline-ui` Integration)

All frontend modifications must comply with the repository's `.agents/skills/baseline-ui/SKILL.md` standard:
- **Mobile-First Layout:** Respect safe-area insets (`safe-area-inset`), dynamic viewport units (`h-dvh` instead of `h-screen`), and thumb navigation zones.
- **Accessibility:** 
  - Every icon-only button must have an explicit `aria-label`.
  - Irreversible or destructive actions (e.g., deleting a food entry or workout session) require confirmation.
  - Form errors must appear adjacent to the invalid input.
- **Visual Discipline:** Avoid gratuitous animations, neon glows, or full-screen canvas shaders. Prefer clean borders, subtle shadows, and tabular numbers (`font-mono` or `tabular-nums`) for numeric metrics.
- **Nutrition Semantic Exception:** Unlike the general rule limiting accent colors, nutrition macro visualizations explicitly require the three semantic colors:
  - **Purple:** Protein
  - **Yellow:** Carbohydrates
  - **Coral:** Fats

---

## 8. Standard 8-Step Engineering Workflow

Every engineering task executed by an AI agent must follow this sequential lifecycle:

```
[1. AUDIT] ──> [2. PLAN] ──> [3. APPROVAL] ──> [4. IMPLEMENT] ──> [5. REVIEW] ──> [6. TEST] ──> [7. DOCUMENT] ──> [8. CHECKPOINT]
```

1. **AUDIT:** Inspect existing code, tests, and documentation. No file modifications. Use skill `/ascend-audit`.
2. **PLAN:** Produce a concise, scoped implementation plan detailing affected files, changes, and verification steps. Use skill `/ascend-plan`.
3. **APPROVAL:** Present the plan to the project owner. **Wait for explicit approval** before modifying code.
4. **IMPLEMENT:** Execute only the approved scope. Stop and notify if architectural changes are needed. Use skill `/ascend-implement`.
5. **REVIEW:** Perform self-review checking scope compliance, data integrity, security, and accessibility. Use skill `/ascend-review`.
6. **TEST:** Execute verification proportionate to the changes based on the impact-based testing matrix in `docs/engineering/ENGINEERING_RULES.md` (e.g. narrow relevant unit tests, build checks, migration checks). Report real commands and outputs.
7. **DOCUMENT:** Update `PROJECT_STATE.md` and relevant architecture docs. Use skill `/ascend-document`.
8. **CHECKPOINT:** Present git diff summary to the user. Await review before any version control operations.

---

## 9. Spec Kit & Local Skill Coexistence

- **Spec Kit (`.specify/`):** Governs formal multi-step feature specification (`/speckit-specify`), implementation planning (`/speckit-plan`), and task execution (`/speckit-implement`) for major capabilities (e.g., `specs/001-nutrition-logging-core/`).
- **ASCEND Local Skills (`.agents/skills/ascend-*`):** Governs daily repository inspection, review, and verification workflows, ensuring compliance with this constitution.
- **Baseline UI (`.agents/skills/baseline-ui`):** Governs design and UI component cleanliness.
- Neither system replaces the other; Spec Kit manages feature lifecycle artifacts, while ASCEND local skills enforce repository engineering discipline.

