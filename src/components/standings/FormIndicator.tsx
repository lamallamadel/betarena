import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FormResult } from '../../features/competition/types';

const COLORS: Record<FormResult, string> = {
    W: 'bg-accent text-on-accent',
    D: 'bg-surface-2 text-ink',
    L: 'bg-live text-app',
};

/** Les 5 derniers résultats, du plus récent au plus ancien dans le sens de lecture (RG-I02, RG-I04). */
export const FormIndicator: React.FC<{ results: FormResult[] }> = ({ results }) => {
    const { t } = useTranslation();
    return (
        <ul className="inline-flex gap-0.5">
            {results.slice(0, 5).map((result, i) => (
                <li key={i} className={`grid size-6 place-items-center text-xs font-bold ${COLORS[result]}`}>
                    <span aria-hidden="true">{t(`standings.formLetter.${result}`)}</span>
                    <span className="sr-only">{t(`standings.formName.${result}`)}</span>
                </li>
            ))}
        </ul>
    );
};
