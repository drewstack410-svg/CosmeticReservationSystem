# Navbar & Footer Theme — Implementation Guide

How to implement **admin-editable navbar and footer colors** in another system, using the same pattern as this template.

**Prerequisites:** Your app should already have (or you should add) a shared palette layer — code defaults, live in-memory palette, server persistence, and a theme settings UI. See [THEME_GUIDE.md](./THEME_GUIDE.md) for the base theme stack (`defaultPalette`, `syncThemePalette`, `ThemePaletteProvider`, `/api/theme`).

This guide covers the **navbar** and **footer** slice: tokens, component wiring, editor fields, scoping rules, and **realtime preview** (Step 7).

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Admin Theme page (realtime preview)                             │
│  paletteDraft → handlePaletteChange                              │
│       → syncThemePalette(draft)  // mutate live palette          │
│       → refreshAppTheme()        // re-render dashboard chrome   │
│  Save → PUT /api/theme                                           │
│  Unmount without save → revert savedPaletteRef                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  Boot: GET /api/theme → syncThemePalette(saved)                  │
│  Live object: palette.navbarBackground, palette.footerText, …  │
└─────────────────────────────────────────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
   Dashboard AppBar     Landing AuthNavbar    Footer component
   (navbar tokens)      (navbar tokens)       (footer tokens)
```

**Design rules in this template:**

1. **Navbar tokens** → dashboard top header + landing page (`/`) navbar only.
2. **Footer tokens** → public site footer only (separate from navbar and from dashboard sidebar `ink` colors).
3. **One navbar background / one border** — no scroll-state or hero-state color variants.
4. **Realtime preview** → editing palette on the Theme page updates the **actual** dashboard chrome (header, sidebar, background) immediately without saving. See [Step 7 — Realtime preview](#step-7--realtime-preview-full-implementation).

---

## Step 1 — Define palette tokens

Add keys to your `defaultPalette` object (code fallback when nothing is saved):

```javascript
// defaultPalette excerpt — client/src/theme/colors.js

/** Dashboard header + landing page navbar */
navbarBackground: 'rgba(255, 255, 255, 0.92)',
navbarBorder: '#e2e8f0',
navbarText: '#1a1a2e',
navbarTextActive: '#00b4d8',
navbarDrawerHeader: '#f4f7f9',

/** Public site footer */
footerBackground: '#0b0d17',
footerText: '#ffffff',
footerHeading: '#e2e8f0',
footerTextMuted: '#94a3b8',
footerLinkHover: '#00d2ff',
footerBorder: 'rgba(148, 163, 184, 0.2)',
footerIcon: '#c084fc',
```

| Token | Purpose |
|-------|---------|
| `navbarBackground` | Bar fill (dashboard AppBar + landing navbar). Supports `rgba` for frosted glass. |
| `navbarBorder` | Bar outline / bottom border |
| `navbarText` | Title text, nav labels, login label |
| `navbarTextActive` | Active nav link + underline (landing) |
| `navbarDrawerHeader` | Mobile drawer header strip (landing) |
| `footerBackground` | Footer background |
| `footerText` | Base footer text color |
| `footerHeading` | Section headings |
| `footerTextMuted` | Tagline, links, copyright |
| `footerLinkHover` | Link / social hover |
| `footerBorder` | Divider above copyright row |
| `footerIcon` | Contact row icons |

Keep navbar and footer **separate** from generic dark-surface tokens (`ink`, `onInk`) so admins can style header and footer independently.

---

## Step 2 — Register editor fields

Add two groups to `paletteFieldGroups` so they appear in your palette editor:

```javascript
{
  title: 'Navbar',
  fields: [
    { key: 'navbarBackground', label: 'Background', type: 'color', alpha: true },
    { key: 'navbarBorder', label: 'Border', type: 'color' },
    { key: 'navbarText', label: 'Text', type: 'color' },
    { key: 'navbarTextActive', label: 'Active link', type: 'color' },
    { key: 'navbarDrawerHeader', label: 'Mobile menu header', type: 'color' },
  ],
},
{
  title: 'Footer',
  fields: [
    { key: 'footerBackground', label: 'Background', type: 'color' },
    { key: 'footerText', label: 'Text', type: 'color' },
    { key: 'footerHeading', label: 'Heading', type: 'color' },
    { key: 'footerTextMuted', label: 'Muted text', type: 'color' },
    { key: 'footerLinkHover', label: 'Link hover', type: 'color' },
    { key: 'footerBorder', label: 'Divider', type: 'text' },
    { key: 'footerIcon', label: 'Contact icons', type: 'color' },
  ],
},
```

**Field types:**

- `type: 'color'` — hex color picker + optional hex/rgba text input.
- `alpha: true` — adds an opacity slider; values below 100% are stored as `rgba(r, g, b, a)`.
- `type: 'text'` — free-form color string (use for semi-transparent borders like `footerBorder`).

Implement `alpha` support in your color row component by parsing hex/rgba, emitting `rgba(...)` when opacity &lt; 1 (see `PaletteEditor.jsx` → `parseThemeColor`, `formatThemeColor`, `ColorRow`).

---

## Step 3 — Whitelist keys on the server

Only allow known keys when saving. Add every navbar/footer key to your server allowlist:

```javascript
// server/controllers/themeController.js — PALETTE_KEYS excerpt
'navbarBackground',
'navbarBorder',
'navbarText',
'navbarTextActive',
'navbarDrawerHeader',
'footerBackground',
'footerText',
'footerHeading',
'footerTextMuted',
'footerLinkHover',
'footerBorder',
'footerIcon',
```

Persist as JSON (this template: Firestore document `theme/palette`). Merge on read:

```javascript
const merged = { ...defaultPalette, ...savedOverrides };
```

Never trust the client to send only valid keys — filter through `PALETTE_KEYS` in `sanitizePalette()`.

---

## Step 4 — Wire the dashboard header (navbar tokens)

Replace hard-coded AppBar/header colors with `palette.navbar*`. Subscribe to palette updates so live preview works.

```javascript
import { palette } from '../theme/colors';
import { useThemePaletteVersion } from '../contexts/ThemePaletteProvider';

function DashboardLayout() {
  const themePaletteVersion = useThemePaletteVersion();

  const appBarSx = useMemo(
    () => ({
      bgcolor: palette.navbarBackground,
      color: palette.navbarText,
      borderBottom: `1px solid ${palette.navbarBorder}`,
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
    }),
    [themePaletteVersion],
  );

  return (
    <AppBar sx={appBarSx} elevation={0}>
      <Toolbar>
        <Typography variant="h6">{pageTitle}</Typography>
      </Toolbar>
    </AppBar>
  );
}
```

**Important:** Import the live `palette` object (mutated by `syncThemePalette`), not a frozen copy. Use `useThemePaletteVersion()` in `useMemo` dependencies so the bar re-renders when the admin edits colors.

Do **not** use navbar tokens for the sidebar — keep sidebar on `background`, `textMuted`, `navHover`, `primary`, etc.

---

## Step 5 — Wire the public navbar (scoped)

Use navbar tokens **only where you want themed branding** — in this template: **landing page (`/`) only**.

```javascript
function AuthNavbar({ overlay = false }) {
  const themePaletteVersion = useThemePaletteVersion();
  const location = useLocation();

  // Themed navbar only on landing with overlay layout
  const useLandingPalette = overlay && location.pathname === '/';

  const barSx = useMemo(() => {
    if (useLandingPalette) {
      return {
        border: '1px solid',
        borderColor: palette.navbarBorder,
        bgcolor: palette.navbarBackground,
        backdropFilter: 'blur(14px)',
        color: palette.navbarText,
      };
    }
    // Other public pages: default theme surfaces
    return {
      border: '1px solid',
      borderColor: 'divider',
      bgcolor: 'background.paper',
    };
  }, [useLandingPalette, themePaletteVersion]);

  // Nav links: palette.navbarText / palette.navbarTextActive when useLandingPalette
  // Mobile drawer header: palette.navbarDrawerHeader when useLandingPalette
}
```

Mount with overlay on landing only:

```jsx
// Landing.jsx
<AuthNavbar overlay />

// Download.jsx, LegalDocumentPage.jsx
<AuthNavbar />
```

Adapt the `useLandingPalette` condition to your routes (e.g. `pathname === '/'` or a `variant="landing"` prop).

---

## Step 6 — Wire the footer (footer tokens)

Footer always uses footer tokens on every page that renders it:

```javascript
import { palette } from '../theme/colors';
import { useThemePaletteVersion } from '../contexts/ThemePaletteProvider';

function Footer() {
  const themePaletteVersion = useThemePaletteVersion();

  const linkSx = useMemo(
    () => ({
      color: palette.footerTextMuted,
      '&:hover': { color: palette.footerLinkHover },
    }),
    [themePaletteVersion],
  );

  return (
    <Box
      component="footer"
      sx={{
        background: palette.footerBackground,
        color: palette.footerText,
      }}
    >
      <Typography sx={{ color: palette.footerHeading }}>Company</Typography>
      <Link sx={linkSx}>About</Link>
      <Divider sx={{ borderColor: palette.footerBorder }} />
      <Box sx={{ color: palette.footerIcon }}><EmailIcon /></Box>
    </Box>
  );
}
```

Avoid defining `linkSx` at module scope with `palette.*` — the palette mutates in place; module-level styles will not update after theme load or live preview.

---

## Step 7 — Realtime preview (full implementation)

Realtime preview means: while the admin edits colors on the **Theme settings page**, the **real UI** around them (dashboard header, sidebar, page background) updates instantly. There is no separate mock preview panel — the live layout is the preview.

Navbar and footer tokens participate in this system the same way as other palette keys. **Navbar** preview is visible on the Theme page because the dashboard AppBar uses `navbar*` tokens. **Footer** is not visible on the dashboard route; it only applies after save on public pages (see [Extending preview to footer](#extending-preview-to-footer-optional) below).

### How it works (two steps every change)

React does not re-render when you mutate a plain object. This template uses **two** mechanisms together:

| Step | Function | What it does |
|------|----------|--------------|
| 1 | `syncThemePalette(draft)` | Merges draft onto `defaultPalette`, writes into the live `palette` object, syncs MUI `colors`, sets CSS variables |
| 2 | `refreshAppTheme()` | Increments `themeVersion` in context so components subscribed via `useThemePaletteVersion()` re-render |

```
Admin moves color picker
        │
        ▼
handlePaletteChange(key, value)
        │
        ├── setPaletteDraft(next)          ← editor UI state
        │
        └── applyLivePalettePreview(next)
                 │
                 ├── syncThemePalette(next)   ← mutate global palette
                 └── refreshAppTheme()        ← bump version → re-render
                          │
                          ▼
              Dashboard AppBar, sidebar, main background
              read fresh palette.* in useMemo → paint new colors
```

### `syncThemePalette` — the live palette write

```javascript
// client/src/theme/colors.js

export function syncThemePalette(overrides = {}) {
  const merged = { ...defaultPalette, ...overrides };

  Object.keys(defaultPalette).forEach((key) => {
    palette[key] = merged[key];           // same object reference everywhere
  });

  syncColorsFromPalette(palette);         // MUI theme source object
  applyColorVariables(palette);           // :root CSS vars
  return palette;
}
```

Components import `palette` from `colors.js` and read `palette.navbarBackground`, `palette.footerText`, etc. After `syncThemePalette`, those properties hold the draft values **before** save.

### Theme settings page — complete pattern

This is the full realtime preview wiring from `client/src/pages/theme/Theme.jsx`:

```javascript
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from 'react';
import { defaultPalette, palette, syncThemePalette } from '../../theme/colors';
import { useRefreshAppTheme } from '../../contexts/ThemePaletteProvider';

function ThemeSettingsPage() {
  const refreshAppTheme = useRefreshAppTheme();

  // Last persisted snapshot — used for revert + unsaved detection
  const savedPaletteRef = useRef({ ...palette });
  // Latest draft — avoids stale closures on rapid color picker input
  const paletteDraftRef = useRef({ ...palette });

  const [paletteDraft, setPaletteDraft] = useState(() => ({ ...palette }));
  const [savedPalette, setSavedPalette] = useState(() => ({ ...palette }));
  const [draftReady, setDraftReady] = useState(false);

  const applyLivePalettePreview = (draft) => {
    paletteDraftRef.current = draft;
    syncThemePalette(draft);
    refreshAppTheme();
  };

  // Load saved palette into draft when company/theme data is ready
  useEffect(() => {
    if (loading) {
      setDraftReady(false);
      return;
    }
    const snapshot = { ...palette };
    paletteDraftRef.current = snapshot;
    setPaletteDraft(snapshot);
    setSavedPalette(snapshot);
    savedPaletteRef.current = snapshot;
    setDraftReady(true);
  }, [loading]);

  // Sync once draft is ready (layout effect = paint before browser flash)
  useLayoutEffect(() => {
    if (!draftReady) return;
    applyLivePalettePreview(paletteDraftRef.current);
  }, [draftReady]);

  // Revert to last SAVED palette when leaving the page without saving
  useEffect(() => () => {
    syncThemePalette(savedPaletteRef.current);
    refreshAppTheme();
  }, [refreshAppTheme]);

  const handlePaletteChange = (key, value) => {
    const next = { ...paletteDraftRef.current, [key]: value };
    setPaletteDraft(next);
    applyLivePalettePreview(next);
  };

  // IMPORTANT: compare draft to savedPalette — NOT to live palette
  // (live palette is mutated by preview and would always match draft)
  const paletteHasChanges = useMemo(
    () => Object.keys(defaultPalette).some(
      (key) => paletteDraft[key] !== savedPalette[key],
    ),
    [paletteDraft, savedPalette],
  );

  const handleSave = async () => {
    await saveTheme({ palette: paletteDraft });
    syncThemePalette(paletteDraft);
    refreshAppTheme();
    const savedSnapshot = { ...paletteDraft };
    savedPaletteRef.current = savedSnapshot;
    paletteDraftRef.current = savedSnapshot;
    setSavedPalette(savedSnapshot);
  };

  const handleReset = async () => {
    await resetTheme();
    syncThemePalette({});
    refreshAppTheme();
    const resetSnapshot = { ...defaultPalette };
    savedPaletteRef.current = resetSnapshot;
    paletteDraftRef.current = resetSnapshot;
    setSavedPalette(resetSnapshot);
    setPaletteDraft(resetSnapshot);
  };

  return (
    <PalettePanel
      draft={paletteDraft}
      onChange={handlePaletteChange}
      previewing={paletteHasChanges}
    />
  );
}
```

### Previewing indicator

Show when draft ≠ saved (not when draft ≠ live palette):

```jsx
{paletteHasChanges && (
  <Chip label="Previewing" size="small" color="primary" variant="outlined" />
)}
```

Copy for admins:

> Sidebar, page background, and dashboard header update live as you edit. Navbar colors apply to the dashboard header and landing page only. Footer colors apply on the public site. **Save** to keep changes.

### Which surfaces update in realtime (this template)

| Token group | Visible on Theme page? | Updates live while editing? |
|-------------|------------------------|----------------------------|
| `navbarBackground`, `navbarBorder`, `navbarText` | Yes — dashboard AppBar | **Yes** |
| `navbarTextActive`, `navbarDrawerHeader` | No — landing only | No (different route) |
| `footer*` | No — public pages only | No (different route) |
| `background`, `backgroundAlt`, `ink`, sidebar tokens | Yes — sidebar + main area | **Yes** |

Editing **Navbar → Background** on the Theme page changes the **top header bar you see immediately** — that is the realtime navbar preview on dashboard.

### Component requirements (must-do for preview to work)

Any surface that should react during preview **must**:

1. Read colors from the live `palette` import (not hard-coded hex, not a copy taken at mount).
2. Call `useThemePaletteVersion()` and include it in `useMemo` / `useCallback` dependencies (or call the hook so the component re-renders).

**Dashboard header (navbar preview):**

```javascript
const themePaletteVersion = useThemePaletteVersion();

const appBarSx = useMemo(
  () => ({
    bgcolor: palette.navbarBackground,
    color: palette.navbarText,
    borderBottom: `1px solid ${palette.navbarBorder}`,
  }),
  [themePaletteVersion],
);
```

**Footer (updates after save or if you add optional preview — see below):**

```javascript
const themePaletteVersion = useThemePaletteVersion();

const linkSx = useMemo(
  () => ({ color: palette.footerTextMuted, '&:hover': { color: palette.footerLinkHover } }),
  [themePaletteVersion],
);
```

**Anti-patterns that break preview:**

```javascript
// BAD — frozen at module load, never updates
const HEADER_BG = palette.navbarBackground;

// BAD — compares draft to mutated live palette → Save always disabled
const hasChanges = paletteDraft.navbarBackground !== palette.navbarBackground;

// BAD — no version subscription → palette mutates but UI stale
const appBarSx = { bgcolor: palette.navbarBackground };
```

### Theme refresh context

`refreshAppTheme()` must bump a React context value consumed by layout components:

```javascript
// client/src/contexts/ThemePaletteProvider.jsx

export function useThemePaletteVersion() {
  return useContext(AppThemeContext).version;
}

export function useRefreshAppTheme() {
  return useContext(AppThemeContext).refreshTheme;
}

// Inside provider:
const refreshTheme = useCallback(() => setThemeVersion((v) => v + 1), []);
```

Also call `refreshAppTheme()` after boot load, save, and reset — not only during preview.

### Lifecycle summary

| Event | Action |
|-------|--------|
| Theme page opens | Load draft from live `palette`; run `applyLivePalettePreview` |
| Color picker changes | `handlePaletteChange` → `applyLivePalettePreview` |
| Save | Persist API → update `savedPaletteRef` → preview stays (now equals saved) |
| Leave page without save | Cleanup effect → `syncThemePalette(savedPaletteRef.current)` |
| Reset defaults | API delete → `syncThemePalette({})` → update refs |

### Extending preview to footer (optional)

Footer is not mounted on `/dashboard/theme`. To preview footer colors without leaving the admin page:

**Option A — Inline mock:** Render a slim `<FooterPreview draft={paletteDraft} />` strip below the palette editor that reads `palette.footer*` the same way as `Footer.jsx` (with `useThemePaletteVersion()`).

**Option B — iframe:** Embed `<iframe src="/" />` beside the editor; call `syncThemePalette` on parent so the iframe picks up CSS variables if same origin.

**Option C — Second tab:** Keep current behavior; admin opens landing in another tab (requires save for footer, or share palette via same session after preview sync — footer on `/` will reflect live `palette` if user navigates there without unmount cleanup reverting).

Minimal mock pattern:

```javascript
function FooterPreviewStrip() {
  useThemePaletteVersion(); // re-render on preview bump
  return (
    <Box sx={{ bgcolor: palette.footerBackground, color: palette.footerText, p: 2 }}>
      <Typography sx={{ color: palette.footerHeading }}>Footer preview</Typography>
      <Typography sx={{ color: palette.footerTextMuted }}>Muted link sample</Typography>
    </Box>
  );
}
```

Mount on Theme page when `paletteHasChanges` or always below the Footer accordion.

---

## Step 8 — Optional CSS variables

Expose tokens on `:root` for non-React CSS:

```javascript
export function applyColorVariables(p = palette) {
  const root = document.documentElement;
  root.style.setProperty('--palette-navbar-background', p.navbarBackground);
  root.style.setProperty('--palette-navbar-text', p.navbarText);
  root.style.setProperty('--palette-footer-background', p.footerBackground);
  root.style.setProperty('--palette-footer-text', p.footerText);
}
```

Call inside `syncThemePalette()` so variables update on boot, save, and live preview.

---

## Porting checklist

Use this when adding navbar/footer theming to a **new** React + MUI project (adjust paths for your stack).

### Palette & persistence

- [ ] Add navbar + footer keys to `defaultPalette`
- [ ] Add **Navbar** and **Footer** groups to `paletteFieldGroups`
- [ ] Add keys to server `PALETTE_KEYS` / validation
- [ ] Ensure `GET` / `PUT` / `DELETE` theme endpoints merge with defaults

### Components

- [ ] Dashboard header → `palette.navbarBackground`, `navbarBorder`, `navbarText`
- [ ] Public landing navbar → same tokens, gated by route/`overlay` prop
- [ ] Other public navbars → default styling (do **not** use navbar tokens unless intended)
- [ ] Footer → all `palette.footer*` tokens
- [ ] Each component uses `useThemePaletteVersion()` for reactive styles

### Admin UI

- [ ] Palette editor renders Navbar / Footer accordion sections
- [ ] `navbarBackground` field has `alpha: true` (picker + opacity slider)

### Realtime preview

- [ ] `syncThemePalette(draft)` + `refreshAppTheme()` on every palette change
- [ ] `paletteDraftRef` for rapid picker input (avoid stale closures)
- [ ] `savedPaletteRef` for revert on unmount and unsaved detection
- [ ] Unsaved check: `paletteDraft` vs `savedPalette` — **not** vs live `palette`
- [ ] Cleanup on Theme page unmount restores last saved palette
- [ ] `useLayoutEffect` syncs preview when draft first ready
- [ ] **Previewing** chip when `paletteHasChanges`
- [ ] Dashboard AppBar uses `navbar*` + `useThemePaletteVersion()`
- [ ] Footer uses `footer*` + `useThemePaletteVersion()` (live after save; optional mock on Theme page)

### Validation

- [ ] Hex colors validated for `type: 'color'` fields
- [ ] `rgba(...)` accepted for alpha fields and `type: 'text'` dividers

---

## Adapting to non-React / non-MUI systems

The pattern is stack-agnostic:

| Concept | This template | Your system |
|---------|---------------|-------------|
| Code defaults | `defaultPalette` in JS | Theme config file / design tokens JSON |
| Live values | Mutated `palette` object | CSS variables, context store, or theme service |
| Persistence | Firestore + REST | Any DB + your API |
| Live preview | `syncThemePalette` + context version bump | Re-assign CSS vars + force layout re-render |
| Preview target | Actual dashboard chrome (not a mock panel) | Your admin layout shell |
| Dashboard header | MUI `AppBar` + `sx` | Your layout header component |
| Footer | MUI `Box` | Your footer partial / component |

Minimum implementation anywhere:

1. Store 12 string color values (5 navbar + 7 footer).
2. Load merged defaults on app start.
3. Bind header/footer DOM/CSS to those values.
4. Admin form writes to API; optional in-memory preview before save.

---

## Reference implementation (this repo)

| File | Responsibility |
|------|----------------|
| `client/src/theme/colors.js` | Token defaults, `paletteFieldGroups`, `syncThemePalette` |
| `client/src/components/theme/PaletteEditor.jsx` | Color picker + alpha slider |
| `client/src/pages/theme/Theme.jsx` | Realtime preview, save, revert on unmount, Previewing chip |
| `client/src/contexts/ThemePaletteProvider.jsx` | Load theme, version bump |
| `client/src/components/Dashboard.jsx` | Dashboard AppBar styles |
| `client/src/components/AuthNavbar.jsx` | Landing navbar + scoped fallback |
| `client/src/components/Footer.jsx` | Footer styles |
| `server/controllers/themeController.js` | `PALETTE_KEYS`, sanitize, routes |

---

## Related docs

- [THEME_GUIDE.md](./THEME_GUIDE.md) — full palette system, buttons, MUI theme, base porting checklist
