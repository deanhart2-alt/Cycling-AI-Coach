---
name: Theme context and color system
description: How dark/light mode and units preference are managed in DAG Coach
---

## Architecture
- `context/ThemeContext.tsx` — stores `themeMode` ('dark'|'light'|'system') and `units` ('metric'|'imperial') in AsyncStorage
- `hooks/useColors.ts` — reads `isDark` from `useTheme()` and picks `colors.dark` or `colors.light` palette from `constants/colors.ts`
- `constants/colors.ts` — both `light` and `dark` palettes fully defined; also exports `zones` (training zone colours) and `radius`

## Key rules
- `useColors()` now depends on `ThemeProvider` being in the tree. It will throw if called outside.
- `ThemeProvider` must wrap the entire app — placed just inside `SafeAreaProvider` in `_layout.tsx`, OUTSIDE `AppProvider`.
- Default theme is `'dark'`. First-time AsyncStorage read happens async; dark-to-dark transition means no visible flash.
- `zones` are NOT theme-dependent — they use fixed brand/zone colours regardless of dark/light.

**Why:** The app was dark-only before. Beta required real light mode support and a user-facing toggle.
**How to apply:** Any component needing colours must call `useColors()` inside the ThemeProvider tree. Direct imports of `colors.light` or `colors.dark` bypass theme preference — use `useColors()` instead.
