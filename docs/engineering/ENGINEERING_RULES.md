# ASCEND — Engineering Rules & Development Conventions

This document specifies the practical technical conventions, coding standards, and testing practices for developers and AI agents working on ASCEND.

---

## 1. Backend Engineering Conventions (Django & DRF)

### 1.1 Separation of Concerns
- **Models:** Own data schema, relational constraints, and core field properties. Avoid embedding external service calls or presentation formatting in models.
- **Serializers:** Own input validation, deserialization, and output transformation. **Do not embed domain orchestration or multi-model mutations inside serializer `update()` or `create()`**.
- **Services:** Complex business logic (nutrition calculations, XP distribution, workout completion) belongs in explicit service modules (e.g., `nutrition/services.py`, `workouts/services.py`).
- **Views:** Orchestrate HTTP requests: authenticate, validate input via serializers, delegate to services, and return serialized responses.

### 1.2 Database & Query Rules
- Always use parameterized ORM queries; never concatenate raw SQL strings.
- Avoid N+1 queries by using `select_related()` (for ForeignKey/OneToOne) and `prefetch_related()` (for ManyToMany/reverse FK).
- For multi-entity writes (e.g., finishing a session and updating stats/achievements), always wrap execution in `with transaction.atomic():`.
- When updating single fields (like streaks or last active date), use `save(update_fields=['field_name'])`.

### 1.3 Error Handling & HTTP Responses
- Raise DRF `serializers.ValidationError` for business rule violations; let DRF handle HTTP 400 responses.
- Return explicit HTTP status codes: `201 Created` for resource creation, `204 No Content` for deletions, `404 Not Found` for missing user resources.

---

## 2. Frontend Engineering Conventions (React & Tailwind)

### 2.1 State Management & Hooks
- Prefer server state fetched via `ApiService` (`services/api.js`).
- Keep local state minimal; avoid duplicate state derived from props or context.
- Avoid unnecessary `useEffect`. Use effects only for external system synchronization (e.g., timers or DOM event listeners).
- Use `useCallback` and `useMemo` deliberately where expensive calculations or reference stability are strictly required.

### 2.2 Component Standards
- Structure components into clear feature folders (e.g., `components/nutrition/`).
- Break down monolithic pages into focused, single-responsibility sub-components.
- Use explicit TypeScript-like prop clarity in JSDoc or PropTypes where appropriate.
- Every interactive element must support keyboard navigation (`Tab`, `Enter`, `Space`) and touch ergonomics.

### 2.3 Styling & Class Ordering
- Use Tailwind utility classes in standard logical order (layout -> sizing -> typography -> visual -> interactive).
- Avoid inline `style={{ ... }}` except for truly dynamic values (like progress bar percentage widths).
- Use `h-dvh` instead of `h-screen` to prevent mobile address bar jumping.

---

## 3. Impact-Based Testing Matrix & Verification Expectations

Testing must be proportionate to the changes made. Agents should run the narrowest relevant tests first and expand outward only when scope or risk justifies it.

### 3.1 Impact-Based Testing Matrix

| Change Type | Expected Verification |
|---|---|
| **CSS or Design Tokens** | Frontend production build (`npm run build`) and visual inspection |
| **React Component** | Frontend build (`npm run build`) and relevant component tests where available |
| **Frontend API Integration** | Frontend build (`npm run build`) and relevant backend/API endpoint tests |
| **Backend Business Logic** | Relevant backend unit and integration tests (e.g. `python manage.py test <app>`) |
| **Database Model or Migration** | Migration checks (`python manage.py makemigrations --check --dry-run`), relevant backend tests, and explicit migration review |
| **Authentication or Authorization** | Relevant permission and security tests (`accounts` / JWT tests) |
| **Cross-Layer Feature** | Relevant backend test suite followed by frontend production build |

### 3.2 Testing Principles
- **Narrowest Scope First:** Run the narrowest relevant tests first. Do not run the entire repository's test suites unnecessarily for isolated changes.
- **Proportionate Expansion:** Expand to broader integration suites only when the scope, cross-module dependencies, or architectural risk justifies it.
- **Honest Reporting:** Never claim a test passed unless it was actually executed in the terminal. Always report the exact command and terminal output.
- **Transparent Limitations:** If a check cannot be executed due to environment limitations (e.g., missing local services or headless display constraints), explicitly explain why rather than fabricating completion.
- **No Unrelated Scope Creep:** Do not modify unrelated code merely to eliminate pre-existing linting or compiler warnings unless explicitly requested.

### 3.3 Backend Test Conventions
- Run app-specific tests using the virtual environment:
  ```powershell
  backend\venv\Scripts\python.exe backend\manage.py test nutrition
  ```
- All test classes must inherit from `django.test.TestCase` or `rest_framework.test.APITestCase`.
- Unit tests must be hermetic and not rely on external networks or unseeded database states.
- Every new business rule or bugfix must be accompanied by unit tests covering both positive execution and boundary/error conditions.

### 3.4 Frontend Verification Conventions
- Verify that the production bundle compiles cleanly:
  ```powershell
  cd frontend; npm run build
  ```
- Report any newly introduced compiler or ESLint warnings immediately and resolve them within the approved scope.

---

## 4. Documentation Expectations

- Update `PROJECT_STATE.md` after any milestone or meaningful task completion.
- Document any new or modified API endpoint in `docs/architecture/API_CONTRACTS.md`.
- Document any architectural decisions in `docs/architecture/ARCHITECTURE_DECISIONS.md`.

