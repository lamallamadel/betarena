// Composants issus de la critique design du 24/12/2026. L'app a repris leurs principes, parfois sous une autre forme (voir docs/).
// Quand l'un d'eux est adopté tel quel, le déplacer dans src/ et changer son chemin dans entry.tsx et config.json.
import React from 'react';
import { ChevronRight, Minus, Plus } from 'lucide-react';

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

export interface UnderlineTabsProps {
    label: string;
    tabs: { value: string; label: string }[];
    selected: string;
    onSelect: (value: string) => void;
}
/** Navigation et filtres : trait neutre. L'accent reste libre pour l'action et le choix du joueur. */
export const UnderlineTabs: React.FC<UnderlineTabsProps> = ({ label, tabs, selected, onSelect }) => (
    <div role="group" aria-label={label} className="flex overflow-x-auto border-b border-line no-scrollbar">
        {tabs.map((tab) => (
            <button
                key={tab.value}
                type="button"
                aria-pressed={tab.value === selected}
                onClick={() => onSelect(tab.value)}
                className={`min-h-12 grow px-3 font-display text-lg font-bold whitespace-nowrap ${tab.value === selected ? 'text-ink shadow-[inset_0_-3px_0_var(--ink)]' : 'text-muted hover:text-ink'}`}
            >
                <bdi>{tab.label}</bdi>
            </button>
        ))}
    </div>
);

export type TeamPick = '1' | 'N' | '2';
export interface TeamChoiceProps {
    home: string;
    away: string;
    selected?: TeamPick | null;
    onSelect: (pick: TeamPick) => void;
    drawLabel?: string;
}
/** « Qui va gagner ? » avec le nom des équipes, sans code 1 N 2 ni cote. */
export const TeamChoice: React.FC<TeamChoiceProps> = ({ home, away, selected = null, onSelect, drawLabel = 'Nul' }) => (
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

export interface StickyActionProps { children: React.ReactNode }
/** Barre d'action toujours visible, au-dessus de la barre de navigation mobile. */
export const StickyAction: React.FC<StickyActionProps> = ({ children }) => (
    <div className="sticky bottom-[var(--bar-bottom)] z-30 border-t border-line bg-app px-4 py-3">{children}</div>
);

export interface LeagueStripProps {
    name: string;
    rank: number;
    /** Écart avec le joueur juste devant, jamais avec le premier. */
    gap: string;
    href?: string;
}
/** Ma place dans ma ligue, en haut de l'accueil. */
export const LeagueStrip: React.FC<LeagueStripProps> = ({ name, rank, gap, href = '#' }) => (
    <a href={href} className="flex min-h-18 items-center gap-3 bg-surface-2 px-4 py-3 text-ink hover:bg-line">
        <span className="font-display text-4xl leading-none font-extrabold tabular-nums">{rank}<span className="text-xl">{rank === 1 ? 'er' : 'e'}</span></span>
        <span className="min-w-0 flex-1"><bdi className="block truncate font-bold">{name}</bdi><span className="block text-muted">{gap}</span></span>
        <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />
    </a>
);

export interface PlayerInitialsProps { name: string }
/** Remplace la silhouette identique quand le joueur n'a pas d'avatar. */
export const PlayerInitials: React.FC<PlayerInitialsProps> = ({ name }) => (
    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-bold text-ink">{[...name.trim()].slice(0, 2).join('').toUpperCase()}</span>
);
