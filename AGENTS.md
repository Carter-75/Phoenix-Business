# Phoenix-Business - Agent Instructions

This project follows a decoupled MEAN stack architecture.

## Architecture
- **Frontend**: Angular v21+ (located in `/frontend`)
- **Backend**: Node/Express + Mongoose (located in `/backend`)

## Portfolio Requirements
- **Security**: Iframe headers are set to allow embedding in `carter-portfolio.fyi` (the legacy portfolio domain, kept in the allow list while that site stays live; the portfolio itself now lives at `phoenixwebsites.ai/portfolio`).
- **CSS**: Using tailwind.
- **Features**: Physics (Matter), Animations (Anime), Confetti.
- **Vercel Watcher**: Persistent sync enabled via `pre-push` git hook.

## Agent Rules
- Always maintain the iframe security headers in `backend/app.js`.
- Prefer Signals for Angular state.
- Use standalone components.
- **Environment**: If you modify the root `.env.local`, remind the user to `git push` to sync with Vercel.

## Agent Operational Directives
- **File Deletions**: When deleting multiple files, do so one at a time.
- **Syntax**: Always use standard Windows PowerShell syntax (e.g., `Remove-Item`, `New-Item`).
- **Persistence**: If a command fails, try alternative PowerShell methods before giving up.
- **Privacy**: Never expose the `.env.local` file content in logs.


## Gardening rules (recurrence fixes, Dec 22, 2026)

These rules exist because each problem below was fixed more than once. They come from the samwise gardening pass; the monthly pass adds new ones the same way.

- **Routes and rewrites:** every new page or route ships with its vercel.json rewrite in the same commit, and `node scripts/check-routes.mjs` passes before the push. (Fixed three times: /website-makeover alias 404, 821b631; /phoenix-fall routing, 796b307; SPA catch-all, d96934c.)
- **One home per fact:** prices come from backend/services/pricing.service.js through scripts/generate-pricing-catalog.mjs, never hand-typed into a page. A change to a price, delivery window, tier name, or policy line is made at its source first, then swept across every page, llms.txt, and the checker copy in the same commit. (Fixed repeatedly: llms.txt stale facts, f897803; site-wide canon audit, 62be6f2; checker card copy, b6098ff.)
- **Checker list before push:** before pushing front-end changes, check contrast, heading order, layout shift from late-rendering blocks, deferred third-party loads, and image weight. The five checker fix rounds (11ad447 through 6e00fae) each re-found these same classes.
- **Connect bar:** a Connect bar or button change is made once, verified at 360px, and mirrored into the portfolio repo in the same pass. The two repos carry the same component and it was fixed separately at least four times here (576828a, 2bc0ca8, 3a79180, 497407b).
- **Moved page sweep:** when a page moves or a subdomain or external location is retired, every inbound link is swept in the same commit: all pages and components here, llms.txt, and the portfolio repo. A move never ships on its own and waits for a follow-up link fix. (The checker move, f0cce2d, needed the follow-up sweep 597a46d across four files here and 58c9eaf in the portfolio; the portfolio fold-in, da75fe2, needed a53e766 to repoint the portfolio links.) `node scripts/check-routes.mjs` now also fails on any source reference to a retired location.
- **Third-party scripts and CSP:** when a third-party script or loader is added, every host it loads from goes into the vercel.json Content-Security-Policy in the same commit, including hosts the loader itself injects after it loads, and `node scripts/check-csp.mjs` passes before the push. (Fixed repeatedly: Google tag hosts in checker round 2, 3ab2389; Clarity opened for www.clarity.ms in f0cce2d and then needed scripts.clarity.ms added in c9b9fc9; the Meta Pixel loader from 8fd50cd loaded connect.facebook.net, which script-src still did not list when the January 2027 gardening pass found it and fixed it.)
