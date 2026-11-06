/** A synchronous, reversible disclosure snapshot. No print-success inference. */
export function createBriefPrintSession() {
  let snapshot: Map<{ open: boolean }, boolean> | null = null;
  return {
    prepare(sections: Iterable<{ open: boolean }>) {
      snapshot ??= new Map();
      for (const section of sections) {
        // Repeated clicks/beforeprint events must retain the original state.
        // Also capture any sections added while this print session is active.
        if (!snapshot.has(section)) snapshot.set(section, section.open);
        section.open = true;
      }
    },
    restore() {
      if (!snapshot) return;
      for (const [section, wasOpen] of snapshot) section.open = wasOpen;
      snapshot = null;
    },
  };
}
