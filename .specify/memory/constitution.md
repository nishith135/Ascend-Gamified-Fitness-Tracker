<!--
Sync Impact Report
Version change: Template -> 1.0.0
Ratification Date: 2026-11-01
Last Amended: 2026-11-01
Principles:
  - Added Principle I: Honesty Over Precision
  - Added Principle II: No Source, No Value
  - Added Principle III: Ownership and Privacy
  - Added Principle IV: Database-Enforced Invariants
  - Added Principle V: Disciplined Migrations
  - Added Principle VI: Repeatable and Idempotent Data Pipelines
  - Added Principle VII: Test What Matters
  - Added Principle VIII: Small Scope
  - Added Principle IX: Security Basics
  - Added Principle X: "System" UI Consistency and Accessibility
Added sections:
  - Technical Stack & Architecture Constraints
  - Quality & Verification Gates
  - Governance
-->

# ASCEND Constitution

ASCEND is a Solo-Leveling-themed fitness application combining RPG gamification mechanics with disciplined nutrition and training tracking.

## Core Principles

### I. Honesty Over Precision
Never present an estimate as a measurement. A missing nutrient value (`NULL`) is explicitly "unknown", never `0`. Values and amounts MUST carry an explicit confidence flag (`food.data_quality`, `log.amount_method`). The UI MUST display "approximate" when either flag is weak. Calculated totals MUST explicitly state how many entries or foods they are based on.

### II. No Source, No Value
Every reference or curated numerical value (nutrient breakdowns, daily intake targets, formula coefficients) MUST carry a verifiable citation. Nutrient numbers or reference values MUST NEVER be inserted from memory or unverified assumptions.

### III. Ownership and Privacy
Every query MUST return only rows the authenticated user is permitted to view: their own logs, shared foods, and their own custom foods. Every endpoint MUST require authentication by default and enforce strict object-level ownership checks. Ownership isolation MUST be backed by automated tests proving User A cannot read, modify, or delete User B's records.

### IV. Database-Enforced Invariants
Data integrity invariants MUST be enforced at the database schema level using `CHECK`, `UNIQUE`, and `FOREIGN KEY` constraints, not solely through serializer or application-layer validation.

### V. Disciplined Migrations
Migrations MUST be generated explicitly per application (`makemigrations <app>`). Applied migrations MUST NEVER be edited or retroactively changed. `makemigrations --check` MUST pass without ungenerated changes before committing.

### VI. Repeatable and Idempotent Data Pipelines
Data ingestion and calculation pipelines MUST follow a 3-stage lifecycle: staging, transform, upsert. Pipelines MUST be directly runnable from the repository, idempotent on successive executions, and reconcile transformed row counts against the original source data.

### VII. Test What Matters
Automated tests MUST focus on critical invariants: object-level ownership isolation, schema constraints, and nutrient/total calculations. Every feature or bug fix MUST ship with automated tests covering both valid paths and boundary/failure cases.

### VIII. Small Scope
Implement the smallest functional slice that fulfills the defined acceptance criteria. Speculative abstractions and features not immediately required MUST NOT be added. Ambiguities MUST be clarified with the user rather than guessed.

### IX. Security Basics
Secrets, API keys, and credentials MUST NEVER be committed to the repository. Rate limiting MUST be enforced on resource-intensive endpoints. Authentication MUST be required by default across all views and API routers.

### X. "System" UI Consistency and Accessibility
The frontend MUST adhere to the existing "System" visual language (Solo-Leveling aesthetic) and maximize reuse of shared components. All user interfaces MUST be mobile-responsive and maintain accessible color contrast standards.

## Technical Stack & Architecture Constraints

- **Backend**: Django + Django REST Framework (DRF)
- **Frontend**: React with reusable component library and "System" theme
- **Database**: PostgreSQL with strict relational constraints (`CHECK`, `UNIQUE`, `FOREIGN KEY`)
- **Theme**: Solo-Leveling RPG UI aesthetic ("The System")
- **Authentication**: Token/Session authentication enforced globally by default

## Quality & Verification Gates

- **Ownership Verification**: Unit tests verify tenant/user boundaries for all CRUD endpoints.
- **Migration Hygiene**: `python manage.py makemigrations --check` required for every backend change.
- **Constraint Enforcement**: Integrity tests verify that violating inputs fail at the database level.
- **Nutrient Math Validation**: Unit tests cover edge cases (zeroes, nulls, fractional grams, partial data).

## Governance

The ASCEND Constitution defines non-negotiable architectural and domain invariants for the project. It supersedes informal agreements and transient implementation preferences.

- **Amendment Process**: Amendments require a clear rationale, documentation in a pull request, and a version increment.
- **Versioning Policy**: Semantic versioning (`MAJOR.MINOR.PATCH`):
  - `MAJOR`: Fundamental shifts, removals, or backward-incompatible principle updates.
  - `MINOR`: New principles or substantially expanded governance sections.
  - `PATCH`: Wording refinements, grammatical corrections, and minor clarifications.
- **Compliance**: All specifications (`/speckit-specify`), implementation plans (`/speckit-plan`), task breakdowns (`/speckit-tasks`), and pull requests MUST comply with these 10 principles.

**Version**: 1.0.0 | **Ratified**: 2026-11-01 | **Last Amended**: 2026-11-01
