/** Where the app saved data in the browser before accounts existed (used for the one-time upload). */
export const LOCAL_KEYS = {
  profile: 'tailorcv:profile:v1',
  applications: 'tailorcv:applications:v1',
  answers: 'tailorcv:answers:v1',
} as const;

/** Demo mode keeps its data under separate keys, so it can never mix with a real account's data. */
export const DEMO_KEYS = {
  profile: 'tailorcv:demo:profile',
  applications: 'tailorcv:demo:applications',
  answers: 'tailorcv:demo:answers',
  cvs: 'tailorcv:demo:cvs',
} as const;
