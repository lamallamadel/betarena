import type { Prediction } from '../../types/types';

const percent = (won: number, total: number) => total === 0 ? null : Math.round((won / total) * 100);

/** Taux sur les pronostics résolus ; null tant qu'aucun ne l'est. Les remboursés ne comptent pas. */
export const predictionStats = (predictions: Prediction[]) => {
    const settled = predictions.filter((p) => p.status === 'WON' || p.status === 'LOST');
    const exact = settled.filter((p) => p.type === 'EXACT_SCORE');
    const won = (list: Prediction[]) => list.filter((p) => p.status === 'WON').length;
    return { total: predictions.length, winRate: percent(won(settled), settled.length), exactRate: percent(won(exact), exact.length) };
};
