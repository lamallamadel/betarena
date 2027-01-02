import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TFunction } from 'i18next';
import { chaseText } from '../../../src/features/leagues/gap';
import { rankMembers } from '../../../src/features/leagues/ranking';
import type { League } from '../../../src/features/leagues/types';

const t = ((key: string) => key) as unknown as TFunction;
/** [points, scores exacts] de chaque joueur ; « moi » est le premier. */
const chase = (...scores: [number, number][]) => {
    const ids = scores.map((_, index) => (index === 0 ? 'moi' : `ami${index}`));
    const members = Object.fromEntries(scores.map(([points, exact], index) => [ids[index], { pseudo: ids[index], avatar: null, joinedAt: 0, points, exact, winners: 0 }]));
    return chaseText(t, rankMembers({ id: 'l', name: 'l', code: 'AAAAAA', ownerId: 'moi', memberIds: ids, members } as League), 'moi');
};

test('un score exact suffit : en tête, ou devant le joueur juste au-dessus', () => {
    assert.equal(chase([29, 5], [31, 6]), 'league.exactLeads');
    assert.equal(chase([20, 1], [22, 4], [40, 9]), 'league.exactPasses');
});

test('à trois points, les scores exacts départagent', () => {
    assert.equal(chase([28, 6], [31, 6]), 'league.exactLeads');
    assert.equal(chase([28, 5], [31, 6]), null);
});

test('rien à promettre : trop loin, déjà premier ou seul', () => {
    assert.equal(chase([20, 1], [31, 6]), null);
    assert.equal(chase([31, 6], [29, 5]), null);
    assert.equal(chase([0, 0]), null);
});
