# Antigravity CLI discovery fix

- Date: 2026-12-02, Asia/Seoul
- Task ID: antigravity-path-20261202
- Author: Codex

User reports installing Antigravity desktop and its CLI, but only the legacy Gemini entry appears. Read-only installation checks found the actual official agy.exe installation under %LOCALAPPDATA%/agy/bin. The current inherited process PATH omits that directory while the Windows user PATH includes it.

The app's executable lookup used only the inherited PATH. Fixed app/server/src/env.mjs so all Windows CLI child processes include the official installation directory without changing global PATH or reinstalling software. PATH order remains stable; differently cased Path/PATH keys collapse to one key; non-Windows behavior and parent-session filtering are preserved.

Verification: a synthetic installed CLI could not be found by where.exe before the change and was found afterward. All 7 tests passed. Independent review reran the tests and approved publication. A separate real executable lookup using the fixed environment resolved the installed agy.exe without executing it.

No account/login files or conversation history were read, and no AI requests were sent. User approval for Antigravity login/error inspection and one generic subscription test is pending. The already running local server still needs a restart to load the source fix; no running user process was stopped.

The cropped Gemini 411 error is separate and remains undiagnosed. Legacy Gemini CLI does not become Antigravity after installing the latter; they are distinct app entries.
