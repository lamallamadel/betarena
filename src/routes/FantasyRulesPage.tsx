import { Joker } from '../next/team/Joker';
import { usesNextInterface } from '../next/interfaceChoice';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { PageTitle } from '../components/ui/PageTitle';
import { SectionTitle } from '../components/ui/SectionTitle';
import { FantasyTabs } from '../features/fantasy/components/FantasyTabs';
import { COINS_PER_POINT, SCORING, XP_PER_POINT } from '../features/fantasy/rules';
import { BUDGET, FORMATIONS, MAX_PER_CLUB, POSITIONS, SQUAD, STARTERS } from '../features/fantasy/team';
import { MAX_FREE_TRANSFERS, TRANSFER_COST } from '../features/fantasy/transfers';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const SQUAD_SIZE = POSITIONS.reduce((total, position) => total + SQUAD[position], 0);
/** +4, −1 : le signe moins typographique, lisible à côté des chiffres. */
const signed = (value: number) => (value > 0 ? `+${value}` : `−${Math.abs(value)}`);

const ROW = 'px-4 py-3';

const Rules: React.FC<{ title: string; items?: string[]; children?: React.ReactNode }> = ({ title, items = [], children }) => (
    <section>
        <SectionTitle>{title}</SectionTitle>
        <ul className="divide-y divide-line border-b border-line">
            {children}
            {items.map((item) => <li key={item} className={ROW}>{item}</li>)}
        </ul>
    </section>
);

/** Règles du jeu Fantazia. Les nombres viennent des constantes du jeu : un test les compare au calcul du serveur. */
export const FantasyRulesPage: React.FC = () => {
    const { t } = useTranslation();
    useDocumentTitle(t('rules.title'));
    const { fullMatchMinutes } = SCORING;
    const scoring: [string, number][] = [
        [t('rules.scoring.short', { max: fullMatchMinutes - 1 }), SCORING.shortPresence],
        [t('rules.scoring.full', { min: fullMatchMinutes }), SCORING.fullPresence],
        [t('rules.scoring.goalFwd'), SCORING.goal.FWD],
        [t('rules.scoring.goalMid'), SCORING.goal.MID],
        [t('rules.scoring.goalDef'), SCORING.goal.DEF],
        [t('rules.scoring.assist'), SCORING.assist],
        [t('rules.scoring.cleanSheet', { min: fullMatchMinutes }), SCORING.cleanSheet],
        [t('rules.scoring.conceded', { every: SCORING.concededEvery }), SCORING.concededPenalty],
        [t('rules.scoring.yellow'), SCORING.yellow],
        [t('rules.scoring.red'), SCORING.red],
    ];

    return (
        <div className="flex flex-1 flex-col bg-surface">
            <FantasyTabs selected="rules" />
            {usesNextInterface() && <Joker rules/>}
            <PageTitle title={t('rules.title')} intro={t('rules.intro')} />
            <div className="xl:grid xl:flex-1 xl:grid-cols-2">
                <div className="border-line xl:border-e">
                    <Rules title={t('rules.team.title')}>
                        <li className={ROW}>{t('rules.team.squad', { players: SQUAD_SIZE, budget: BUDGET })}</li>
                        <li>
                            <dl className="grid grid-cols-4 divide-x divide-line rtl:divide-x-reverse">
                                {POSITIONS.map((position) => (
                                    <div key={position} className="flex flex-col-reverse px-2 py-3 text-center">
                                        <dt className="text-sm text-muted">{t(`fantasy.line.${position}`)}</dt>
                                        <dd className="font-display text-4xl leading-none font-extrabold tabular-nums">{SQUAD[position]}</dd>
                                    </div>
                                ))}
                            </dl>
                        </li>
                        <li className={ROW}>{t('rules.team.club', { max: MAX_PER_CLUB })}</li>
                        <li className={ROW}>{t('rules.team.lineup', { starters: STARTERS, bench: SQUAD_SIZE - STARTERS })}</li>
                        <li className={`${ROW} flex flex-wrap items-center gap-x-3 gap-y-2`}>
                            <span id="regles-formations">{t('rules.team.formations')}</span>
                            <ul aria-labelledby="regles-formations" className="flex flex-wrap gap-1.5">
                                {Object.keys(FORMATIONS).map((formation) => (
                                    <li key={formation} className="rounded-xs bg-surface-2 px-2 py-0.5 font-display text-lg leading-6 font-bold tabular-nums"><bdi dir="ltr">{formation}</bdi></li>
                                ))}
                            </ul>
                        </li>
                        <li className={ROW}>{t('rules.team.price')}</li>
                    </Rules>
                    <Rules title={t('rules.captain.title')} items={[t('rules.captain.choose'), t('rules.captain.double')]} />
                    <section>
                        <SectionTitle>{t('rules.scoring.title')}</SectionTitle>
                        <table className="w-full border-b border-line">
                            <thead className="sr-only"><tr><th scope="col">{t('rules.action')}</th><th scope="col">{t('rules.points')}</th></tr></thead>
                            <tbody className="divide-y divide-line">
                                {scoring.map(([label, value]) => (
                                    <tr key={label}>
                                        <th scope="row" className="px-4 py-2.5 text-start font-normal">{label}</th>
                                        <td className="px-4 py-2.5 text-end font-display text-2xl leading-none font-extrabold whitespace-nowrap tabular-nums"><bdi dir="ltr">{signed(value)}</bdi></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                </div>
                <div>
                    <Rules title={t('rules.lock.title')} items={[t('rules.lock.deadline'), t('rules.lock.late'), t('rules.lock.end')]} />
                    <Rules title={t('rules.subs.title')} items={[t('rules.subs.rule'), t('rules.subs.order'), t('rules.subs.keeper')]} />
                    <Rules
                        title={t('rules.transfers.title')}
                        items={[
                            t('rules.transfers.first'),
                            t('rules.transfers.free'),
                            t('rules.transfers.reserve', { max: MAX_FREE_TRANSFERS }),
                            t('rules.transfers.extra', { cost: TRANSFER_COST }),
                            t('rules.transfers.gone'),
                            t('rules.transfers.break', { max: MAX_FREE_TRANSFERS }),
                        ]}
                    />
                    <Rules title={t('rules.gains.title')} items={[t('rules.gains.coins', { coins: COINS_PER_POINT, xp: XP_PER_POINT }), t('rules.gains.balance'), t('rules.gains.negative')]} />
                    <Rules title={t('rules.ranking.title')} items={[t('rules.ranking.season'), t('rules.ranking.only'), t('rules.ranking.league')]} />
                </div>
            </div>
        </div>
    );
};
