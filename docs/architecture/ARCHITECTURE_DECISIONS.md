# ASCEND — Architecture Decision Records (ADRs)

This document records significant architectural decisions for the ASCEND platform. Every meaningful change to the system's architecture, data contracts, or boundaries must be documented here using this format.

---

## ADR Template Format

Each record must contain:
- **ID:** Sequential number (e.g., `ADR-001`)
- **Title:** Short, descriptive title
- **Status:** `Proposed`, `Accepted`, `Rejected`, or `Superseded`
- **Date:** ISO Date (`YYYY-MM-DD`)
- **Context:** The problem or requirement prompting the decision
- **Decision:** The chosen approach and technical solution
- **Consequences:** Positive benefits, trade-offs, and migration impacts

---

## Record Index

| ADR ID | Title | Status | Date |
|---|---|---|---|
| [ADR-001](#adr-001-nutrition-domain-service-extraction--postgresql-trigram-indexing) | Nutrition Domain Service Extraction & PostgreSQL Trigram Indexing | Accepted (Implemented) | 2026-11-01 |
| [ADR-002](#adr-002-preservation-of-six-core-attributes-and-progression-mechanics) | Preservation of Six Core Attributes and Progression Mechanics | Accepted | 2026-11-01 |
| [ADR-003](#adr-003-visual-identity--design-system-modernization) | Visual Identity & Design System Modernization | Proposed | 2026-11-01 |
| [ADR-004](#adr-004-workout-session-domain-service-decoupling) | Workout Session Domain Service Decoupling | Proposed | 2026-11-01 |

---

## ADR-001: Nutrition Domain Service Extraction & PostgreSQL Trigram Indexing

- **Status:** Accepted (Implemented)
- **Date:** 2026-11-01

### Context
Nutrition tracking requires sub-50ms food searching across 7,700+ USDA foods and accurate mathematical aggregation of daily calories, macros, and Core 10 micronutrients against clinical RDA guidelines. Calculations must be authoritative, traceable to reference sources, and never treat unknown values as zero.

### Decision
1. Implement a dedicated service layer in `backend/nutrition/services.py` that encapsulates all mathematical operations (gram normalization from household portions, macro summing, and RDA target matching).
2. Use native PostgreSQL trigram indexing (`pg_trgm` extension and `gin_trgm_ops` GinIndex on `FoodItem.name`) combined with `TrigramWordSimilarity` for typo-tolerant, fast food searching.
3. Keep serializers thin, limiting them to validation and deserialization.

### Consequences
- **Positive:** Single source of truth for all nutrition math; frontend receives verified daily summaries; search queries complete under 20ms without external search engine dependencies.
- **Trade-off:** PostgreSQL with `pg_trgm` is required in all development and testing environments (SQLite is unsupported).

---

## ADR-002: Preservation of Six Core Attributes and Progression Mechanics

- **Status:** Accepted
- **Date:** 2026-11-01

### Context
As ASCEND transitions its visual identity from an anime-styled RPG to a clean modern athletic platform, the underlying gamification mechanics must be evaluated for retention.

### Decision
Retain all six core fitness attributes (STR, VIT, AGI, END, FLX, PER), XP leveling mechanics, rank tiers (E through S), streaks, and achievements. Update only the presentation copy and visual representations (e.g., "Athlete Tier" instead of "Hunter Rank"). The underlying mathematical progression and database models remain permanent.

### Consequences
- **Positive:** Preserves the core motivational product hook and eliminates complex database schema migrations.
- **Trade-off:** Modernized UI components must gracefully integrate character attributes into an athletic, non-juvenile aesthetic.

---

## ADR-003: Visual Identity & Design System Modernization

- **Status:** Proposed
- **Date:** 2026-11-01

### Context
The current dark holographic UI (`#050505` obsidian void with crimson glows) causes visual fatigue, projects an amateurish aesthetic, and restricts accessibility. The desired product direction is a premium, clean, editorial fitness interface.

### Decision
Transition the primary frontend experience to a light theme:
1. Warm off-white surfaces (`#FAFAF9`), soft borders, and restrained elevation.
2. Deep Forest Green (`#1B4D3E`) as the primary brand accent.
3. Dedicated semantic macro palette: Purple for protein, Yellow for carbohydrates, Coral for fats.
4. Clean, legible typography with tabular numbers for metric precision.
5. Decommission `ShaderBackground.js` and obsolete glow CSS classes.

### Consequences
- **Positive:** Professional brand positioning, improved readability in bright gym environments, strict accessibility compliance.
- **Trade-off:** Requires comprehensive styling updates across all 11 React pages and shared navigation bars.

---

## ADR-004: Workout Session Domain Service Decoupling

- **Status:** Proposed
- **Date:** 2026-11-01

### Context
Currently, the business logic for finishing a workout session—calculating total volume, awarding XP, updating user attribute points, advancing levels, incrementing streaks, and evaluating unlocked achievements—is implemented inside `WorkoutSessionFinishSerializer.update` in `backend/workouts/serializers.py`.

### Decision
Extract this orchestration logic out of the serializer into a dedicated domain service function: `backend/workouts/services.py:finish_workout_session(session, notes=None)`. The serializer will delegate directly to this service function within an atomic transaction.

### Consequences
- **Positive:** Complies with Architectural Principles 1 & 2 (backend authority and clean separation of concerns); facilitates isolated unit testing without instantiating DRF serializers.
- **Trade-off:** Requires minor refactoring of `workouts/views.py` and serializers while maintaining identical external API response structures.

