// Composants proposés, absents de l'app : MatchPick et ScorePicker sont pour la version entreprise (points, sans mise).
// Quand l'un d'eux est adopté, le déplacer dans src/ et changer son chemin dans entry.tsx et config.json.
import React from 'react';
import { Minus, Plus } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    /** primary : l'action de l'écran, une seule fois. secondary : tout le reste. */
    variant?: 'primary' | 'secondary';
    fullWidth?: boolean;
}
export const Button: React.FC<ButtonProps> = ({ variant = 'primary', fullWidth = false, className = '', type = 'button', ...props }) => (
    <button
        type={type}
        className={`min-h-12 rounded-xs px-5 font-display text-lg font-bold disabled:bg-surface-2 disabled:text-muted disabled:brightness-100 ${variant === 'primary' ? 'bg-accent text-on-accent hover:brightness-110' : 'bg-surface-2 text-ink hover:bg-line'} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
    />
);

export type TeamPick = '1' | 'N' | '2';
interface TeamChoiceProps {
    home: string;
    away: string;
    selected?: TeamPick | null;
    onSelect: (pick: TeamPick) => void;
    drawLabel?: string;
}
/** Cases de MatchPick : nom des équipes, sans code 1 N 2 ni cote. */
const TeamChoice: React.FC<TeamChoiceProps> = ({ home, away, selected = null, onSelect, drawLabel = 'Nul' }) => (
    <div role="group" aria-label={`${home} – ${away}`} className="grid grid-cols-[1fr_4.5rem_1fr] gap-0.5">
        {([['1', home], ['N', drawLabel], ['2', away]] as const).map(([pick, label]) => (
            <button
                key={pick}
                type="button"
                aria-pressed={selected === pick}
                onClick={() => onSelect(pick)}
                className={`min-h-13 min-w-0 px-2 font-bold ${selected === pick ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink hover:bg-line'}`}
            >
                <bdi className="block truncate">{label}</bdi>
            </button>
        ))}
    </div>
);

export interface MatchPickProps extends TeamChoiceProps {
    time: string;
    competition: string;
    /** Affiche « Enregistré » à droite de l'heure. */
    saved?: boolean;
}
/** Un match à pronostiquer dans la liste de l'accueil : un seul geste. */
export const MatchPick: React.FC<MatchPickProps> = ({ time, competition, saved = false, ...choice }) => (
    <div className="flex flex-col gap-2.5 border-b border-line px-4 py-3 text-ink">
        <p className="flex justify-between gap-3 text-sm text-muted">
            <span><strong className="text-ink">{time}</strong> · <bdi>{competition}</bdi></span>
            {saved && <span>Enregistré</span>}
        </p>
        <TeamChoice {...choice} />
    </div>
);

export interface ScorePickerProps {
    home: string;
    away: string;
    score: { h: number; a: number };
    onChange: (score: { h: number; a: number }) => void;
    max?: number;
}
/** Score exact sur le même écran que le vainqueur. */
export const ScorePicker: React.FC<ScorePickerProps> = ({ home, away, score, onChange, max = 9 }) => {
    const side = (key: 'h' | 'a', team: string) => {
        const button = 'grid size-12 place-items-center bg-surface-2 hover:bg-line disabled:opacity-40';
        return (
            <div className="flex min-w-0 flex-col items-center gap-2">
                <bdi className="max-w-full truncate font-semibold">{team}</bdi>
                <div className="flex items-center">
                    <button type="button" className={button} disabled={score[key] === 0} onClick={() => onChange({ ...score, [key]: score[key] - 1 })} aria-label={`Un but de moins pour ${team}`}><Minus size={18} /></button>
                    <output className="w-11 text-center font-display text-5xl leading-none font-extrabold tabular-nums">{score[key]}</output>
                    <button type="button" className={button} disabled={score[key] >= max} onClick={() => onChange({ ...score, [key]: score[key] + 1 })} aria-label={`Un but de plus pour ${team}`}><Plus size={18} /></button>
                </div>
            </div>
        );
    };
    return <div className="grid grid-cols-2 gap-2 text-ink">{side('h', home)}{side('a', away)}</div>;
};
