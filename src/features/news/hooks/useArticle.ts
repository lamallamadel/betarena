import { useEffect, useState } from 'react';
import { onSnapshot, query, where } from 'firebase/firestore';
import { useAuth } from '../../../context/AuthContext';
import { isMockEnvironment } from '../../../utils/seedMockMatches';
import { newsRef, visibleStatuses } from '../news';
import type { Article } from '../types';

type ArticleState = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; article: Article };

/**
 * Article lu par son adresse ; les brouillons, par les admins seulement.
 * Requête filtrée plutôt que lecture directe : un brouillon demandé par un joueur donne
 * « introuvable » et non un refus d'accès, qui fait planter le SDK Firestore. S'il est
 * publié entre-temps, il apparaît tout seul.
 */
export const useArticle = (slug: string): ArticleState => {
    const { isAdmin } = useAuth();
    const [state, setState] = useState<ArticleState>({ status: 'loading' });

    useEffect(() => onSnapshot(
        query(newsRef(), where('slug', '==', slug), ...(isAdmin ? [] : [where('status', 'in', visibleStatuses())])),
        (snapshot) => {
            const found = snapshot.docs[0];
            setState(found && (found.data().status !== 'test' || isMockEnvironment())
                ? { status: 'ready', article: found.data({ serverTimestamps: 'estimate' }) as Article }
                : { status: 'missing' });
        },
        (error) => {
            console.error('Error fetching article:', error);
            setState({ status: 'missing' });
        }
    ), [slug, isAdmin]);

    return state;
};
