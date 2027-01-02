import React, { useState } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import { clearMockBlitz, finishMockBlitz, openMockBlitz, startMockBlitz } from '../../features/blitz/mockBlitz';
import { useLiveList } from '../../hooks/useLiveList';
import type { BlitzTournament } from '../../types/types';

const BUTTON = 'min-h-11 rounded-xs px-4 font-bold disabled:opacity-50';

/** Tournoi Blitz de test (dev) : ouvrir, démarrer, terminer, supprimer. */
export const BlitzTestPanel: React.FC<{ admin: { uid: string; name: string } }> = ({ admin }) => {
    const tournaments = useLiveList<BlitzTournament>('blitz_tournaments/mock', () =>
        query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'blitz_tournaments'), where('is_mock', '==', true))) ?? [];
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const current = tournaments.find((tournament) => tournament.status !== 'COMPLETED');
    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await action();
        } catch (err) {
            console.error('[Admin] Mock blitz error:', err);
            setError((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mb-4 flex flex-wrap items-center gap-3 border border-line bg-surface p-4">
            <p className="flex-1 text-sm text-muted">
                Blitz de test (développement) : {current ? `tournoi ${current.status === 'OPEN' ? 'ouvert' : 'en cours'}, ${current.participant_count} inscrit(s).` : 'aucun tournoi ouvert.'}
                {error && <span role="alert" className="block font-semibold text-live">{error}</span>}
            </p>
            {!current && <button type="button" disabled={busy} onClick={() => run(() => openMockBlitz(admin))} className={`${BUTTON} bg-accent text-on-accent`}>Ouvrir un Blitz</button>}
            {current?.status === 'OPEN' && <button type="button" disabled={busy} onClick={() => run(() => startMockBlitz(admin, current))} className={`${BUTTON} bg-accent text-on-accent`}>Démarrer le Blitz</button>}
            {current?.status === 'LIVE' && <button type="button" disabled={busy} onClick={() => run(() => finishMockBlitz(admin, current))} className={`${BUTTON} bg-accent text-on-accent`}>Terminer le Blitz</button>}
            {tournaments.length > 0 && <button type="button" disabled={busy} onClick={() => run(() => clearMockBlitz(admin, tournaments))} className={`${BUTTON} bg-surface-2`}>Supprimer le Blitz de test</button>}
        </div>
    );
};
