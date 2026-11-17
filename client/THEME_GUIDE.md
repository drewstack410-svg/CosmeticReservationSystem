# Theme Customization Guide

This guide explains how theming works in the DrewStack Standard Template and how to adapt it for **other products or systems**. Use it when rebranding a deployment, cloning the template, or wiring the same theme model into a different app.

---

## Overview

The theme system has three layers:

| Layer | Purpose | Where it lives |
|-------|---------|----------------|
| **Code defaults** | Fallback when nothing is saved in the database | `client/src/theme/colors.js` |
| **Live palette** | In-memory object used by React components | `palette` export in `colors.js` |
| **Saved theme** | Per-deployment overrides (admin-editable) | Firestore `theme/palette` |

On startup, the app loads the saved palette from the API, merges it over code defaults, and applies it to:

- MUI (`createAppTheme()`)
- CSS variables on `:root`
- Custom `sx` styles that import `palette`

```
App boot
  → ThemePaletteProvider fetches GET /api/theme
  → syncThemePalette(savedPalette)
  → createAppTheme() rebuilds MUI theme
  → UI renders with merged colors
```

---

## Quick start (new project / rebrand)

### 1. Set code defaults (recommended first step)

Edit `client/src/theme/colors.js` → `defaultPalette`:

```javascript
export const defaultPalette = {
  primary: '#00b4d8',        // Main brand color
  primaryDark: '#0096c7',    // Hover / emphasis
  primaryContrast: '#ffffff', // Text on primary buttons
  ink: '#0b0d17',            // Dark surfaces (footer, hero)
  background: '#f4f7f9',     // Page background
  // ...
  buttonStyle: 'gradient',   // or 'flat'
};
```

Also update branding copy (not colors):

- `client/src/theme/brand.js` — app name, tagline, logo paths
- `client/index.html` — `<title>`
- `client/public/logo.svg` — placeholder logo

### 2. Customize from the dashboard (no code)

1. Sign in as a user with **Theme** permission
2. Open **Dashboard → Theme**
3. Edit **Palette** sections (Surfaces, Text, Buttons, etc.)
4. Click **Save**

Changes persist in Firestore and apply on the next page load for all users.

### 3. Reset to code defaults

On the Theme page, use **Restore defaults** (calls `DELETE /api/theme`).

---

## Palette tokens

### Surfaces

| Token | Typical use |
|-------|-------------|
| `background` | Main page background |
| `backgroundAlt` | Subtle sections, cards headers |
| `paper` | Cards, panels, inputs |
| `ink` | Footer, dark hero, legal headers |
| `inkSoft` | Slightly lighter dark surfaces |

### Text

| Token | Typical use |
|-------|-------------|
| `text` | Body text on light backgrounds |
| `textMuted` | Secondary labels, hints |
| `onInk` | Text on dark (`ink`) surfaces |
| `onInkMuted` | Muted text on dark surfaces |
| `onInkHeading` | Headings on dark surfaces |

### Brand colors

| Token | Typical use |
|-------|-------------|
| `primary` | Links, accents, **flat buttons** |
| `primaryLight` / `primaryDark` | Hover states, gradients |
| `primaryContrast` | Text on primary buttons |
| `secondary` | Secondary MUI color (chips, accents) |

### Borders & interaction

| Token | Typical use |
|-------|-------------|
| `border` | Outlines, dividers |
| `borderHover` | Input hover |
| `navHover` | Sidebar item hover background |
| `linkHover` | Footer / dark link hover |

### Status

| Token | Use |
|-------|-----|
| `error`, `success`, `warning`, `info` | Alerts, validation, chips |

### Buttons (gradients only here)

Gradients are **only** used on contained primary buttons — not on footers, heroes, or sidebars.

| Token | Use |
|-------|-----|
| `buttonStyle` | `'gradient'` or `'flat'` |
| `gradientButton` | Contained primary background (gradient mode) |
| `gradientButtonHover` | Hover state (gradient mode) |
| `primary` / `primaryDark` / `primaryContrast` | Flat button fill, hover, text |

---

## Button styles: flat vs gradient

| Style | Appearance | Config |
|-------|------------|--------|
| **Gradient** (default) | Purple → cyan gradient on contained primary buttons | Set `gradientButton` + `gradientButtonHover` in Theme → Buttons |
| **Flat** | Solid `primary` fill, `primaryDark` on hover | Set `buttonStyle` to `flat` and pick flat colors in Theme → Buttons |

Implementation: `getContainedButtonStyles()` in `colors.js` → applied via MUI `MuiButton` `containedPrimary` override in `theme/index.js`.

**In components:** use `variant="contained"` and `color="primary"`. Do not hard-code gradient `sx` on buttons — let the global theme handle it.

---

## Using colors in components

### Preferred: live `palette` object

```jsx
import { palette } from '../theme/colors';

<Box sx={{ bgcolor: palette.paper, borderColor: palette.border, color: palette.text }} />
```

### MUI theme tokens

```jsx
<Button color="primary" variant="contained" />
<Typography color="text.secondary" />
```

### CSS variables (plain CSS / `index.css`)

Set in `applyColorVariables()`:

```css
.my-block {
  background: var(--palette-background);
  color: var(--palette-text);
  border-color: var(--palette-border);
}
```

### Sidebar / custom layout that does not auto-update

Use `useThemePaletteVersion()` so styles rebuild when the palette is saved:

```jsx
import { useMemo } from 'react';
import { useThemePaletteVersion } from '../contexts/ThemePaletteProvider';
import { palette } from '../theme/colors';

function Sidebar() {
  const themeVersion = useThemePaletteVersion();
  const navSx = useMemo(() => ({
    '&.Mui-selected': { bgcolor: palette.primary },
  }), [themeVersion]);

  return <ListItemButton sx={navSx} />;
}
```

After saving in the Theme page, call `refreshAppTheme()` from `useRefreshAppTheme()` so MUI and palette-driven UI update immediately.

---

## Admin Theme page

| File | Role |
|------|------|
| `client/src/pages/theme/Theme.jsx` | Theme settings UI (palette, company, hero) |
| `client/src/components/theme/PaletteEditor.jsx` | Color / gradient / select fields |
| `client/src/utils/validation.js` | `validateThemeSettings()` before save |

Palette field groups are defined in `paletteFieldGroups` inside `colors.js`. To add a new editable token:

1. Add the key to `defaultPalette`
2. Add a field to `paletteFieldGroups`
3. Add the key to `PALETTE_KEYS` in `server/controllers/themeController.js`
4. Use the token in components via `palette.yourKey`

---

## API & database

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/theme` | Load saved theme (`data.palette` or `null`) |
| `PUT` | `/api/theme` | Save `{ palette: { ... } }` |
| `DELETE` | `/api/theme` | Remove saved theme (revert to code defaults) |

### Firestore

```
theme / palette
  palette: { primary, background, buttonStyle, ... }
  updatedAt: timestamp
  updatedBy: string | null
```

### Client API

```javascript
import { fetchTheme, saveTheme, resetTheme } from './api/theme';

const data = await fetchTheme();
await saveTheme({ palette: { primary: '#2563eb' }, updatedBy: userId });
await resetTheme();
```

---

## Porting to another system

Use this checklist when applying the same theme model to a different React + MUI app (or another stack with the same API).

### Client

- [ ] Copy or adapt `client/src/theme/colors.js` (`defaultPalette`, `syncThemePalette`, `applyColorVariables`)
- [ ] Copy `client/src/theme/index.js` (`createAppTheme` + `MuiButton` overrides)
- [ ] Wrap the app in `ThemePaletteProvider` (`client/src/contexts/ThemePaletteProvider.jsx`)
- [ ] Add `fetchTheme` / `saveTheme` API module pointing at your backend
- [ ] Replace hard-coded hex values in components with `palette.*` tokens
- [ ] Remove decorative gradients from non-button UI; use `ink`, `background`, `paper` instead
- [ ] Use `color="primary"` on contained buttons; avoid inline gradient `sx`

### Server

- [ ] Expose `GET` / `PUT` / `DELETE` for palette JSON
- [ ] Whitelist allowed keys in `sanitizePalette()` (see `server/controllers/themeController.js`)
- [ ] Store in your database (Firestore `theme/palette` or equivalent)

### Optional branding (separate from palette)

| File | Content |
|------|---------|
| `theme/brand.js` | Name, tagline, logo |
| `theme/company.js` | Contact, social links, map |
| `theme/hero.js` | Landing hero slides |
| `theme/fonts.js` | Typography |

Company and hero content are saved via the company API, not `/api/theme`.

---

## Design conventions

1. **Gradients are for buttons only** — footers, heroes, and nav use solid `ink` / `primary` colors.
2. **One source of truth** — `defaultPalette` in code, overrides in Firestore; always merge with `{ ...defaultPalette, ...saved }`.
3. **Don't store theme in localStorage** — palette is server-side so all users and devices see the same branding.
4. **Test both button modes** — switch between flat and gradient after changing primary colors.
5. **Contrast** — keep `primaryContrast` readable on flat buttons; keep `onInk` / `onInkMuted` readable on `ink` surfaces.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Flat buttons have no color | Ensure `buttonStyle` is `flat` and `primary` / `primaryContrast` are set; save theme and refresh |
| Saved theme not applied | Check `GET /api/theme` response; confirm `ThemePaletteProvider` runs before render |
| Sidebar colors stale after save | Use `useThemePaletteVersion()` + `refreshAppTheme()` |
| New token not saving | Add key to server `PALETTE_KEYS` and client `defaultPalette` |
| MUI buttons still grey | Use `variant="contained"` `color="primary"` |

---

## Related files

| Path | Description |
|------|-------------|
| `client/src/theme/colors.js` | Palette defaults, sync, CSS variables |
| `client/src/theme/index.js` | MUI theme factory |
| `client/src/contexts/ThemePaletteProvider.jsx` | Load + apply theme on boot |
| `client/src/pages/theme/Theme.jsx` | Admin theme editor |
| `client/src/api/theme.js` | Theme API client |
| `server/models/theme.js` | Firestore theme document |
| `server/controllers/themeController.js` | Palette validation + routes |
| `client/STORAGE_MIGRATION.md` | Local storage → database (separate from palette) |
