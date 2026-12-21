# AGENTS.md — `local-apps-2027`

Guidelines for every agent working inside the `local-apps-2027` monorepo.

## Challenge Overview
- **Goal:** 1 free, offline-first, local-storage, bilingual (`EN` / `SQ`) PWA per week throughout 2027 (52 apps total).
- **Roadmap:** See [ROADMAP_2027.md](./ROADMAP_2027.md).
- **Architecture:** `pnpm` + Turborepo monorepo with `apps/*` and `packages/*`.

## Core Rules for Every App

1. **Local-First Storage (No Backend)**
   - Store all app data locally on the user's device using **Dexie (IndexedDB)** with `APP_ID` as the database name.
   - Do not add servers, user accounts, telemetry, or external tracking.
   - Always pass `db` and `appId` to `<AppLayout>` so users get atomic JSON Export/Import via `@local-apps/storage`.

2. **Bilingual EN / SQ via `@local-apps/ui`**
   - Every visible UI string, label, button, placeholder, toast, badge, empty state, and modal **must** be translated in both English (`en`) and Albanian (`sq`).
   - Reuse shared strings from `useLanguage()` (`t`) and put app-specific strings in `src/i18n.ts` using `useAppTranslations(appTranslations)`.
   - Language preference is persisted globally under `local-apps-lang`.

3. **Shared Shell & Packages**
   - Always wrap each app in `<LanguageProvider>`, `<Toaster position="bottom-center" />`, and `<AppLayout appTitle={...} appId={APP_ID} db={db}>` from `@local-apps/ui`.
   - Do not duplicate the header, theme toggle, language switcher, backup bar, or donate modal inside individual apps.
   - Share common improvements in `packages/ui` or `packages/storage`.

4. **Modals Must Use `createPortal`**
   - Any modal or dialog must render via `createPortal(..., document.body)` from `react-dom` with `fixed inset-0 z-50 flex items-center justify-center p-4` so containing blocks (such as `<header>` with `backdrop-blur-md`) never clip or misalign it.
   - Support Escape key dismissal, backdrop click dismissal, and accessible `role="dialog"` / `aria-modal="true"`.

5. **Mobile-First PWA & Theming**
   - Design responsive layouts starting at mobile widths (~375px) up to desktop (`max-w-5xl` main container).
   - Support both Light and Dark mode using Tailwind CSS v4 `dark:` variants (`.dark` class on `<html>`).
   - Keep `vite-plugin-pwa` enabled in `vite.config.ts`.

6. **Routing & Relative Base Path (`base: './'`)**
   - Every app builds with `base: './'` so it can be hosted under subpaths (e.g., GitHub Pages).
   - **Avoid root-relative History API routing** (`pushState('/foo')`). Keep apps single-view or use hash routing if multiple routes are needed.

7. **Keep `apps/_template` Untouched During App Builds**
   - Never modify `apps/_template` when building an individual app.
   - Scaffold new apps via:
     ```bash
     pnpm new-app <slug> "<Display Name>"
     ```
   - Build/lint individual apps with:
     ```bash
     pnpm --filter <slug> build
     pnpm --filter <slug> lint
     ```

8. **Strict TypeScript Rules**
   - `verbatimModuleSyntax: true` — always use `import type` for type-only imports.
   - `erasableSyntaxOnly: true` — do **not** use TypeScript `enum`s or constructor parameter properties; use union types and `as const` objects instead.
   - `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`.
   - Note: `packages/ui` and `packages/storage` are consumed as raw TypeScript source, so keep them compliant with these rules too.

9. **Form Control Contrast (Light & Dark Mode)**
   - Every `<input>`, `<textarea>`, and `<select>` MUST define explicit background, text, border, and placeholder classes for both light and dark modes (never rely on browser default input backgrounds/colors).
   - Never add `focus:bg-*` without its matching `dark:focus:bg-*` variant.
   - URL/email/code inputs should set `spellCheck={false}` (plus `autoCapitalize="none"` and `autoCorrect="off"` where appropriate).
   - Always verify contrast in both Light and Dark mode before finishing an app.

## Known Future Milestones
- Before Week 4 public launch: replace placeholder URLs/wallets in `packages/ui/src/config/donate.ts` and add 192×192 / 512×512 PWA icons.
- When building Medium/High apps that store IndexedDB `Blob`s (photos, PDFs, audio): extend `@local-apps/storage` backup serialization to support binary data.
