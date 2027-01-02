import { useEffect, useState } from 'react';
import { limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { newsRef, visibleStatuses } from '../news';
import type { Article, NewsCategory } from '../types';

interface NewsOptions {
    max: number;
    category?: NewsCategory | null;
    leagueId?: number;
}

const NO_ARTICLES: Article[] = [];

/** Articles publiés, du plus récent au plus ancien. */
export const useNews = ({ max, category = null, leagueId }: NewsOptions): { articles: Article[]; loading: boolean; hasMore: boolean } => {
    const key = `${category}_${leagueId}`;
    const [state, setState] = useState<{ key: string; articles: Article[] } | null>(null);

    useEffect(() => onSnapshot(
        query(
            newsRef(),
            where('status', 'in', visibleStatuses()),
            ...(category ? [where('category', '==', category)] : []),
            ...(leagueId !== undefined ? [where('league_id', '==', leagueId)] : []),
            orderBy('published_at', 'desc'),
            limit(max + 1) // un de plus : dit s'il en reste
        ),
        (snapshot) => setState({ key, articles: snapshot.docs.map((d) => d.data() as Article) }),
        (error) => {
            console.error('Error fetching news:', error);
            setState({ key, articles: [] });
        }
    ), [key, category, leagueId, max]);

    const isCurrent = state?.key === key;
    const articles = isCurrent ? state.articles : NO_ARTICLES;
    return { articles: articles.slice(0, max), loading: !isCurrent, hasMore: articles.length > max };
};
