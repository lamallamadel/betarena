import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pendingTotals, predictionStats } from '../../../src/features/profile/stats';
import type { Prediction } from '../../../src/types/types';

const bet = (fields: Partial<Prediction>) => ({ matchId: 'm1', type: '1N2', selection: '1', amount: 100, odd: 2.1, status: 'PENDING', ...fields }) as Prediction;

test('mises en cours : seulement les pronostics en attente, gain compté comme le serveur', () => {
    assert.deepEqual(pendingTotals([bet({}), bet({ matchId: 'm2', amount: 50, odd: 3 }), bet({ matchId: 'm3', status: 'LOST' })]), { stake: 150, gain: 360 });
    assert.deepEqual(pendingTotals([]), { stake: 0, gain: 0 });
});

test('vainqueur et score exact du même match : additionnés s’ils vont ensemble, sinon le meilleur des deux', () => {
    const exact = { type: 'EXACT_SCORE', amount: 50, odd: 0 } as const;
    assert.equal(pendingTotals([bet({}), bet({ ...exact, selection: '2-1' })]).gain, 210 + 175);
    assert.equal(pendingTotals([bet({}), bet({ ...exact, selection: '0-2' })]).gain, 210);
});

test('les remboursés ne comptent ni en réussite ni en score exact', () => {
    const stats = predictionStats([bet({ status: 'WON' }), bet({ status: 'LOST' }), bet({ status: 'VOID' }), bet({ type: 'EXACT_SCORE', selection: '2-1', status: 'WON' })]);
    assert.deepEqual(stats, { total: 4, won: 2, exactWon: 1, winRate: 67, exactRate: 100 });
});
