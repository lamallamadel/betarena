import type { Prediction } from '../../types/types';
import { holdsWith, promisedGain } from '../match/bet';

const percent = (won: number, total: number) => total === 0 ? null : Math.round((won / total) * 100);

/** Taux sur les pronostics résolus ; null tant qu'aucun ne l'est. Les remboursés ne comptent pas. */
export const predictionStats = (predictions: Prediction[]) => {
    const settled = predictions.filter((p) => p.status === 'WON' || p.status === 'LOST');
    const exact = settled.filter((p) => p.type === 'EXACT_SCORE');
    const won = (list: Prediction[]) => list.filter((p) => p.status === 'WON').length;
    return { total: predictions.length, won: won(settled), exactWon: won(exact), winRate: percent(won(settled), settled.length), exactRate: percent(won(exact), exact.length) };
};

/** Mises en jeu, et le plus que peuvent rapporter les pronostics en attente : un vainqueur et un score exact contraires ne s'additionnent pas. */
export const pendingTotals = (predictions: Prediction[]) => {
    const pending = predictions.filter((p) => p.status === 'PENDING');
    const gain = [...new Set(pending.map((p) => p.matchId))].reduce((sum, matchId) => {
        const list = pending.filter((p) => p.matchId === matchId);
        const gains = list.map(promisedGain);
        const winner = list.find((p) => p.type === '1N2');
        const exact = list.find((p) => p.type === 'EXACT_SCORE');
        const together = gains.reduce((a, b) => a + b, 0);
        if (!winner || !exact) return sum + together;
        const [h, a] = exact.selection.split('-').map(Number);
        return sum + (holdsWith(winner, { h, a }) ? together : together - Math.min(promisedGain(winner), promisedGain(exact)));
    }, 0);
    return { stake: pending.reduce((sum, p) => sum + p.amount, 0), gain };
};
