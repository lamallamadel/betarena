import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import { clearMockFantasy, finishMockGameweek, lockMockGameweek, openMockGameweek } from '../../features/fantasy/mockFantasy';
import type { Gameweek } from '../../features/fantasy/types';

const BUTTON = 'min-h-11 rounded-xs px-4 font-bold disabled:opacity-50';

/** Journée Fantazia de test (dev) : ouvrir, verrouiller, terminer, supprimer. */
export const FantasyTestPanel: React.FC<{ admin: { uid: string; name: string } }> = ({ admin }) => {
    const [gameweeks, setGameweeks] = useState<Gameweek[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => onSnapshot(
        query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'gameweeks'), where('is_mock', '==', true)),
        (snapshot) => setGameweeks(snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as Gameweek)),
        (err) => setError(err.message)
    ), []);

    const current = gameweeks.find((g) => g.status !== 'FINISHED');
    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await action();
        } catch (err) {
            console.error('[Admin] Mock fantasy error:', err);
            setError((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mb-4 flex flex-wrap items-center gap-3 border border-line bg-surface p-4">
            <p className="flex-1 text-sm text-muted">
                Fantazia de test (développement) : {current ? `journée ${current.number} ${current.status === 'OPEN' ? 'ouverte' : 'en cours'}.` : 'aucune journée ouverte. Les cartes de test vont sur ton compte.'}
                {error && <span role="alert" className="block font-semibold text-live">{error}</span>}
            </p>
            {!current && <button type="button" disabled={busy} onClick={() => run(() => openMockGameweek(admin, gameweeks))} className={`${BUTTON} bg-accent text-on-accent`}>Ouvrir une journée Fantazia</button>}
            {current?.status === 'OPEN' && <button type="button" disabled={busy} onClick={() => run(() => lockMockGameweek(admin, current))} className={`${BUTTON} bg-accent text-on-accent`}>Verrouiller la journée</button>}
            {current?.status === 'LIVE' && <button type="button" disabled={busy} onClick={() => run(() => finishMockGameweek(admin, current))} className={`${BUTTON} bg-accent text-on-accent`}>Terminer la journée</button>}
            {gameweeks.length > 0 && <button type="button" disabled={busy} onClick={() => run(() => clearMockFantasy(admin, gameweeks))} className={`${BUTTON} bg-surface-2`}>Supprimer le Fantazia de test</button>}
        </div>
    );
};
