import React, { useEffect, useId, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { COMPETITIONS } from '../../features/competition/competitions';
import { useTeamDirectory } from '../../features/competition/hooks/useTeamDirectory';
import { ArticleBody } from '../../features/news/components/ArticleBody';
import { ArticleHero } from '../../features/news/components/ArticleHero';
import { deleteArticle, findProblem, saveArticle, type Admin, type SaveMode } from '../../features/news/newsAdmin';
import { NEWS_CATEGORIES, type Article, type NewsCategory, type NewsContent, type NewsText } from '../../features/news/types';
import { PATHS } from '../../routes/paths';

const CATEGORY_LABELS: Record<NewsCategory, string> = { botola: 'Botola', europe: 'Europe', fantazia: 'Fantazia', guides: 'Guides' };
const LANGUAGES = [{ code: 'fr', label: 'Français', dir: 'ltr' }, { code: 'ar', label: 'Arabe', dir: 'rtl' }] as const;
const NO_TEXT: NewsText = { title: '', summary: '', body: '' };
const NEW_CONTENT: NewsContent = { category: 'botola', fr: NO_TEXT, ar: NO_TEXT, image_url: '', image_credit: '', league_id: null, team_id: null };

const contentOf = ({ category, fr, ar, image_url, image_credit, league_id, team_id }: NewsContent): NewsContent =>
    ({ category, fr, ar, image_url, image_credit, league_id, team_id });

const DONE: Record<SaveMode, string> = { save: 'Enregistré.', publish: 'Article en ligne.', unpublish: 'Article retiré du site. Il reste ici en brouillon.' };

const INPUT = 'min-h-11 w-full border border-line bg-surface-2 px-3 py-2 text-base';

const Field: React.FC<{ label: string; hint?: string; children: (id: string) => React.ReactNode }> = ({ label, hint, children }) => {
    const id = useId();
    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="font-semibold">{label}</label>
            {children(id)}
            {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
    );
};

interface NewsEditorProps {
    admin: Admin;
    article: Article | null;
    onDirtyChange: (dirty: boolean) => void;
    onClose: () => void;
}

export const NewsEditor: React.FC<NewsEditorProps> = ({ admin, article, onDirtyChange, onClose }) => {
    const [content, setContent] = useState<NewsContent>(article ? contentOf(article) : NEW_CONTENT);
    const [saved, setSaved] = useState(content);
    const [slug, setSlug] = useState(article?.slug ?? null);
    const [status, setStatus] = useState<Article['status']>(article?.status ?? 'draft');
    const [language, setLanguage] = useState<typeof LANGUAGES[number]>(LANGUAGES[0]);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
    const directory = useTeamDirectory();

    const isDirty = JSON.stringify(content) !== JSON.stringify(saved);
    const isOnline = status !== 'draft';
    const text = content[language.code];
    const teams = directory.teams.filter((team) => team.leagueId === content.league_id).sort((a, b) => a.name.localeCompare(b.name));

    useEffect(() => {
        onDirtyChange(isDirty);
        if (!isDirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => {
            window.removeEventListener('beforeunload', warn);
            onDirtyChange(false);
        };
    }, [isDirty, onDirtyChange]);

    const update = (change: Partial<NewsContent>) => { setContent((c) => ({ ...c, ...change })); setMessage(null); };
    const updateText = (change: Partial<NewsText>) => update({ [language.code]: { ...text, ...change } });

    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        setMessage(null);
        try {
            await action();
        } catch (err) {
            console.error('[Admin] News error:', err);
            setMessage({ text: `Échec : ${(err as Error).message}`, isError: true });
        } finally {
            setBusy(false);
        }
    };

    const save = (mode: SaveMode) => {
        const problem = findProblem(content, mode === 'publish' || (mode === 'save' && isOnline));
        if (problem) {
            setMessage({ text: problem, isError: true });
            return;
        }
        void run(async () => {
            setSlug(await saveArticle(admin, slug, content, mode));
            setSaved(content);
            if (mode !== 'save') setStatus(mode === 'publish' ? 'published' : 'draft');
            setMessage({ text: DONE[mode], isError: false });
        });
    };

    const remove = () => {
        if (!article || !window.confirm(`Supprimer définitivement « ${article.fr.title} » ?`)) return;
        void run(async () => { await deleteArticle(admin, article); onClose(); });
    };

    const close = () => { if (!isDirty || window.confirm('Quitter sans enregistrer tes modifications ?')) onClose(); };

    const button = 'min-h-11 rounded-xs px-5 font-bold disabled:bg-line disabled:text-muted';
    return (
        <div className="border border-line bg-surface">
            <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
                <button type="button" onClick={close} className="me-auto flex min-h-11 items-center gap-2 px-2 font-semibold hover:underline"><ArrowLeft size={18} aria-hidden="true" /> Tous les articles</button>
                {slug && <a href={PATHS.article(slug)} target="_blank" rel="noreferrer" className="flex min-h-11 items-center px-3 font-semibold text-accent hover:underline">Voir la page</a>}
                {article && <button type="button" onClick={remove} disabled={busy} className="min-h-11 px-3 font-semibold text-live hover:underline">Supprimer</button>}
                {status === 'published' && <button type="button" onClick={() => save('unpublish')} disabled={busy} className={`${button} bg-surface-2 hover:bg-line`}>Retirer du site</button>}
                <button type="button" onClick={() => save('save')} disabled={busy || !isDirty} className={`${button} ${isOnline ? 'bg-accent text-on-accent' : 'bg-surface-2 hover:bg-line'}`}>{isOnline ? 'Enregistrer' : 'Enregistrer le brouillon'}</button>
                {status === 'draft' && <button type="button" onClick={() => save('publish')} disabled={busy} className={`${button} bg-accent text-on-accent hover:brightness-110`}>Publier</button>}
            </div>
            <p role="status" className={message ? `border-b border-line px-4 py-3 font-semibold ${message.isError ? 'text-live' : 'text-accent'}` : 'sr-only'}>{message?.text}</p>

            <div className="grid xl:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-5 p-4">
                    <div role="group" aria-label="Langue du texte" className="flex border border-line">
                        {LANGUAGES.map((l) => (
                            <button key={l.code} type="button" aria-pressed={l.code === language.code} onClick={() => setLanguage(l)} className={`min-h-11 flex-1 font-bold ${l.code === language.code ? 'bg-accent text-on-accent' : 'text-muted hover:text-ink'}`}>{l.label}</button>
                        ))}
                    </div>
                    {language.code === 'ar' && <p className="text-sm text-muted">Facultatif. Sans version arabe, l’article s’affiche en français dans l’interface arabe.</p>}
                    <Field label="Titre">{(id) => <input id={id} dir={language.dir} lang={language.code} maxLength={120} value={text.title} onChange={(e) => updateText({ title: e.target.value })} className={INPUT} />}</Field>
                    <Field label="Résumé" hint="Une phrase, affichée dans la liste et en tête de l’article.">{(id) => <textarea id={id} dir={language.dir} lang={language.code} maxLength={300} rows={2} value={text.summary} onChange={(e) => updateText({ summary: e.target.value })} className={INPUT} />}</Field>
                    <Field label="Texte" hint="Une ligne vide sépare les paragraphes. Commence une ligne par ## pour un intertitre.">{(id) => <textarea id={id} dir={language.dir} lang={language.code} maxLength={20000} rows={14} value={text.body} onChange={(e) => updateText({ body: e.target.value })} className={INPUT} />}</Field>
                    <Field label="Rubrique">{(id) => (
                        <select id={id} value={content.category} onChange={(e) => update({ category: e.target.value as NewsCategory })} className={INPUT}>
                            {NEWS_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                        </select>
                    )}</Field>
                    <Field label="Compétition liée" hint="L’article apparaît aussi sur sa page, avec ses prochains matchs.">{(id) => (
                        <select id={id} value={content.league_id ?? ''} onChange={(e) => update({ league_id: Number(e.target.value) || null, team_id: null })} className={INPUT}>
                            <option value="">Aucune</option>
                            {COMPETITIONS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    )}</Field>
                    {content.league_id !== null && (
                        <Field label="Équipe liée" hint="Les matchs proposés seront ceux de cette équipe.">{(id) => (
                            <select id={id} value={content.team_id ?? ''} onChange={(e) => update({ team_id: Number(e.target.value) || null })} className={INPUT}>
                                <option value="">Aucune</option>
                                {content.team_id !== null && !teams.some((team) => team.id === content.team_id) && <option value={content.team_id}>Équipe n° {content.team_id}</option>}
                                {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                            </select>
                        )}</Field>
                    )}
                    <Field label="Adresse de la photo" hint="Commence par https://. Vide : photo du terrain. N’utilise que des photos dont tu as les droits.">{(id) => <input id={id} type="url" maxLength={1000} value={content.image_url} onChange={(e) => update({ image_url: e.target.value })} className={INPUT} />}</Field>
                    <Field label="Crédit de la photo">{(id) => <input id={id} maxLength={120} value={content.image_credit} onChange={(e) => update({ image_credit: e.target.value })} className={INPUT} />}</Field>
                </div>

                <section aria-label="Aperçu" className="min-w-0 border-line max-xl:border-t xl:border-s">
                    <h2 className="border-b border-line px-4 py-3 text-2xl font-extrabold">Aperçu</h2>
                    <ArticleHero image={content.image_url.trim()} category={content.category} label={CATEGORY_LABELS[content.category]} title={text.title || 'Titre'} lang={language.code} dir={language.dir} meta={language.label} />
                    <div lang={language.code} dir={language.dir} className="px-4 py-8 md:px-8">
                        <p className="pb-6 text-xl font-semibold break-words">{text.summary}</p>
                        <ArticleBody body={text.body} />
                    </div>
                </section>
            </div>
        </div>
    );
};
