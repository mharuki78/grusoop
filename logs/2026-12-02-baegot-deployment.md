# 배곧회의실 implementation and deployment

- Date: 2026-12-02, Asia/Seoul
- Task ID: baegot-deployment-20261202
- Author: Codex

User requested adapting the supplied Grusoop fork, renaming it 배곧회의실, syncing to GitHub and deploying on Vercel. User chose the hosted frontend with local PC server rather than an AI API rewrite.

Implementation preserves local/desktop same-origin APIs. Hosted mode requires an explicit connection action before mounting the application. JSON, image, document download, session stream, notice stream and terminal stream URLs share the selected loopback backend. The server binds to 127.0.0.1 and accepts exact configured HTTPS origins with CORS/preflight support and Host validation.

Verification: npm test passed 4/4; TypeScript/Vite production build passed; ESLint passed with 0 errors and 9 incumbent warnings. Chrome 158 verified desktop/mobile connection layouts, invalid URL handling, offline error, synthetic connected Home, Debate setup navigation and reconnect. Both viewport widths had no horizontal overflow. API requests before explicit connection: zero. Reduced-motion entrance animations: zero. Real isolated local server /api/health returned 200 with exact-origin CORS. Transparent logo displayed on light and dark surfaces.

Compatible npm lockfile updates resolved the server advisories (audit now 0) and the Windows cross-spawn critical development dependency advisory. The web package retains one inherited low diff advisory for parsePatch/applyPatch, which the app does not call (it imports diffWordsWithSpace). No forced major dependency upgrade was made.

Actual AI generation and native terminal operation remain unverified; all application API data in browser interaction checks was synthetic. No linked Figma source file was provided; existing Astryx code/assets were preserved. Remote publication/deployment evidence will be added after execution.

## Publication evidence

- Independent code review approved publication; reviewer independently confirmed 4/4 tests and clean git diff checks.
- GitHub main source commit: bfa4444e8e718df60e2931c4c7603a2309a5641a.
- Vercel project: baegot-meeting-room (prj_3Agx5wRE6x7cLYnaXtue3dO9jwks), Node 24.
- Deployment dpl_5KnsDv3FpjdTJc2ByjZ8TKCE2ZYi reached READY and assigned https://baegot-meeting-room.vercel.app/ . The API selected production for main when target was omitted.
- The create_git_project response failed schema validation even though project creation completed. Read-only project lookup confirmed the existing project, so it was reused. Explicit framework/build settings completed deployment; duplicate project creation was not attempted.
- Chrome verified the public page without Vercel login, correct title and startup commands, desktop/mobile layouts and no API traffic before Connect. With local-network permission granted, a real HTTPS request to the isolated loopback server returned health 200 with Access-Control-Allow-Origin matching the live site. All application requests after health were intercepted with synthetic fixtures. Home and disconnect worked; no actual AI/account scans or generation occurred.
- Final bookkeeping also normalizes committed text to the Git index's LF form, preserving code behavior and avoiding Windows checkout line-ending differences. Automatic Git-triggered deployment is checked after that commit.
