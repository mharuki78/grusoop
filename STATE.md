# 배곧회의실 — current state

- Updated: 2026-12-02 (Asia/Seoul)
- Author: Codex
- Active work: rename fork, enable hosted UI/local server connection, GitHub sync and Vercel deployment.

## User decisions

- Keep the original local AI CLI workflow. Vercel hosts the web UI; the PC runs its local server.
- GitHub/Vercel account identification and commit author information may be used for this task. Paid operations require separate approval.

## Current state

- Cloned mharuki78/grusoop into this project.
- Added hosted connection gate, shared API URL resolution, exact-origin CORS and local startup instructions.
- GitHub write permission and Vercel team connection verified.
- npm test: 4 tests passed. Web TypeScript/Vite production build passed. ESLint: 0 errors, 9 existing warnings.
- Chrome 158 desktop (1440px) and mobile (390px) connection screens checked, with no horizontal overflow. Invalid address, unavailable server, synthetic connected Home/Debate navigation and disconnect/reconnect checked. No API requests occur before Connect; reduced-motion skips entrance animation.
- Real isolated server health and exact-origin CORS verified. Transparent mark checked on light and dark surfaces.
- Server dependency audit: 0 vulnerabilities. Web dependency audit: 1 inherited low-severity diff advisory in unused patch-parsing APIs; Windows cross-spawn critical advisory fixed through compatible lockfile update.
- No real user AI accounts, conversation history or AI generation used in tests.

## Next

Complete independent review, sync verified files, then link and verify Vercel deployment. Record actual URLs and commit evidence after execution.

## Verification limits

Real AI generation and native terminal sessions have not been run. Public HTTPS-to-loopback permission will be checked on the deployed page using synthetic responses. No project Figma source file was provided, so the existing coded Astryx design and original assets remain the design authority.

New-session automatic loading: unverified.
