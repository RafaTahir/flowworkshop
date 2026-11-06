# Flow Workshop milestone 11

6 November 2026. Public Workshop refinement; original production and data unchanged.

## Recovery that respects local work

The inherited full-app error boundary told users to clear browser cache, inspect the console and configure Supabase. That was inappropriate for a browser-local decision product and could encourage loss of useful work.

The replacement uses Flow’s visual language, explains the failure without exposing internal production error messages, and offers retry and globe navigation without a full reload. Full reload requires an explicit in-page warning and can be cancelled. No automatic refresh, browser-data deletion or server request is added.

An explicit private recovery download captures only the three global workspace keys (decision, city shortlist and city checklists) plus retained in-memory session drafts. The saved and session copies remain separate, including conflicting or unreadable values. Each failed read is reported. Oversized recovery data fails explicitly instead of being silently truncated. It does not read authentication, cookies, SEA project storage or any server records.

This emergency JSON is a rescue format, not the normal backup format. The screen and file say the ordinary restore importer cannot restore it. It preserves evidence for deliberate recovery rather than silently choosing one conflicting copy. Normal backup/restore remains unchanged.

## Verification

Nine new deterministic tests cover key allowlisting, failed storage, conflicting copies, independent snapshots, failed-write preservation, oversized export, production diagnostics, explicit/cancellable reload, and honest download status. Total: 162 tests; TypeScript/build before publication. The crash boundary is exercised through a synthetic component fixture, not an induced error on the public app. Normal public app navigation is checked after publishing. Real-device GPU/touch, native PDF and commercial readiness remain outside this milestone.
