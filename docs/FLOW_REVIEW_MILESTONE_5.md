# Flow Workshop milestone 5

Prepared 6 November 2026. Targeted corrections from deployed v4 browser QA, not a new product-readiness claim.

- Keyboard focusing the enlarged globe scene caused the overflow-hidden explorer to scroll 175px horizontally, clipping the business dossier despite no document-wide overflow. The explorer now clips without becoming a scroll container.
- Mobile sticky guide tabs consequently attach to the page scroll rather than a hidden ancestor. Mobile research still reads as a normal continuous document.
- Changing city-guide sections resets the desktop panel to its beginning. Scroll anchoring is disabled there, preventing lazily loaded sector research from appearing above the current reading position.
- Both overview and source-list shortcuts focus the selected Launch path tab rather than losing focus when their originating panel is removed.

Previous v4 live checks verified Kuala Lumpur's five workstreams, scoped source text, 390/320 non-overflowing layouts, and print preparation/restoration from 0 to 14 expanded sections and back to 0 with keyboard focus returned. They did not verify PDF output, hardware WebGL or real touch. Those limits remain.

Original Flow production, audience and database are untouched. The public Workshop remains isolated, browser-local, and under continuing development. Existing 115 automated tests and TypeScript are rerun with this correction, followed by the production build and deployed keyboard/layout verification.
