import { collection, doc, runTransaction, serverTimestamp, Timestamp, writeBatch, type DocumentData } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import { isMockEnvironment } from '../../utils/seedMockMatches';
import { isTextComplete, newsRef } from './news';
import { SAMPLE_ARTICLES } from './sampleArticles';
import type { Article, NewsContent, NewsText } from './types';

export interface Admin {
    uid: string;
    name: string;
}

export type SaveMode = 'save' | 'publish' | 'unpublish';

const MAX_SLUG = 70;
const MAX_SLUG_TRIES = 20;

export const slugify = (title: string) => title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').slice(0, MAX_SLUG).replace(/^-+|-+$/g, '') || 'article';

// RG-G01 : le journal est écrit dans la même opération que l'action
const newLog = () => doc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'admin_logs'));
const logEntry = (admin: Admin, action: string, targetId: string, diff: Record<string, unknown>) => ({
    adminId: admin.uid, adminName: admin.name, action, targetId, diff, timestamp: serverTimestamp(),
});

const trimText = (text: NewsText): NewsText => ({ title: text.title.trim(), summary: text.summary.trim(), body: text.body.trim() });

export const trimContent = (content: NewsContent): NewsContent => ({
    category: content.category,
    fr: trimText(content.fr),
    ar: trimText(content.ar),
    image_url: content.image_url.trim(),
    image_credit: content.image_credit.trim(),
    league_id: content.league_id,
    team_id: content.team_id,
});

/** Ce qui empêche d'enregistrer, ou de mettre en ligne si `online`. */
export const findProblem = (content: NewsContent, online: boolean): string | null => {
    const { fr, ar, image_url: image } = trimContent(content);
    if (!fr.title) return 'Il faut au moins un titre en français.';
    if (image && !/^(https:\/\/|\/images\/)\S+$/.test(image)) return 'L’adresse de la photo doit commencer par https://';
    if (!online) return null;
    if (!isTextComplete(fr)) return 'Pour publier, remplis le titre, le résumé et le texte en français.';
    if (!isTextComplete(ar) && Object.values(ar).some(Boolean)) return 'La version arabe est incomplète : remplis ses trois champs, ou vide-les.';
    return null;
};

/** Enregistre un article (`slug` null : nouveau) et renvoie son adresse, fixée une fois pour toutes. */
export const saveArticle = async (admin: Admin, slug: string | null, content: NewsContent, mode: SaveMode): Promise<string> =>
    runTransaction(db, async (t) => {
        let id = slug ?? slugify(content.fr.title);
        let existing: DocumentData | undefined = (await t.get(doc(newsRef(), id))).data();
        if (slug && !existing) throw new Error('Cet article a été supprimé entre-temps.');
        if (!slug) {
            const base = id;
            for (let n = 2; existing; n++) {
                if (n > MAX_SLUG_TRIES) throw new Error('Trop d’articles portent ce titre : change-le.');
                id = `${base}-${n}`;
                existing = (await t.get(doc(newsRef(), id))).data();
            }
        }
        const status: Article['status'] = mode === 'publish' ? 'published' : mode === 'unpublish' ? 'draft' : existing?.status ?? 'draft';
        t.set(doc(newsRef(), id), {
            ...trimContent(content),
            slug: id,
            status,
            // Date de première publication, gardée si l'article est corrigé ou remis en ligne
            published_at: existing?.published_at ?? (status === 'published' ? serverTimestamp() : null),
            updated_at: serverTimestamp(),
        });
        const action = mode === 'publish' ? 'PUBLISH_ARTICLE' : mode === 'unpublish' ? 'UNPUBLISH_ARTICLE' : slug ? 'UPDATE_ARTICLE' : 'CREATE_ARTICLE';
        t.set(newLog(), logEntry(admin, action, id, { title: content.fr.title.trim(), status }));
        return id;
    });

export const deleteArticle = async (admin: Admin, article: Article) => {
    const batch = writeBatch(db);
    batch.delete(doc(newsRef(), article.slug));
    batch.set(newLog(), logEntry(admin, 'DELETE_ARTICLE', article.slug, { title: article.fr.title, status: article.status }));
    await batch.commit();
};

/** Articles d'exemple pour le dev : statut `test`, jamais demandé par le site public. */
export const seedSampleArticles = async (admin: Admin) => {
    if (!isMockEnvironment()) throw new Error('Les articles d’exemple ne sont disponibles que sur localhost.');
    const batch = writeBatch(db);
    SAMPLE_ARTICLES.forEach((content, index) => batch.set(doc(newsRef(), `exemple-${index + 1}`), {
        ...content,
        slug: `exemple-${index + 1}`,
        status: 'test',
        published_at: Timestamp.fromMillis(Date.now() - index * 5 * 60 * 60 * 1000),
        updated_at: serverTimestamp(),
    }));
    batch.set(newLog(), logEntry(admin, 'SEED_SAMPLE_ARTICLES', 'news', { count: SAMPLE_ARTICLES.length }));
    await batch.commit();
};
