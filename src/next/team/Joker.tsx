import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { doc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { APP_ID, db, functions } from '../../config/firebase';
import { useCoins } from '../../hooks/useCoins';
import { useLiveDoc } from '../../hooks/useLiveDoc';
import type { FantasyTeam, Gameweek } from '../../features/fantasy/types';

export function Joker({ team, live, next, normal = 0, rules = false }: {
    team?: FantasyTeam | null; live?: Gameweek; next?: Gameweek; normal?: number; rules?: boolean;
}) {
    const { t } = useTranslation();
    const coins = useCoins();
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);
    const config = useLiveDoc<{enabled:boolean; price?:number}>(() =>
        doc(db,'artifacts',APP_ID,'public','data','fantasy','joker'), 'fantasy/joker');
    const active = !!next && team?.joker?.week === next.id;
    // Posé sur la journée en cours, il attend le verrouillage ; sur une journée supprimée, le serveur accepte de le remplacer
    const isPending = !!live && team?.joker?.week === live.id;
    if ((!config?.enabled && !active) || (!rules && (!team || !next || isPending))) return null;
    const fee = config?.price ?? 1000;
    const price = active ? team.joker!.price : team?.jokerUsed ? fee : 0;
    const toggle = async () => {
        setFailed(false);
        setPending(true);
        try {
            await httpsCallable(functions,'setJoker')({ week: next?.id, active: !active, price });
        } catch { setFailed(true); } finally { setPending(false); }
    };
    return <section className="border-b border-line p-4">
        <h2 className="text-xl font-bold">{t('finish.joker')}</h2>
        <p className="text-sm text-muted">{t('finish.rule',{price:coins(fee)})}</p>
        {!rules && <>
            {active && <p className="pt-2 font-bold">{t('finish.active',{price:coins(price)})}</p>}
            {active && normal > 0 && <p>{t('finish.normal',{value:normal})}</p>}
            <button type="button" disabled={pending} onClick={toggle} className="mt-2 min-h-11 rounded-xs bg-button px-4 font-bold text-on-button">
                {active ? t('finish.remove') : t('finish.put')+' · '+(price ? coins(price) : t('fantasy.free'))}
            </button>
            {failed && <p role="alert">{t('finish.error')}</p>}
        </>}
    </section>;
}
