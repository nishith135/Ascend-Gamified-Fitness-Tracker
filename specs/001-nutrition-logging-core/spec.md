# Feature Specification: Nutrition Logging Core

**Feature Branch**: `001-nutrition-logging-core`

**Created**: 2026-11-01

**Status**: Specified

**Input**: User description: "Nutrition logging core. A user can find or add any food, log what they ate with an honest sense of how accurate the amount is, and see daily totals and key micronutrients with honest unknown handling."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Search and Log Food (Priority: P1)

A user wants to quickly find a food they ate (using simple search, tolerant of typos), select it, specify an amount in grams or a familiar household portion (e.g., "2 medium"), and assign it to a meal category (Breakfast, Lunch, Dinner, Snack).

**Why this priority**: Core food logging is the central daily loop of the nutrition experience. Without it, no tracking or totals can occur.

**Independent Test**: Can be tested by searching for an existing food item (e.g., "egg"), selecting "1 large", choosing "Breakfast", and confirming that the food entry appears under Breakfast with accurate calculated nutrients.

**Acceptance Scenarios**:

1. **Given** a user is on the nutrition logging interface, **When** they type a search query like "bannana" or "chicken breast", **Then** the system returns matching foods with typo-tolerance rapidly.
2. **Given** a food item is selected with available household portions, **When** the user selects a portion (e.g., "1 cup") and enters a quantity (e.g., "1.5"), **Then** the system calculates the equivalent grams and populates the log entry.
3. **Given** a food item is selected, **When** the user manually enters a gram amount instead of a portion, **Then** the entry records the exact gram weight.

---

### User Story 2 - Add Missing Custom Food (Priority: P1)

When search yields no results for a desired item, the user is notified and given an option to create a custom food item with a name and core macronutrients (Calories, Protein, Carbohydrates, Fat) entered either per 100g or per serving with a known serving size in grams.

**Why this priority**: Users eat foods not present in public reference databases. If they cannot add custom foods, they hit a dead end and abandon tracking.

**Independent Test**: Can be tested by searching for a non-existent item, clicking "Add Custom Food", entering name and macros, saving, and verifying it is immediately selectable and logged for the user.

**Acceptance Scenarios**:

1. **Given** a search query returns zero matching foods, **When** the search results render, **Then** the user sees a clear notice and a prominent "Add Custom Food" action.
2. **Given** the user creates a custom food, **When** they enter macronutrient values and serving details, **Then** the food is saved as a private, user-owned item marked as user-entered.
3. **Given** a custom food is created by User A, **When** User B searches for foods, **Then** User A's custom food does not appear in User B's search results.

---

### User Story 3 - Approximate Logging (Priority: P1)

A user eating out or eating an unmeasured meal wants to flag their portion as "estimated by eye" so that downstream totals and displays honestly communicate estimation.

**Why this priority**: Upholds the project principle of "Honesty over precision". Users should not feel forced to pretend an estimated restaurant portion was weighed on a lab scale.

**Independent Test**: Can be tested by logging an entry with the "estimated by eye" flag enabled and verifying that the entry and the daily summary prominently display "approximate".

**Acceptance Scenarios**:

1. **Given** a user is logging an entry, **When** they toggle the "Estimated by eye" option, **Then** the logged entry is tagged with an approximate amount method.
2. **Given** one or more entries in a meal or day have weak confidence or estimated amounts, **When** viewing the meal and daily summary, **Then** an "approximate" indicator is displayed alongside the totals.

---

### User Story 4 - Daily Meal Grouping and Dynamic Totals (Priority: P1)

A user views their daily log grouped into meals (Breakfast, Lunch, Dinner, Snack). Totals for calories, macronutrients, and key nutrients are computed directly from the day's entries. Editing or deleting an entry immediately recomputes totals. Totals display how many items are approximate and how many foods contributed valid data for each micronutrient.

**Why this priority**: Provides the primary feedback loop of daily nutrition intake, ensuring totals are always consistent with individual entries.

**Independent Test**: Can be tested by logging two foods, verifying the daily total equals the sum of the entries, editing one entry's quantity, and confirming totals update reactively.

**Acceptance Scenarios**:

1. **Given** multiple logged foods for a day, **When** viewing the daily dashboard, **Then** entries are displayed grouped by meal with subtotals.
2. **Given** a logged food has a missing (NULL) micronutrient value, **When** that micronutrient's total is rendered, **Then** the value is marked as unknown (or partial with a count such as "reflects 3 of 5 foods"), never displayed as zero.
3. **Given** an entry is deleted or modified, **When** the action completes, **Then** the daily totals and honesty indicators immediately reflect the change.

---

### User Story 5 - Core 10 Micronutrients and Intake Limits (Priority: P2)

A user can review their daily intake for the Core 10 micronutrients against an authoritative general adult reference target (with a clear citation) and view intake caps for limit nutrients.

**Why this priority**: Delivers on the deep nutritional value proposition beyond simple calorie counting while adhering to "No source, no value".

**Independent Test**: Can be tested by logging foods with known micronutrient profiles and checking the Core 10 breakdown against the cited reference targets and limit thresholds.

**Acceptance Scenarios**:

1. **Given** a user views the micronutrient breakdown, **When** examining the Core 10, **Then** each nutrient shows current intake, the general adult target, and a cited source for that target.
2. **Given** a nutrient is classified as a limit nutrient (e.g., sodium, added sugars), **When** viewed on the dashboard, **Then** it is presented with a maximum cap rather than a minimum goal.
3. **Given** a nutrient has unknown values across logged entries, **When** displaying its status, **Then** the UI indicates that data is incomplete rather than showing 0% of target.

---

### User Story 6 - Anonymous Search Miss Logging (Priority: P2)

When a search query yields no results, the system anonymously logs the search term to help maintainers identify common food gaps for future database additions.

**Why this priority**: Continuous discovery of missing food items to guide database curation without compromising user privacy.

**Independent Test**: Can be tested by executing a search that yields zero results and verifying that a miss record is created without user-identifying references.

**Acceptance Scenarios**:

1. **Given** an authenticated user searches for "tempeh bacon" which returns zero results, **When** the search completes, **Then** the search term is recorded anonymously with an incremented counter.

---

### User Story 7 - Decommission Quick-Add Presets (Priority: P2)

The legacy quick-add preset buttons (e.g., +Shake, +Meal 550 kcal) are replaced by the full search/add logging flow. Water tracking functionality remains intact.

**Why this priority**: Eliminates ungrounded estimates that violate the honesty principle, streamlining the UI into a unified logging flow.

**Independent Test**: Can be tested by verifying that the old quick-add buttons no longer appear in the UI, while water logging still functions as expected.

**Acceptance Scenarios**:

1. **Given** a user accesses the nutrition tracking view, **When** examining the logging controls, **Then** legacy quick-add buttons (+Shake, +Meal) are absent, and only the food logging and water tracking flows are present.

---

### Edge Cases

- **Zero-Gram Log Attempt**: What happens if a user enters 0 or a negative number for grams or quantity? The system must reject the input with a validation error requiring a positive amount.
- **Nutrient Missing Across All Foods**: What happens if none of the logged foods have data for Vitamin D? The total must explicitly display "Unknown" (e.g., "reflects 0 of 4 foods") and not "0 mcg".
- **Typo Tolerance Edge Cases**: What happens if a user enters random gibberish (e.g., "asdfghjk")? The system returns zero results cleanly and triggers the "Add Custom Food" prompt.
- **Custom Food with Negative Nutrients**: What happens if a user enters negative calories or negative grams in custom food creation? The input is blocked with field validation.
- **Concurrent Deletion**: What happens if a user deletes a log entry that was already removed in another tab? The action handles the absence gracefully and refreshes the day's totals.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide food search with substring matching and typo-tolerance.
- **FR-002**: Food search results MUST prioritize exact and close matches, returning matching foods with their data quality indicators.
- **FR-003**: The system MUST allow users to log an entry by selecting a household portion with a multiplier, or by entering an exact weight in grams.
- **FR-004**: The system MUST allow users to tag any log entry as "estimated by eye".
- **FR-005**: The system MUST compute daily and meal totals dynamically from active food log entries.
- **FR-006**: When computing nutrient totals, the system MUST treat missing (NULL) values as unknown, never converting them to zero.
- **FR-007**: Nutrient totals MUST display data completeness metrics (e.g., number of logged foods contributing data for that nutrient).
- **FR-008**: The system MUST display an "approximate" indicator on any total derived from entries with estimated amounts or weak food data quality.
- **FR-009**: Users MUST be able to create custom foods with name, per-100g or per-serving macronutrients (calories, protein, carbs, fat).
- **FR-010**: Custom foods created by a user MUST be private to that user and never visible to other users.
- **FR-011**: When a search query yields zero results, the system MUST record the query term anonymously for curation analysis.
- **FR-012**: The system MUST display Core 10 micronutrients against cited general adult reference targets sourced from ICMR-NIN RDA 2020.
- **FR-013**: When a user creates a custom food "per serving", the system MUST require the serving size weight in grams so that per-100g nutrient values and portion conversions remain consistent and convertible.
- **FR-014**: For historical dates with no food log entries, the system MUST display legacy running totals with a "Legacy record (no item breakdown)" indicator; for any date with food log entries, totals MUST be dynamically computed from entries.
- **FR-015**: The system MUST decommission legacy quick-add preset buttons (+Shake, +Meal) while preserving existing water tracking capabilities.

### Key Entities

- **Food Item**: Represents a reference food (e.g., USDA SR Legacy) or a user-created custom food. Contains name, source identifier, data quality flag, owner (null for public reference foods, user reference for custom foods), and nutrient values per 100g.
- **Nutrient**: Reference entity representing an individual nutrient (e.g., Protein, Vitamin C, Sodium). Contains display label, plain-language description, measurement unit, priority tier (Core 10 vs secondary), and classification (goal vs limit).
- **Food Portion**: A recognizable household measurement (e.g., "1 slice", "1 cup chopped") linked to a food item with an equivalent weight in grams.
- **Food Log Entry**: A record of a user consuming a specific food item at a designated meal on a specific date. Contains portion reference, portion quantity multiplier, resolved gram weight, and amount method confidence indicator (e.g., weighed vs estimated by eye).
- **Nutrient Target**: A reference intake threshold (target goal or limit cap) for a given nutrient, linked to an explicit source citation.
- **Food Search Miss**: An anonymous record of a search query that returned zero results, containing the search term and occurrence count.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can search for a food, pick a portion, and complete logging an entry in under 15 seconds.
- **SC-002**: 100% of searches with single-character typos or transposed characters for common food names (e.g., "bannana", "chiken") return the intended food in the top 5 results.
- **SC-003**: 100% of missing nutrient values are rendered as unknown or partial counts; zero instances of missing data defaulting to 0.0.
- **SC-004**: Daily totals and meal subtotals update within 500ms of adding, editing, or deleting an entry.
- **SC-005**: Zero data leaks: custom user foods are 100% inaccessible to any other user in search or direct queries.
- **SC-006**: 100% of displayed Core 10 reference targets include a visible, verifiable source citation.

## Assumptions

- **Client Timezone**: The date boundary defining "today" for logging is determined by the user's client/local timezone (provided via the user interface or browser context), defaulting to UTC if unavailable.
- **Meal Categories**: Standard meal categories are fixed to Breakfast, Lunch, Dinner, and Snack.
- **Core Macronutrients**: Mandatory macronutrients for custom foods are Calories, Protein, Total Carbohydrates, and Total Fat. Additional micronutrients are optional.
- **Water Tracking**: Existing water tracking functionality operates independently of food log entries and will remain unchanged.
- **Device Support**: The logging interface is fully responsive across mobile and desktop viewports, using the established "System" visual language.

