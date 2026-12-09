---
name: codeapp-lazy-router
description: Convert a Power Apps Code App (React + Vite + TypeScript, react-router) so each routed page is lazy-loaded with React.lazy and one Suspense boundary in the app shell. Use this whenever the user wants to code-split, lazy-load, or lazy-route a Code App, shrink its entry bundle or first-load size, or fix a large Vite chunk warning. Use it even if they never say "lazy" and only talk about slow first load, bundle size, or splitting pages into chunks. It is a bundling-only change: page behaviour, layout, copy and permissions stay as they are.
---

# Lazy-load the routed pages of a Code App

This is a bundling change only. Page behaviour, layout, copy and permissions must come out exactly as they went in. A Code App is served from the Power Apps host, so the build config and the CLI-owned files stay untouched. Vite already splits every dynamic `import()` into its own chunk, so the work is in the router and the shell.

## 1. Audit first, change nothing yet

- Find the router file. List every route with its page component, import path and any wrapper (permission gate, feature flag, page on/off guard).
- Confirm the router type. Keep `createHashRouter`, or switch to it if the app uses something else. Hash routing is deliberate here, because the app owns only the URL fragment and a reload lands back on the same page. Do not introduce history-based routing.
- Check each page module has a default export. For a named export, add a default export, or use `lazy(() => import('...').then(m => ({ default: m.Name })))`.
- Find pages that other files import directly, such as a helper that lives in a page module. Those imports keep the page in the main bundle and undo the split. Report them and move the shared code into a shared module rather than leaving them. Moving the code to a shared module is the one allowed change beyond the router and shell.
- Record the baseline: run `npm run build` and note the chunk names and sizes, especially the entry chunk.

## 2. Convert the routes

- Replace each static page import in the router file with a module-level `const XPage = lazy(() => import('<same path>'))`. Keep the constants at module level, never inside a component or render, so the lazy identity stays stable.
- Keep every existing wrapper (permission gate, on/off guard, feature flag) around the lazy element exactly as it is. The gates must still run before a protected page renders.
- Keep the catch-all redirect and any index redirect as they are. Do not lazy-load tiny redirect components, because a chunk costs more than they weigh.
- If the linter raises `react-refresh/only-export-components`, add a file-level disable with a one-line reason, for example "lazy route components are module constants".

## 3. Add one Suspense boundary in the app shell

- Wrap the router `<Outlet />` in a single `<Suspense>` inside the shell. The sidebar and other chrome then stay mounted while a chunk loads. One boundary is enough, and one per page only adds flicker.
- Use the app's existing loading component as the fallback, sized to the content area, with no new design.
- If the shell already animates route changes, keep it and put the Suspense inside the animated wrapper.
- A failed chunk load (a stale tab after a publish, or a network drop) leaves a blank screen. An error boundary around the same Outlet with a retry message would fix that. It is new behaviour, so ask before adding it.

## 4. Leave the build config alone

- Add no `manualChunks` or other `build` options unless a measured problem calls for one. Vite's default splitting is enough.
- Do not edit `power.config.json`, `.power/` or `src/generated/`. They are CLI-owned.
- Add no packages. The change uses `React.lazy` and `Suspense` only.

## 5. Verify

- `npx tsc -b`, the test suite, `npm run build` and `npm run check-packages` all pass.
- Compare the new chunk list with the baseline: the entry chunk shrank, and there is one chunk per page. Report the entry size before and after.
- Open the app, visit every route directly by URL (cold load and reload), and navigate between them. Each page renders, the loading fallback shows briefly on first visit, and permission-gated and switched-off pages still redirect as before.
- Confirm a user without the required role still cannot reach a gated page by typing the URL.
- If the app can't be opened because sign-in needs the user's credentials, say so. State which checks were done by build and tests only.

## 6. Report

- Show the route table: path, page, wrapper, chunk.
- Show the entry bundle size before and after.
- List anything moved or declined, and the pending question about the error boundary.
- Do not commit unless asked.
