import { collection, query, where } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import { APP_ID, db } from '../../config/firebase';
import { useLiveList } from '../../hooks/useLiveList';
import { hasScore } from '../../features/match/status';
import type { Match } from '../../features/match/types';
import { estimate, type Incident, type Squad } from './estimate';
import { isFantasyMatch } from './useLockedSquad';

function PartialScore({ squad, results }: { squad: Squad; results: ReturnType<typeof estimate>[] }) {
    const { t } = useTranslation();
    const byId = new Map<string, number>();
    for (const { scores } of results) scores.forEach((value,id) => byId.set(id,(byId.get(id) ?? 0)+value));
    return <div aria-live="polite" className="border-t border-line p-4">
        <h3 className="flex flex-wrap justify-between gap-2 text-lg font-bold">{t('finish.estimate')}
            {byId.size > 0 && <bdi dir="ltr">{results.reduce((n,r) => n+r.total,0)}</bdi>}
        </h3>
        {!byId.size && <p>{t('finish.unavailable')}</p>}
        {squad.players.filter(p=>byId.has(p.player.id)).map(({player}) =>
            <p key={player.id} className="flex justify-between"><bdi>{player.name}</bdi><bdi dir="ltr">{byId.get(player.id)}</bdi></p>)}
        <p className="text-sm text-muted">{t('finish.scope')}</p>
    </div>;
}

function EventTotals({ matches, squad }: {matches: Match[]; squad: Squad}) {
    const ids = matches.map(m => m.id);
    const events = useLiveList<Incident & {match_id: string}>('events/'+ids.join(','), () =>
        query(collection(db,'artifacts',APP_ID,'public','data','match_events'),where('match_id','in',ids)));
    if (!events) return null;
    return <PartialScore squad={squad} results={matches.map(m=>estimate(squad,m,events.filter(e=>e.match_id===m.id)))}/>;
}

export function LivePoints({ matches, squad }: {matches: Match[]; squad: Squad}) {
    const playing = matches.filter(m => isFantasyMatch(m) && hasScore(m.status));
    return playing.length && playing.length <= 30 ? <EventTotals matches={playing} squad={squad}/> : null;
}
