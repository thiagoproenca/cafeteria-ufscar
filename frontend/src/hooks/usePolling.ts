import { useCallback, useEffect, useRef, useState } from 'react';
import { errMsg } from '../lib/format';

/** Carrega dados e, se `ms` > 0, atualiza periodicamente. */
export function usePolling<T>(fn: () => Promise<T>, ms = 0, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    try { setData(await fnRef.current()); setError(''); }
    catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  }, deps);

  useEffect(() => {
    setLoading(true);
    void reload();
    if (!ms) return;
    const id = setInterval(() => void reload(), ms);
    return () => clearInterval(id);
  }, [reload, ms]);

  return { data, error, loading, reload };
}
