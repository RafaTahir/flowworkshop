import { useEffect, useState } from 'react';
import { fieldPrefix, readTests, writeTest, type FieldTest } from './fieldData.ts';

const updated = 'flow:field-changed';
const warning = 'This browser can’t save changes. Keep this tab open and export your results.';
let temporary: FieldTest[] | undefined;

function read() {
  if (temporary) return { tests: temporary, message: warning };
  try {
    const { tests, malformed } = readTests(window.localStorage);
    return { tests, message: malformed ? 'Some older records could not be read. They remain untouched.' : '' };
  } catch {
    temporary = [];
    return { tests: temporary, message: warning };
  }
}

export function useFieldTests() {
  const [state, setState] = useState(read);
  const [conflict, setConflict] = useState('');
  useEffect(() => {
    const reload = () => setState(read());
    function sync(event: StorageEvent) {
      if (!event.key || event.key.startsWith(fieldPrefix)) reload();
    }
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', reload);
    window.addEventListener(updated, reload);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', reload);
      window.removeEventListener(updated, reload);
    };
  }, []);

  function change(before: FieldTest | null, after: FieldTest | null) {
    setConflict('');
    const tests = state.tests.filter(row => row.id !== before?.id);
    if (after) tests.unshift(after);
    try {
      if (!temporary && !writeTest(window.localStorage, before, after)) {
        setState(read());
        setConflict('This session changed in another tab. The latest count is shown. Please repeat that tap.');
        return false;
      }
      if (temporary) temporary = tests;
    } catch {
      temporary = tests;
    }
    setState({ tests, message: temporary ? warning : state.message });
    // Saved work may be mounted by the router. Avoid scanning storage on rapid counter taps.
    if (!before || !after || after.status === 'saved') window.dispatchEvent(new Event(updated));
    return true;
  }

  return { tests: state.tests, message: conflict || state.message, change };
}
