import { useEffect, useRef, useState } from 'react';

/** Local value that commits upstream after the user pauses */
export function useDebouncedCommit<T>(value: T, commit: (v: T) => void, delay = 150) {
  const [local, setLocal] = useState(value);
  const [prev, setPrev] = useState(value);
  const commitRef = useRef(commit);
  useEffect(() => {
    commitRef.current = commit;
  });
  if (value !== prev) {
    // Upstream changed (preset/reset): adopt it
    setPrev(value);
    setLocal(value);
  }
  useEffect(() => {
    if (local === value) return;
    const t = setTimeout(() => commitRef.current(local), delay);
    return () => clearTimeout(t);
  }, [local, value, delay]);
  // Commit right away (e.g. on blur) so a click straight after typing sees the new value
  const flush = () => {
    if (local !== value) commitRef.current(local);
  };
  return [local, setLocal, flush] as const;
}
