import { useEffect, useState } from 'react';

/** Free hosting puts idle servers to sleep, so the first request can take up to a minute. Say so. */
export function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, []);
  return (
    <p className="loading" role="status">
      Loading…{slow && ' The free server may be waking up. This can take up to a minute.'}
    </p>
  );
}
