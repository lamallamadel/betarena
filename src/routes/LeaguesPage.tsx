import { usesNextInterface } from '../next/interfaceChoice';
import { FriendsScreen } from '../next/friends/FriendsScreen';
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

interface LeaguesPageProps {
    user: { uid: string; username: string };
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Mes ligues privées, et le chat ouvert à tous. `?code=` : lien d'invitation. */
export const LeaguesPage: React.FC<LeaguesPageProps> = ({ user, showToast }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('nav.leagues'));
    const [searchParams, setSearchParams] = useSearchParams();
    const { leagues, loading } = useMyLeagues(user.uid);

    if (usesNextInterface() && leagues.length) {
        return (
            <FriendsScreen
                key={leagues[0].id}
                league={leagues[0]}
                leagues={leagues}
                user={user}
                showToast={showToast}
                inviteCode={searchParams.get('code')}
                onInviteClosed={() => searchParams.has('code') && setSearchParams({}, { replace: true })}
            />
        );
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
