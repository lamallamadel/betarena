import React, { useState } from 'react';
import { MAIN_COMPETITION } from '../../../features/competition/competitions';
import { useTeamDirectory } from '../../../features/competition/hooks/useTeamDirectory';
import { addPlayers, MAX_PLAYERS, playersFromLineups, setRetired } from '../../../features/fantasy/fantasyAdmin';
import { BOTOLA_CLUBS, parsePlayers } from '../../../features/fantasy/playerImport';
import { POSITIONS } from '../../../features/fantasy/team';
import type { PlayerReference } from '../../../types/types';
import type { Admin } from '../../../utils/adminLog';
import { Field, INPUT, PRIMARY, SECONDARY } from './ui';
import { useAdminAction } from './useAdminAction';

const MAX_SHOWN_ERRORS = 5;
const POSITION_LABELS = { GK: 'Gardien', DEF: 'Défenseur', MID: 'Milieu', FWD: 'Attaquant' };

export const PlayersPanel: React.FC<{ admin: Admin; players: PlayerReference[] }> = ({ admin, players }) => {
    const [text, setText] = useState('');
    const { busy, run, feedback } = useAdminAction();
    const directory = useTeamDirectory();
    const siteClubs = new Set(directory.teams.map((t) => t.name));
    const parsed = parsePlayers(text, siteClubs);
    const knownClubs = new Set([...siteClubs, ...BOTOLA_CLUBS, ...players.map((p) => p.club)]);
    const unknownClubs = [...new Set(parsed.players.map((p) => p.club))].filter((club) => !knownClubs.has(club));
    const clubs = [...new Set(players.map((p) => p.club))].sort((a, b) => a.localeCompare(b));

    const report = (count: number) => (count ? `${count} joueurs ajoutés.` : 'Aucun nouveau joueur : ils sont déjà dans la liste.');
    const add = () => run(async () => {
        const count = await addPlayers(admin, parsed.players, players);
        setText('');
        return report(count);
    });
    const importLineups = () => run(async () => {
        const found = await playersFromLineups(MAIN_COMPETITION.id);
        return found.length ? report(await addPlayers(admin, found, players)) : `Aucune composition de ${MAIN_COMPETITION.name} enregistrée ces trois dernières semaines.`;
    });

    return (
        <>
            {feedback}
            <div className="flex flex-col gap-3 border-b border-line p-4">
                <Field label="Ajouter des joueurs, un par ligne : Nom ; Club ; Poste">
                    {(id) => <textarea id={id} rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Nom du joueur ; Raja Casablanca ; Attaquant'} className={`${INPUT} py-2`} />}
                </Field>
                <p className="text-sm text-muted">Les postes détaillés (avant-centre, latéral droit…) et les noms courants des clubs de Botola sont reconnus. Écris les autres clubs comme sur le site : c’est ce qui relie le joueur à ses matchs.</p>
                {parsed.errors.length > 0 && (
                    <div role="alert" className="font-semibold text-live">
                        <p>À corriger avant d’ajouter :</p>
                        <ul className="list-disc ps-5">
                            {parsed.errors.slice(0, MAX_SHOWN_ERRORS).map(({ line, reason }) => <li key={line}>ligne {line} : {reason}</li>)}
                            {parsed.errors.length > MAX_SHOWN_ERRORS && <li>et {parsed.errors.length - MAX_SHOWN_ERRORS} autres lignes</li>}
                        </ul>
                    </div>
                )}
                {parsed.renamedClubs.length > 0 && <p className="text-sm text-muted">Clubs réécrits comme sur le site : {parsed.renamedClubs.map(({ from, to }) => `${from} → ${to}`).join(', ')}.</p>}
                {unknownClubs.length > 0 && !directory.loading && <p className="font-semibold text-gold">Club inconnu du site : {unknownClubs.join(', ')}. Vérifie l’orthographe.</p>}
                <div className="flex flex-wrap gap-3">
                    <button type="button" disabled={busy || parsed.players.length === 0 || parsed.errors.length > 0} onClick={add} className={PRIMARY}>{parsed.players.length ? `Ajouter ${parsed.players.length} joueurs` : 'Ajouter'}</button>
                    <button type="button" disabled={busy} onClick={importLineups} className={SECONDARY}>Importer les titulaires de {MAIN_COMPETITION.name}</button>
                </div>
            </div>
            <p className="border-b border-line p-4 text-muted">
                {players.length} joueurs sur {MAX_PLAYERS} au maximum{players.length > 0 && ` : ${POSITIONS.map((position) => `${players.filter((p) => p.position === position && !p.retired).length} ${POSITION_LABELS[position].toLowerCase()}s`).join(', ')} dans les packs`}.
            </p>
            {clubs.map((club) => (
                <details key={club} className="border-b border-line">
                    <summary className="min-h-12 cursor-pointer px-4 py-3 font-semibold">{club} ({players.filter((p) => p.club === club).length})</summary>
                    <ul className="divide-y divide-line border-t border-line">
                        {players.filter((p) => p.club === club).sort((a, b) => POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position) || a.name.localeCompare(b.name)).map((player) => (
                            <li key={player.id} className="flex items-center gap-3 px-4 py-1.5">
                                <span className={`min-w-0 flex-1 truncate ${player.retired ? 'text-muted line-through' : ''}`}>{player.name}</span>
                                <span className="text-sm text-muted">{POSITION_LABELS[player.position]}</span>
                                <button type="button" disabled={busy} onClick={() => run(() => setRetired(admin, player, !player.retired))} aria-label={`${player.retired ? 'Remettre' : 'Retirer'} ${player.name}`} className={SECONDARY}>{player.retired ? 'Remettre' : 'Retirer des packs'}</button>
                            </li>
                        ))}
                    </ul>
                </details>
            ))}
        </>
    );
};
