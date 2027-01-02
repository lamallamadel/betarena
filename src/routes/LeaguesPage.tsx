import { usesNextInterface } from '../next/interfaceChoice';
import { Friends } from '../next/Friends';
import { Link } from 'react-router';
import { PATHS } from './paths';
import { Screen } from '../next/ui/Screen';
import React from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChatPanel } from '../components/social/ChatPanel';
import { PageHero } from '../components/layout/PageHero';
import { PHOTOS } from '../components/ui/photos';
import { SectionTitle } from '../components/ui/SectionTitle';
import { LeagueForms } from '../features/leagues/components/LeagueForms';
import { LeagueList } from '../features/leagues/components/LeagueList';
import { useMyLeagues } from '../features/leagues/hooks/useMyLeagues';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

/** Mes ligues privées, et le chat ouvert à tous. `?code=` : lien d'invitation. */
export const LeaguesPage: React.FC<{ user: { uid: string; username: string } }> = ({ user }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('nav.leagues'));
    const [searchParams, setSearchParams] = useSearchParams();
    const { leagues, loading } = useMyLeagues(user.uid);

    if (usesNextInterface() && leagues.length && !searchParams.get('code')) {
        const first = leagues[0];
        return <div className="mx-auto grid w-full max-w-[92rem] items-start gap-4 p-3 xl:grid-cols-[19rem_minmax(0,1fr)_23rem]">
            <Screen>
                <SectionTitle>{t('league.mine')}</SectionTitle>
                <LeagueList detailed leagues={leagues} userId={user.uid}/>
                <LeagueForms/>
            </Screen>
            <div className="min-w-0">
                <Link to={PATHS.league(first.id)} className="flex min-h-14 items-center justify-between gap-3 px-3 font-display text-xl font-bold"><bdi className="truncate">{first.name}</bdi><span className="shrink-0 text-accent">{t('league.chat')}</span></Link>
                <Friends league={first} userId={user.uid}/>
            </div>
            <div className="xl:sticky xl:top-[var(--bar-top)]"><Screen>
                <SectionTitle>{t('chat.global')}</SectionTitle>
                <ChatPanel roomId="GLOBAL" label={t('chat.global')} user={user}/>
            </Screen></div>
        </div>;
    }
    return (
        <Screen>
            <PageHero title={t('league.title')} subtitle={t('league.intro')} photo={PHOTOS.derby} />
            <div className="flex-1 md:grid md:grid-cols-[1fr_20rem] xl:grid-cols-[1fr_24rem]">
                <section className="min-w-0">
                    <SectionTitle>{t('league.mine')}</SectionTitle>
                    {loading && <p className="border-b border-line px-4 py-6 text-muted">{t('common.loading')}</p>}
                    {!loading && leagues.length === 0 && <p className="border-b border-line px-4 py-6 text-muted">{t('league.none')}</p>}
                    {leagues.length > 0 && <LeagueList detailed leagues={leagues} userId={user.uid} />}
                    <div className="max-w-md">
                        <LeagueForms inviteCode={searchParams.get('code')} onInviteClosed={() => setSearchParams({}, { replace: true })} />
                    </div>
                </section>
                <section className="min-w-0 border-line max-md:border-t md:border-s">
                    <SectionTitle>{t('chat.global')}</SectionTitle>
                    <ChatPanel roomId="GLOBAL" label={t('chat.global')} user={user} />
                </section>
            </div>
        </Screen>
    );
};
