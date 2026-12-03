// No imports on purpose: AccountMenu (in the root layout, on every page) uses this,
// and anything imported here would ship to every page.

/** Fired just before leaving for Google sign-in, so an open quiz can save its round (lib/resume.ts). */
export const BEFORE_SIGN_IN_EVENT = "sanavisa:before-sign-in";
