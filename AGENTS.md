<!-- HIA:START -->
## Project work records

Read HIA-RULES.md and STATE.md at the start of substantive work. Keep current status in STATE.md; record meaningful decisions and verification in logs/. Preserve other contributors' changes. Current user instructions take precedence. Never record credentials or user conversation data.
<!-- HIA:END -->

## Architecture

This fork is named 배곧회의실. Preserve the original desktop/local API behavior. Vercel serves only app/web; hosted clients connect directly to a loopback server after an explicit connection action. Never allow wildcard Vercel origins or expose the local server on all interfaces.

Use npm and the committed per-package lockfiles. Run npm test and npm run build before publishing. Tests must use synthetic fixtures and GRUSOOP_DATA_DIR isolation; do not scan the user's AI accounts or read ~/.ai-council during verification.
