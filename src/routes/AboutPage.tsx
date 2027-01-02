import React from 'react';
import { useTranslation } from 'react-i18next';
import { PhotoCredits } from '../components/layout/PhotoCredits';
import { PageTitle } from '../components/ui/PageTitle';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Screen } from '../next/ui/Screen';

/** Ce qu'est l'app, et les crédits exigés par la licence des photos (le pied de page n'existe pas sur téléphone). */
export const AboutPage: React.FC = () => {
    const { t } = useTranslation();
    useDocumentTitle(t('about.title'));
    return (
        <Screen>
            <PageTitle title={t('about.title')} intro={t('footer.tagline')} />
            <p className="px-4 py-5 lg:px-6">{t('about.free')}</p>
            <section className="border-t border-line px-4 py-5 lg:px-6">
                <h2 className="pb-1 text-xl font-bold">{t('about.credits')}</h2>
                <PhotoCredits />
            </section>
        </Screen>
    );
};
