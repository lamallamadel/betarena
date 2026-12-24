import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Flag, Send } from 'lucide-react';
import { useChat } from '../../hooks/useChat';

interface ChatPanelProps {
    roomId: string;
    /** Chat privé d'une ligue : lisible par ses membres seulement. */
    leagueId?: string;
    /** Nom de la liste pour les lecteurs d'écran. */
    label: string;
    user: { uid: string; username: string };
}

/** Messages d'un salon (match, ligue, général), avec envoi et signalement. */
export const ChatPanel: React.FC<ChatPanelProps> = ({ roomId, leagueId, label, user }) => {
    const { t } = useTranslation();
    const { messages, sendMessage, reportMessage, usersOnline } = useChat({ roomId, leagueId, uid: user.uid, pseudo: user.username });
    const [input, setInput] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [reported, setReported] = useState<string[]>([]);

    // Suivre les nouveaux messages dans la liste, sans faire défiler la page
    const listRef = useRef<HTMLUListElement>(null);
    useEffect(() => {
        const list = listRef.current;
        if (list) list.scrollTop = list.scrollHeight;
    }, [messages]);

    const send = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;
        setError(null);
        try {
            await sendMessage(input.trim());
            setInput('');
        } catch (err) {
            setError((err as Error).message);
        }
    };

    const report = async (id: string) => {
        if (!window.confirm(t('chat.reportConfirm'))) return;
        try {
            await reportMessage(id);
            setReported((ids) => [...ids, id]);
        } catch (err) {
            setError((err as Error).message);
        }
    };

    return (
        <div>
            {!leagueId && usersOnline !== null && <p className="px-4 pt-3 text-sm text-muted">{t('chat.online', { count: usersOnline })}</p>}
            {messages.length === 0
                ? <p className="px-4 py-4 text-muted">{t('chat.empty')}</p>
                : (
                    <ul ref={listRef} tabIndex={0} aria-label={label} className="max-h-96 overflow-y-auto py-2">
                        {messages.map((message) => (
                            <li key={message.id} className="group flex min-h-9 items-start gap-2 ps-4 pe-1">
                                <p className="min-w-0 flex-1 py-1.5 break-words">
                                    <bdi className="font-semibold text-accent">{message.pseudo}</bdi>{' '}
                                    {message.isHidden ? <span className="text-muted italic">{t('chat.hidden')}</span> : <bdi>{message.content}</bdi>}
                                </p>
                                {message.userId !== user.uid && !message.isHidden && (
                                    <button
                                        type="button"
                                        onClick={() => report(message.id)}
                                        disabled={reported.includes(message.id)}
                                        aria-label={t(reported.includes(message.id) ? 'chat.reported' : 'chat.report', { name: message.pseudo })}
                                        className="grid size-9 shrink-0 place-items-center text-muted enabled:hover:text-live disabled:text-live"
                                    >
                                        <Flag size={15} />
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            {error && <p role="alert" className="px-4 pb-2 text-live">{error}</p>}
            <form onSubmit={send} className="flex border-t border-line">
                <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={280}
                    aria-label={t('chat.placeholder')}
                    placeholder={t('chat.placeholder')}
                    className="min-h-13 min-w-0 flex-1 bg-surface-2 px-4 placeholder:text-muted focus-visible:-outline-offset-2"
                />
                <button type="submit" disabled={!input.trim()} aria-label={t('chat.send')} className="grid w-14 place-items-center bg-accent text-on-accent disabled:bg-line disabled:text-muted">
                    <Send size={20} className="rtl:-scale-x-100" />
                </button>
            </form>
        </div>
    );
};
