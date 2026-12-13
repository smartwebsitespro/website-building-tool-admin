# Website Building Tool - Superadmin

React (Vite, TypeScript, Tailwind) app for the tech team: create projects, choose the build type
(worker, wordpress, woocommerce), switch modules on, save the encrypted account token and create
one-time sign-in codes for clients.

- Talks to the `website-building-tool` worker. On `websitebuildingtool.com` the worker serves this app, so calls are
  same-origin. On any other address the calls go to the worker address in `src/lib/api.ts`, or to `VITE_API_BASE`.
- Sign in with the worker's `CONTEXT_KEY`. The key is never stored in the app; only a signed session lives in `sessionStorage`.
- Build: `npm run build` (type check, then Vite). Output folder: `dist`.
- Routes: `/` projects, `/new` new project, `/p/:slug` project. Avoid the worker's API prefixes (`/admin`, `/auth`, `/portal`, `/me`, `/health`, `/host`) for new routes.
