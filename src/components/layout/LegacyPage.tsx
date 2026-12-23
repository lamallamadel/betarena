import React from 'react';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

/**
 * Cadre des écrans pas encore refaits : ils sont écrits en français, avec des
 * couleurs sombres en dur. On les garde donc sombres et de gauche à droite, quels
 * que soient le thème et la langue. À retirer écran par écran pendant la refonte.
 */
export const LegacyPage: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    useDocumentTitle(title);
    return (
        <div data-theme="dark" dir="ltr" lang="fr" className="flex-1 bg-slate-950 text-slate-200">
            <div className="mx-auto w-full max-w-3xl">{children}</div>
        </div>
    );
};
