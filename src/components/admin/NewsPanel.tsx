import React, { useEffect, useState } from 'react';
import { limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { newsRef } from '../../features/news/news';
import { seedSampleArticles, type Admin } from '../../features/news/newsAdmin';
import type { Article } from '../../features/news/types';
import { isMockEnvironment } from '../../utils/seedMockMatches';
import { NewsEditor } from './NewsEditor';

const STATUS_LABELS: Record<Article['status'], string> = { draft: 'Brouillon', published: 'En ligne', test: 'Exemple (dev)' };
const MAX_ARTICLES = 200;

interface NewsPanelProps {
    admin: Admin;
    /** Prévient le panneau admin que du texte n'est pas enregistré. */
    onDirtyChange: (dirty: boolean) => void;
}

export const NewsPanel: React.FC<NewsPanelProps> = ({ admin, onDirtyChange }) => {
    const [articles, setArticles] = useState<Article[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [editing, setEditing] = useState<Article | 'new' | null>(null);
    const [seeding, setSeeding] = useState(false);

    useEffect(() => onSnapshot(
        query(newsRef(), orderBy('updated_at', 'desc'), limit(MAX_ARTICLES)),
        (snapshot) => setArticles(snapshot.docs.map((d) => d.data({ serverTimestamps: 'estimate' }) as Article)),
        (err) => {
            console.error('[Admin] Error fetching news:', err);
            setError('Impossible de lire les articles.');
        }
    ), []);

    if (editing) {
        return <NewsEditor key={editing === 'new' ? 'new' : editing.slug} admin={admin} article={editing === 'new' ? null : editing} onDirtyChange={onDirtyChange} onClose={() => setEditing(null)} />;
    }

    const seed = async () => {
        setSeeding(true);
        setError(null);
        try {
            await seedSampleArticles(admin);
        } catch (err) {
            console.error('[Admin] Sample articles error:', err);
            setError((err as Error).message);
        } finally {
            setSeeding(false);
        }
    };

    return (
        <div className="border border-line bg-surface">
            <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
                <p className="me-auto text-muted">Les articles en ligne sont visibles par tous les joueurs.</p>
                {isMockEnvironment() && <button type="button" onClick={seed} disabled={seeding} className="min-h-11 rounded-xs bg-surface-2 px-4 font-semibold hover:bg-line disabled:text-muted">Créer des articles d’exemple</button>}
                <button type="button" onClick={() => setEditing('new')} className="min-h-11 rounded-xs bg-accent px-5 font-bold text-on-accent hover:brightness-110">Nouvel article</button>
            </div>
            {error && <p role="alert" className="border-b border-line p-4 font-semibold text-live">{error}</p>}
            {!articles && !error && <p className="p-4 text-muted">Chargement…</p>}
            {articles?.length === 0 && <p className="p-4 text-muted">Aucun article. Écris le premier !</p>}
            <ul className="divide-y divide-line">
                {articles?.map((article) => (
                    <li key={article.slug}>
                        <button type="button" onClick={() => setEditing(article)} className="flex min-h-16 w-full items-center gap-4 px-4 py-2 text-start hover:bg-surface-2">
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold">{article.fr.title}</span>
                                <span className="block text-sm text-muted">Modifié le {article.updated_at?.toDate().toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}{article.ar.title ? ' · français et arabe' : ' · français'}</span>
                            </span>
                            <span className={`shrink-0 text-sm font-semibold ${article.status === 'published' ? 'text-accent' : article.status === 'draft' ? 'text-gold' : 'text-muted'}`}>{STATUS_LABELS[article.status]}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
};
