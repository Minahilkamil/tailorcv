const KEY = 'tailorcv:demo';

/** Demo mode lasts for this browser tab only (sessionStorage), so closing the tab ends it. */
export const isDemo = (): boolean => {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

export const setDemo = (on: boolean): void => {
  try {
    if (on) sessionStorage.setItem(KEY, '1');
    else sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};
