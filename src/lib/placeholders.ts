export const hasPlaceholder = (v: string): boolean => v.includes('[edit:');
/** CSS class for fields that still contain "[edit: ...]" starter text. */
export const needs = (v: string): string => (hasPlaceholder(v) ? 'needs' : '');
