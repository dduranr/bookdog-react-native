This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.
4. **Expo MCP:** Use the global Expo MCP server named `"expo"` configured in VS Code for querying official Expo SDK documentation and APIs.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules & Clean Architecture

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
- **Domain Subfolders (`src/domain/`)**: `src/domain/` is strictly separated into `entities/`, `repositories/`, and `useCases/`.
- **JSDoc & File Purpose (Mandatory):** Every file in the codebase must contain a JSDoc block at the top explaining what type of file it is, which Clean Architecture layer it belongs to, what it does, by whom it is called, and with what purpose.
- **Command Permissions & Git Restrictions:** 
  - **Non-destructive commands** (`git status`, `ls`, `find`, `SELECT` queries, `npx tsc --noEmit`, `npx expo lint`, etc.) may be executed by the AI **autonomously** without asking for confirmation.
  - **Git Commits & Pushes:** The AI and/or Cline **must never manage Git commits or pushes**. The user is exclusively responsible for manually executing `git add`, `git commit`, and `git push`.
  - **Destructive commands** (`rm`, `mkdir`, `DELETE`/`UPDATE` in databases, etc.) **always require explicit user permission** before execution.

