export const toggleBase =
  "min-h-12 flex-1 rounded-xl border-2 px-4 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:focus-visible:outline-accent-300";
export const toggleOn =
  "border-accent-800 bg-accent-800 text-white dark:border-accent-300 dark:bg-accent-300 dark:text-slate-900";
export const toggleOff =
  "border-slate-300 bg-white text-slate-900 hover:border-accent-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-accent-300";
export const primaryBtn =
  "min-h-12 rounded-xl bg-accent-800 px-6 py-3 font-semibold text-white transition-colors hover:bg-accent-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:bg-accent-300 dark:text-slate-900 dark:hover:bg-accent-200 dark:focus-visible:outline-accent-300";
export const secondaryBtn =
  "min-h-12 rounded-xl border-2 border-slate-300 bg-white px-6 py-3 font-semibold text-slate-900 transition-colors hover:border-accent-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-accent-300 dark:focus-visible:outline-accent-300";

/** Front-page direction choice: looks like a level button, as a link. */
export const choiceLink = `${toggleBase} ${toggleOff} flex items-center justify-center text-lg`;

/** Small header button: the account menu and colour-scheme toggles. */
export const headerBtn =
  "min-h-10 rounded-lg border-2 border-slate-300 bg-white px-3 py-1 text-sm font-medium text-slate-900 transition-colors hover:border-accent-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-accent-300 dark:focus-visible:outline-accent-300";
/** Header dropdown panel, shared so both header menus look the same. */
export const menuPanel =
  "absolute right-0 z-10 mt-2 rounded-lg border-2 border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-800";
/** Hover and focus look of an item in a header dropdown. */
export const menuItemState =
  "rounded-md hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-accent-800 dark:hover:bg-slate-700 dark:focus-visible:outline-accent-300";
/** A full-width text row in a header dropdown. */
export const menuItem = `${menuItemState} block w-full px-3 py-2 text-left text-sm font-medium text-slate-900 dark:text-slate-100`;

/** Inline text link, e.g. "Back". */
export const textLink =
  "rounded text-accent-800 underline underline-offset-2 hover:text-accent-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-800 dark:text-accent-300 dark:hover:text-accent-200 dark:focus-visible:outline-accent-300";
