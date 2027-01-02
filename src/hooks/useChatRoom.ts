import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from './useChat';

export interface ChatRoomProps {
    roomId: string;
    /** Chat privé d'une ligue : lisible par ses membres seulement. */
    leagueId?: string;
    /** Nom de la liste pour les lecteurs d'écran. */
    label: string;
    user: { uid: string; username: string };
}

/** Saisie, envoi et signalement dans un salon, communs aux deux présentations du chat. */
export const useChatRoom = ({ roomId, leagueId, user }: Omit<ChatRoomProps, 'label'>) => {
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

    return { messages, usersOnline, input, setInput, error, reported, listRef, send, report };
};
