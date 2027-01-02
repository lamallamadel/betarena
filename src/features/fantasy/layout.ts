/** À partir de cette largeur, le marché s'affiche à côté du terrain. */
export const WIDE = '(width >= 80rem)';
/** Hauteur de BudgetStrip, sous laquelle le marché défile seul. */
export const STRIP_HEIGHT = '4.25rem';

const BUTTON = 'min-h-12 w-full rounded-xs px-3 font-display text-lg font-bold';
/** Bouton principal d'un écran Fantazia. */
export const ACTION = `${BUTTON} bg-accent text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100`;
export const QUIET_ACTION = `${BUTTON} bg-surface-2 text-ink hover:bg-line`;
