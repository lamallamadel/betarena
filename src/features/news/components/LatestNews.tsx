import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNews } from '../hooks/useNews';
import { ArticleTeasers } from './ArticleLinks';

const MAX = 3;

/** Derniers articles, toutes rubriques ou liés à une compétition. */
export const LatestNews: React.FC<{ leagueId?: number }> = ({ leagueId }) => {
    const { t } = useTranslation();
    const { articles } = useNews({ max: MAX, leagueId });
    return <ArticleTeasers showAll title={t('nav.news')} articles={articles} />;
};
