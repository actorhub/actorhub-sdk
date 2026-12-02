import type { AdminScreen, ClientScreen } from './types';

/** The screens a client session (one of your users) may open. */
export const CLIENT_SCREENS: readonly ClientScreen[] = [
  'marketplace',
  'talent',
  'checkout',
  'negotiations',
  'licenses',
  'create',
  'talent_signup',
  'agency_signup',
  'talent_home',
  'notifications',
];

/** The screens an admin session (your staff) may open. */
export const ADMIN_SCREENS: readonly AdminScreen[] = [
  'overview',
  'wallet',
  'licenses',
  'negotiations',
  'talents',
  'creations',
  'revenue',
  'keys',
  'webhooks',
  'team',
  'branding',
  'marketplace',
  'talent',
];
