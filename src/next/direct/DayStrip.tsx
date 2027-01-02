import React from 'react';
import { useTranslation } from 'react-i18next';
import { addDays } from '../../features/match/dayFeed';
import { intlLocale } from '../../i18n';
import { dayKey } from '../../utils/dates';

/** Deux jours avant, deux jours après : cinq cases tiennent sur un téléphone sans défiler. */
const OFFSETS = [-2, -1, 0, 1, 2];
const NEAR = { [-1]: 'home.yesterday', 0: 'direct.todayShort', 1: 'home.tomorrow' } as const;

interface DayStripProps {
    today: Date;
    selected: Date;
    /** null : revenir à aujourd'hui. */
    onSelect: (key: string | null) => void;
}

/** Bandeau des jours. Une date choisie ailleurs (calendrier) se place au centre. */
export const DayStrip: React.FC<DayStripProps> = ({ today, selected, onSelect }) => {
    const { t, i18n } = useTranslation();
    const locale = intlLocale(i18n.language);
    const selectedKey = dayKey(selected);
    const around = OFFSETS.map((offset) => addDays(today, offset));
    const days = around.some((date) => dayKey(date) === selectedKey) ? around : OFFSETS.map((offset) => addDays(selected, offset));
    return (
        <div role="group" aria-label={t('home.days')} className="grid grid-cols-5 gap-1.5">
            {days.map((date) => {
                const key = dayKey(date);
                const isSelected = key === selectedKey;
                const offset = OFFSETS.find((o) => dayKey(addDays(today, o)) === key);
                const near = NEAR[offset as keyof typeof NEAR];
                return (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(date)}
                        onClick={() => onSelect(offset === 0 ? null : key)}
                        data-tone="card"
                        className={`flex min-h-14 min-w-0 flex-col items-center justify-center rounded-lg border leading-none ${isSelected ? 'border-transparent bg-strong text-on-strong day-current' : 'border-line bg-surface text-ink hover:bg-surface-2'}`}
                    >
                        <span className={`max-w-full truncate px-0.5 text-xs font-semibold ${isSelected ? '' : 'text-muted'}`}>
                            {near ? t(near) : new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date)}
                        </span>
                        <span className="pt-1 font-display text-xl font-extrabold tabular-nums">{new Intl.DateTimeFormat(locale, { day: '2-digit' }).format(date)}</span>
                    </button>
                );
            })}
        </div>
    );
};
