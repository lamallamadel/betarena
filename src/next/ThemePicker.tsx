import React from 'react';
import { useTranslation } from 'react-i18next';
import { NEXT_THEMES, setTheme, useTheme } from '../hooks/useTheme';

/** Choix entre les trois thèmes de la nouvelle interface : chaque vignette montre ses couleurs et ses arrondis. */
export const ThemePicker: React.FC = () => {
    const { t } = useTranslation();
    const theme = useTheme();
    return (
        <div role="group" aria-label={t('theme.label')} className="px-4 py-2">
            <p className="pb-2 font-semibold">{t('theme.label')}</p>
            <div className="grid grid-cols-3 gap-2">
                {NEXT_THEMES.map((option) => (
                    <button
                        key={option}
                        type="button"
                        aria-pressed={theme === option}
                        onClick={() => setTheme(option)}
                        className={`flex flex-col gap-1.5 rounded-lg border-2 p-1.5 text-start ${theme === option ? 'border-accent' : 'border-line hover:border-muted'}`}
                    >
                        <span data-theme={option} aria-hidden="true" className="flex h-20 flex-col justify-between rounded-lg border border-line bg-app p-2">
                            <span className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card px-2">
                                <span className="size-3 rounded-full bg-action" />
                                <span data-tone="card" className="h-1.5 flex-1 rounded-full bg-muted" />
                            </span>
                            <span className="h-4 w-12 rounded-xs bg-action" />
                        </span>
                        <span className="px-1 font-semibold">{t(`theme.${option}`)}</span>
                    </button>
                ))}
            </div>
        </div>
    );
};
