import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '../prices';
import { SQUAD_SIZE } from '../team';

interface BudgetBarProps {
    rest: number;
    count: number;
    /** L'action de l'écran : un seul bouton ou lien. */
    children: React.ReactNode;
}

const Figures: React.FC<Omit<BudgetBarProps, 'children'>> = ({ rest, count }) => {
    const { t } = useTranslation();
    return (
        <dl className="flex shrink-0 gap-4 xl:gap-8">
            {[[t('fantasy.budgetLeft'), formatPrice(rest)], [t('fantasy.players'), `${count}/${SQUAD_SIZE}`]].map(([label, value]) => (
                <div key={label}>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-display text-2xl leading-7 font-extrabold tabular-nums"><bdi dir="ltr">{value}</bdi></dd>
                </div>
            ))}
        </dl>
    );
};

/** Budget restant, joueurs choisis et action : toujours visible au-dessus du menu du bas. */
export const BudgetBar: React.FC<BudgetBarProps> = ({ rest, count, children }) => (
    <div className="sticky bottom-[var(--bar-bottom)] z-10 mt-auto flex items-center gap-4 border-t border-line bg-surface px-4 py-2.5">
        <Figures rest={rest} count={count} />
        <div className="min-w-0 flex-1">{children}</div>
    </div>
);

/** Même contenu sur grand écran, en haut de la page. `start` : titre de la page ou lien de retour. */
export const BudgetStrip: React.FC<BudgetBarProps & { start: React.ReactNode; message?: string }> = ({ rest, count, children, start, message }) => (
    <div className="sticky top-[var(--bar-top)] z-10 flex min-h-17 items-center gap-8 border-b border-line bg-surface px-6 py-1.5">
        {start}
        <p role="status" className="flex-1 text-end font-semibold">{message}</p>
        <Figures rest={rest} count={count} />
        <div className="w-55 shrink-0">{children}</div>
    </div>
);
