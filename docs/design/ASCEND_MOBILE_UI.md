# ASCEND mobile UI direction

The current frontend pass establishes a mobile-first visual foundation for the authenticated app.

## Principles

- Use a calm off-white canvas, white surfaces, forest-green brand actions, and restrained borders.
- Keep primary actions within thumb reach, at least 44px tall, with safe-area padding around the bottom navigation.
- Prefer clear hierarchy and readable numeric metrics over decorative HUD effects or dense panels.
- Use short, specific labels in the presentation layer while preserving existing API and progression mechanics.
- Use motion only to confirm interaction or reveal content; respect `prefers-reduced-motion`.

## Shared implementation

The tokens and reusable mobile utilities live in `frontend/src/index.css`. `AppLayout`, `TopAppBar`, and
`BottomNavBar` provide the safe-area shell and navigation rhythm. Authentication screens follow the same
surface, form-label, focus-ring, and error-placement rules.

This pass does not change backend contracts, authoritative fitness calculations, or data ownership rules.
