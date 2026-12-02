# Public debate references and Gemini settings

- Added public websites to the debate reference field. A reference card opens the source in the system browser or a separate browser tab and provides an editable text preview when the server can read the page. A link-only card remains usable when the body is unavailable.
- The loopback server fetches public HTTP(S) pages directly. It validates redirect and DNS destinations, caps download size and duration, and extracts text without executing scripts.
- The failed Gemini CLI row appeared separately from the available Antigravity row. Moved Gemini CLI settings behind a disclosure and kept working Gemini CLI connections usable.
- Eleven automated tests passed. The web production build passed. Synthetic Chrome tests checked the submitted reference context, link-only fallback, mobile link field, disclosure keyboard operation and legacy Gemini error/ready states. No account or conversation data was used in verification.
- The public fetcher returned a text preview for example.com and a link-only result for a Smart Store product page.
