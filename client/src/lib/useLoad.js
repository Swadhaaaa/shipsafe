import { useCallback, useEffect, useState } from 'react';
import { readError } from './api.js';

// Loads data when the page opens, and again when "key" changes.
export function useLoad(load, key) {
  const [state, setState] = useState({ data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true; // Ignores an answer that arrives after leaving the page.
    setState({ data: null, error: null });
    load()
      .then((data) => isCurrent && setState({ data, error: null }))
      .catch((error) => isCurrent && setState({ data: null, error: readError(error).message }));
    return () => {
      isCurrent = false;
    };
    // "key" stands for everything "load" depends on.
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  return { ...state, reload };
}
