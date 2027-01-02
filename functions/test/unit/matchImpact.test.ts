import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { League } from '../../../src/features/leagues/types';
import { leagueImpact, teamImpact } from '../../../src/next/match/impact';
import type { Squad } from '../../../src/next/team/estimate';
import type { Prediction } from '../../../src/types/types';

const match = { home: 'Raja CA', away: 'Wydad AC', score: { h: 1, a: 0 } };
const starter = (id: string, name: string, slot = 1) => ({ slot, player: { id, name, club: 'Raja CA', position: 'MID' as const } });
const squad: Squad = { captain_id: 'b', players: [starter('b', 'Benali'), starter('z', 'Zrida', 2), starter('r', 'Rahimi', 12)] };
const goal = (id: string, player_main: string) => ({ id, type: 'GOAL', team: 'home', player_main });

test('mon équipe : capitaine doublé, autre buteur, points déjà acquis, ou rien', () => {
    assert.deepEqual(teamImpact(squad, match, [goal('1', 'Benali')]), { kind: 'captain', name: 'Benali', points: 10 });
    assert.deepEqual(teamImpact(squad, match, [goal('2', 'Zrida'), goal('1', 'Benali')]), { kind: 'scorer', name: 'Zrida', points: 5 });
    // Le dernier but n'est pas à moi, mais un de mes joueurs avait marqué avant
    assert.deepEqual(teamImpact(squad, match, [{ ...goal('2', 'Autre'), team: 'away' }, goal('1', 'Zrida')]), { kind: 'points', names: ['Zrida'], points: 5 });
    // Un remplaçant ou un but annulé ne change rien
    assert.deepEqual(teamImpact(squad, match, [goal('1', 'Rahimi')]), { kind: 'none' });
    assert.deepEqual(teamImpact(squad, match, [{ ...goal('1', 'Benali'), is_cancelled: true }]), { kind: 'none' });
});

const member = (pseudo: string, points: number, joinedAt = 0) => ({ pseudo, avatar: null, joinedAt, points, exact: 0, winners: points });
const league = (id: string, me: number, others: number[], joinedAt = 0): League => ({
    id, name: id, code: 'AAAAAA', ownerId: 'moi', memberIds: ['moi', ...others.map((_, i) => `a${i}`)],
    members: { moi: member('Moi', me, joinedAt), ...Object.fromEntries(others.map((points, i) => [`a${i}`, member(`Ami${i}`, points)])) },
});
const bet = (fields: Partial<Prediction>) => ({ type: '1N2', selection: '1', status: 'PENDING', ...fields }) as Prediction;
const ranks = (...args: Parameters<typeof leagueImpact>) => { const result = leagueImpact(...args); return result && [result.league.id, result.rank, result.next]; };

test('mes amis : la place que donnerait mon pronostic, dans la ligue où elle change le plus', () => {
    const leagues = [league('grande', 10, [20, 15, 12, 5]), league('serrée', 10, [10.5, 20])];
    assert.deepEqual(ranks(leagues, 'moi', [bet({})], match, 1000), ['serrée', 3, 2]);
    assert.deepEqual(ranks(leagues, 'moi', [bet({ type: 'EXACT_SCORE', selection: '1-0' })], match, 1000), ['grande', 4, 3]);
});

test('mes amis : rien ne bouge sans pronostic juste, et une ligue rejointe après le coup d’envoi ne compte pas', () => {
    assert.deepEqual(ranks([league('l', 10, [10.5])], 'moi', [bet({ selection: '2' })], match, 1000), ['l', 2, 2]);
    assert.equal(leagueImpact([league('l', 10, [10.5], 2000)], 'moi', [bet({})], match, 1000), null);
    assert.equal(leagueImpact([league('seul', 10, [])], 'moi', [bet({})], match, 1000), null);
});
