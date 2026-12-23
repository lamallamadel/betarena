import React from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChatPanel } from '../components/social/ChatPanel';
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

    return (
        <div className="flex flex-1 flex-col bg-surface">
            <div className="border-b border-line px-4 pt-8 pb-5 lg:px-6">
                <h1 className="text-5xl leading-none font-extrabold">{t('league.title')}</h1>
                <p className="max-w-2xl pt-2 text-muted">{t('league.intro')}</p>
            </div>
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
        </div>
    );
};
