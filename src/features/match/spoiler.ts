export const NO_SPOILER_KEY = 'betarena_no_spoiler';

/** Scores masqués par le joueur (œil sur l'accueil). */
export const areScoresHidden = () => localStorage.getItem(NO_SPOILER_KEY) === 'true';
