import React from 'react';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import type { Match } from '../../match';
import { FixtureLine } from './FixtureLine';

/** Bloc titré de matchs. Sans match : le texte `empty`, ou rien du tout. */
export const FixtureBlock: React.FC<{ title: string; matches: Match[]; empty?: string }> = ({ title, matches, empty }) => {
    if (matches.length === 0 && !empty) return null;
    return (
        <section className="border-b border-line">
            <SectionTitle>{title}</SectionTitle>
            {matches.length === 0
                ? <p className="px-4 py-4 text-muted">{empty}</p>
                : <ul className="divide-y divide-line">{matches.map((match) => <li key={match.id}><FixtureLine match={match} /></li>)}</ul>}
        </section>
    );
};
