# 배곧회의실 implementation and deployment

- Date: 2026-12-02, Asia/Seoul
- Task ID: baegot-deployment-20261202
- Author: Codex

User requested adapting the supplied Grusoop fork, renaming it 배곧회의실, syncing to GitHub and deploying on Vercel. User chose the hosted frontend with local PC server rather than an AI API rewrite.

Implementation preserves local/desktop same-origin APIs. Hosted mode requires an explicit connection action before mounting the application. JSON, image, document download, session stream, notice stream and terminal stream URLs share the selected loopback backend. The server binds to 127.0.0.1 and accepts exact configured HTTPS origins with CORS/preflight support and Host validation.

Verification: npm test passed 4/4; TypeScript/Vite production build passed; ESLint passed with 0 errors and 9 incumbent warnings. Chrome 158 verified desktop/mobile connection layouts, invalid URL handling, offline error, synthetic connected Home, Debate setup navigation and reconnect. Both viewport widths had no horizontal overflow. API requests before explicit connection: zero. Reduced-motion entrance animations: zero. Real isolated local server /api/health returned 200 with exact-origin CORS. Transparent logo displayed on light and dark surfaces.

Compatible npm lockfile updates resolved the server advisories (audit now 0) and the Windows cross-spawn critical development dependency advisory. The web package retains one inherited low diff advisory for parsePatch/applyPatch, which the app does not call (it imports diffWordsWithSpace). No forced major dependency upgrade was made.

Actual AI generation and native terminal operation remain unverified; all application API data in browser interaction checks was synthetic. No linked Figma source file was provided; existing Astryx code/assets were preserved. Remote publication/deployment evidence will be added after execution.
