import { createSampleProfile } from '../../data/sampleProfile';
import { DEMO_KEYS } from '../../lib/localKeys';
import { setDemo } from '../../lib/mode';

const clear = () => {
  try {
    Object.values(DEMO_KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
};

/** Starts a throwaway session with sample data. Nothing is sent to the server. */
export function startDemo(): void {
  clear();
  try {
    localStorage.setItem(DEMO_KEYS.profile, JSON.stringify(createSampleProfile()));
  } catch {
    /* ignore */
  }
  setDemo(true);
}

export function exitDemo(): void {
  clear();
  setDemo(false);
}
