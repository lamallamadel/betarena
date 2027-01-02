import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Prediction } from '../../../types/types';
import { intlLocale } from '../../../i18n';
import { MatchRow, type Match } from '../../match';
import { areScoresHidden } from '../../match/spoiler';

/** Matchs regroupés par jour, avec les boutons 1 / N / 2 (calendrier et résultats). */
export const FixtureDays: React.FC<{ matches: Match[]; predictions: Record<string, Prediction[]>; empty: string }> = ({ matches, predictions, empty }) => {
    const { i18n } = useTranslation();
    if (matches.length === 0) return <p className="px-4 py-10 text-muted">{empty}</p>;

    const days = new Map<string, Match[]>();
    for (const match of matches) {
        const date: Date | undefined = match.kickoff_at?.toDate?.();
        const label = date ? new Intl.DateTimeFormat(intlLocale(i18n.language), { weekday: 'long', day: 'numeric', month: 'long' }).format(date) : '';
        days.set(label, [...(days.get(label) ?? []), match]);
    }
    return [...days].map(([label, list]) => (
        <section key={label} className="border-b border-line">
            <h2 className="flex min-h-12 items-center bg-surface-2 px-4 text-xl font-bold"><span className="inline-block first-letter:uppercase">{label}</span></h2>
            <ul className="divide-y divide-line">
                {list.map((match) => <li key={match.id}><MatchRow match={match} hideScore={areScoresHidden()} predictions={predictions[match.id]} /></li>)}
            </ul>
        </section>
    ));
};
