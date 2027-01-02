import { collection, query, where } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { APP_ID, db } from '../../config/firebase';
import { useLiveList } from '../../hooks/useLiveList';
import { doc } from 'firebase/firestore';
import { useLiveDoc } from '../../hooks/useLiveDoc';
import { lockTime } from '../../features/fantasy/transfers';
import type { FantasyTeam } from '../../features/fantasy/types';
import { useGameweeks } from '../../features/fantasy/hooks/useGameweeks';
import { useLineups } from '../../features/fantasy/hooks/useLineups';
import { useMyLeagues } from '../../features/leagues/hooks/useMyLeagues';
import { rankMembers } from '../../features/leagues/ranking';
import { MAIN_COMPETITION } from '../../features/competition/competitions';
import { gameweekWindow } from '../../features/fantasy/gameweekWindow';
import { hasScore } from '../../features/match/status';
import type { Match } from '../../features/match/types';
import { PATHS } from '../../routes/paths';
import { estimate, type Incident, type Squad } from './estimate';

const botola = (match: Match) => match.league_id === MAIN_COMPETITION.id || (!match.league_id && match.competition === MAIN_COMPETITION.name);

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
    const playing = matches.filter(m => botola(m) && hasScore(m.status));
    return playing.length && playing.length <= 30 ? <EventTotals matches={playing} squad={squad}/> : null;
}

export function SocialImpact({ userId, match, events }: {userId:string; match:Match; events:Incident[]}) {
    const { t } = useTranslation();
    const { live } = useGameweeks();
    const lineups = useLineups(userId);
    const { leagues } = useMyLeagues(userId);
    const key = live?.is_mock ? 'mock' : 'season';
    const team = useLiveDoc<FantasyTeam>(() => doc(db,'artifacts',APP_ID,'users',userId,'fantasy_teams',key), 'fantasy_teams/'+userId+'/'+key);
    const saved = live && lineups?.find(l => l.gameweek_id === live.id);
    const locked = saved ? (saved.status === 'LOCKED' ? saved : null) :
        live && lineups && team && team.updated_at <= lockTime(live) ? team : null;
    const window = live && gameweekWindow(live.deadline_at);
    const date = match.kickoff_at?.toDate?.();
    return <>
        {locked && botola(match) && window && date >= window.start && date < window.end &&
            <PartialScore squad={locked} results={[estimate(locked,match,events)]}/>}
        {leagues.map(league => {
            const me = rankMembers(league).find(m => m.uid === userId);
            return me && <Link key={league.id} to={PATHS.league(league.id)} className="flex min-h-12 items-center justify-between gap-2 border-t border-line px-4 text-sm">
                <bdi className="truncate">{league.name}</bdi><span className="shrink-0">{t('finish.confirmed')} : {me.rank}/{league.memberIds.length}</span>
            </Link>;
        })}
    </>;
}
