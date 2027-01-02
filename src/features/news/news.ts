import { collection } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import { isMockEnvironment } from '../../utils/seedMockMatches';
import { PHOTOS, type Photo } from '../../components/ui/photos';
import type { Article, NewsCategory, NewsText } from './types';

/** Photo d'un article qui n'en a pas, selon sa rubrique. */
export const DEFAULT_PHOTOS: Record<NewsCategory, Photo> = {
    botola: PHOTOS.duel,
    europe: PHOTOS.night,
    fantazia: PHOTOS.ballLine,
    guides: PHOTOS.ballPitch,
};

export const newsRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'news');

/** Statuts lus par les joueurs. Dev et prod partagent la base : les exemples ne sortent pas du dev. */
export const visibleStatuses = (): Article['status'][] => (isMockEnvironment() ? ['published', 'test'] : ['published']);

export const isTextComplete = (text: NewsText) => [text.title, text.summary, text.body].every((v) => v.trim() !== '');

/**
 * Version à afficher, avec sa langue : un article sans traduction arabe reste en
 * français, donc à écrire de gauche à droite même dans l'interface arabe.
 */
export const localizedText = (article: Pick<Article, 'fr' | 'ar'>, language: string) => {
    const isArabic = language === 'ar' && isTextComplete(article.ar);
    return { text: isArabic ? article.ar : article.fr, lang: isArabic ? 'ar' : 'fr', dir: isArabic ? 'rtl' : 'ltr' } as const;
};

const WORDS_PER_MINUTE = 200;
export const readingMinutes = (body: string) => Math.max(1, Math.round(body.trim().split(/\s+/).length / WORDS_PER_MINUTE));
