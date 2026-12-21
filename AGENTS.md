This is an Expo/React Native mobile application (**BookDog**, a personal reading tracker). Prioritize mobile-first patterns, performance, and cross-platform compatibility. It targets two Android devices only (Android 10 / API 29 and Android 16 / API 36) and is installed directly: it is never published to an app store.

## Source of truth (read first)

- `project-specs.md` (business rules) and `plan.md` (architecture, data schema, phases, contracts, diagrams) live in `.ia/specs/`. They are the **source of truth**. If a decision changes, update those two files first, then the code and the steering docs.
- Steering docs: `architecture.md`, `react-native-standards.md`, `workflows.md` and `database.md` (also exposed through symlinks in `.clinerules/`). They summarize the two files above for day-to-day work; if they disagree, `project-specs.md` and `plan.md` win.
- Implement in the order of the phases in `plan.md` (section 4). Technical checks still pending (Expo SDK 58 APIs, config options, package versions) are listed in `plan.md` section 7.4: verify them against the official docs before implementing anything that depends on them.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.
4. **Expo MCP:** Use the global Expo MCP server named `"expo"` configured in VS Code for querying official Expo SDK documentation and APIs.

## Commands

This project uses **npm** (`package-lock.json`). Never use bun, yarn, or pnpm.

```bash
npx expo install <package>  # ALWAYS use instead of npm add — resolves SDK-compatible versions
npx expo start              # start the dev server
npm run lint                # lint (npx expo lint), includes the layer-boundary rules
npm run typecheck           # typecheck (npx tsc --noEmit)
npm test                    # unit tests (jest-expo)
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint, typecheck and tests before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils, tests) outside `src/app/`.
- Route files only render screens from `src/features/`; they never access data directly.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`. Features link to each other by route (`router.push('/backup')`), never by importing each other.
- Docs: https://docs.expo.dev/router/introduction.md

## Builds

This app is for personal use and is installed directly on two Android devices; it is never submitted to app stores, so do not use `eas submit`. Plain HTTP is allowed only in development builds (`APP_VARIANT=development`); production builds require HTTPS. If a build is made with EAS, run it as `npx eas-cli@latest <command>`.
Docs: https://docs.expo.dev/eas/index.md

## Rules & Clean Architecture

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` (or `app.config.ts`) and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
- **Layers (`src/`)**: `app/` (routes only), `di/` (composition root), `domain/` (`entities/`, `errors/`, `repositories/`, `rules/`, `use-cases/`), `data/` (`data-sources/`, `dtos/`, `mappers/`, `repositories/`), `features/` (`readings/`, `stats/`, `settings/`, `import-export/`, `sync/`; each with `components/`, `hooks/`, `screens/` as needed) and `shared/` (`theme/`, `i18n/`, `hooks/`).
- **Dependency rule**: dependencies point inward. `domain/` is pure (no React, Expo, or other layers). `data/` does not know `features/`, `shared/`, or `di/`. `features/` and `app/` reach data only through the use cases exported by `src/di/container.ts` (the only place that instantiates concrete implementations), never import `data/` or infrastructure libraries (`expo-sqlite`, `expo-file-system`, `expo-secure-store`, `expo-document-picker` — blocked even though it is unused today —, `expo-sharing`, `expo-crypto`, `@react-native-async-storage/*`), and features never import each other. `di/` may import `expo-crypto` (for `generateId`), and `shared/` may use AsyncStorage for the theme and language preferences. `eslint.config.js` enforces this; a new feature must be added to its `FEATURES` array.
- **Naming**: folders in `kebab-case` (`use-cases/`, `data-sources/`). A file is named after what it exports: `PascalCase` for classes, interfaces, types and components (`ReadingRecord.ts`, `ReadingCard.tsx`); `camelCase` for functions, hooks and instances (`normalizeText.ts`, `useReadings.ts`, `container.ts`). Tests sit next to the code as `*.test.ts`. Use the `@/` alias between top-level folders; relative imports only within the same folder.
- **Language**: code, identifiers and file names in English; **comments and JSDoc in Spanish**; every user-visible string goes through the i18n system (English default, Spanish), never hardcoded in components.
- **JSDoc & File Purpose (Mandatory):** Every file in the codebase must contain a JSDoc block at the top explaining what type of file it is, which Clean Architecture layer it belongs to, what it does, by whom it is called, and with what purpose. Functions and classes document `@param` and `@returns`.
- **Types and data**: no `any`; data from the API or files is validated in `data/mappers/`. DTOs and `snake_case` exist only in `data/`. `ReadingRecord` holds business fields only (no sync/persistence fields). Reading dates (`started_on`, `finished_on`, `reviewed_on`) are `YYYY-MM-DD` calendar dates with no timezone conversion; `created_at`/`updated_at` are ISO/UTC; ids are UUIDs. Deletion is always soft (`is_deleted`).
- **Network and errors**: every request goes through `httpClient` (timeout, cancellation). Base URL comes from `EXPO_PUBLIC_API_BASE_URL`, never hardcoded. The data layer throws only `RepositoryError`; cancellations are ignored without showing anything; no automatic retries; UI messages never expose URLs or infrastructure details.
- **UI**: colors always come from the theme (including status colors), icons are `Ionicons` (no emojis), light and dark modes both supported. Hooks load data once with cancellation and filter in memory.
- **Business rules**: the effective abandonment status (60-day warning, 90-day automatic) is computed, never stored; a reading is `completed` if and only if it has `finished_on`; an author's identity is its exact text and authors are never merged automatically (the author field is a picker of existing authors with "create new author" and a similar-authors warning).
- **Backend and database**: the FastAPI backend lives in a separate repository and is not modified from here; the app depends only on its HTTP contract (`plan.md` 5.x). Follow `database.md` for any SQL work. Never write secrets (API keys, passwords, connection strings) in code or docs; the sync API key lives only in `expo-secure-store`.
- **Command Permissions & Git Restrictions:** 
  - **Non-destructive commands** (`git status`, `ls`, `find`, `SELECT` queries, `npm run typecheck`, `npm run lint`, `npm test`, `npx tsc --noEmit`, `npx expo lint`, etc.) may be executed by the AI **autonomously** without asking for confirmation.
  - **Git Commits & Pushes:** The AI and/or Cline **must never manage Git commits or pushes**. The user is exclusively responsible for manually executing `git add`, `git commit`, and `git push`.
  - **Destructive commands** (`rm`, `mkdir`, `DELETE`/`UPDATE` in databases, etc.) **always require explicit user permission** before execution.
