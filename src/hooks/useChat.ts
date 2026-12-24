import { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot, addDoc, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, APP_ID, functions } from '../config/firebase';
import i18n from '../i18n';

// RG-D01 : Auto-Modération (Liste basique à étendre)
const BLACKLIST = ['merde', 'arnaque', 'connard', 'salaud', 'escroc'];
// RG-D01 : Max 280 caractères par message
const MAX_MESSAGE_LENGTH = 280;
const MAX_MESSAGES = 50;
// RG-D03 : anti-flood
const MIN_DELAY_MS = 2000;

export interface ChatMessage {
    id: string;
    userId: string;
    pseudo: string;
    content: string;
    timestamp: number;
    isHidden?: boolean;
}

interface ChatOptions {
    roomId: string;
    /** Chat d'une ligue privée : messages rangés dans la ligue, sans liste de présence publique. */
    leagueId?: string;
    uid: string;
    pseudo: string;
}

const messagesRef = (leagueId?: string) => (leagueId
    ? collection(db, 'artifacts', APP_ID, 'private_leagues', leagueId, 'messages')
    : collection(db, 'artifacts', APP_ID, 'public', 'data', 'messages'));
const presenceRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'presence');

export const useChat = ({ roomId, leagueId, uid, pseudo }: ChatOptions) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [usersOnline, setUsersOnline] = useState(0);
    const lastMessageTimeRef = useRef(0);
    const isPrivate = leagueId !== undefined;

    // Présence dans le salon
    useEffect(() => {
        if (isPrivate) return;
        const ownPresence = doc(presenceRef(), `${roomId}_${uid}`);
        setDoc(ownPresence, { roomId, odId: uid, pseudo, timestamp: serverTimestamp() })
            .catch((error) => console.error('Error setting presence:', error));
        return () => { deleteDoc(ownPresence).catch(() => { }); };
    }, [roomId, uid, pseudo, isPrivate]);

    useEffect(() => {
        if (isPrivate) return;
        return onSnapshot(query(presenceRef(), where('roomId', '==', roomId)), (snapshot) => setUsersOnline(snapshot.size),
            (error) => console.error('Error listening to presence:', error));
    }, [roomId, isPrivate]);

    useEffect(() => {
        const latest = [orderBy('timestamp', 'desc'), limit(MAX_MESSAGES)];
        const q = leagueId ? query(messagesRef(leagueId), ...latest) : query(messagesRef(), where('roomId', '==', roomId), ...latest);
        return onSnapshot(q, (snapshot) => {
            setMessages(snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as ChatMessage).reverse());
        }, (error) => console.error('Error listening to messages:', error));
    }, [roomId, leagueId]);

    const sendMessage = async (content: string) => {
        const now = Date.now();
        if (now - lastMessageTimeRef.current < MIN_DELAY_MS) throw new Error(i18n.t('chat.tooFast'));
        if (content.length > MAX_MESSAGE_LENGTH) throw new Error(i18n.t('chat.tooLong', { max: MAX_MESSAGE_LENGTH }));
        if (BLACKLIST.some((word) => content.toLowerCase().includes(word))) throw new Error(i18n.t('chat.blocked'));

        lastMessageTimeRef.current = now;
        await addDoc(messagesRef(leagueId), {
            roomId,
            userId: uid, // exigé par firestore.rules, comme le pseudo du profil
            pseudo,
            type: 'TEXT',
            content,
            timestamp: now,
            isReported: false,
            reportCount: 0,
        });
    };

    // RG-D02 : le serveur compte un signalement par joueur et masque le message au 3e
    const reportMessage = async (messageId: string) => {
        await httpsCallable(functions, 'reportMessage')({ messageId, ...(leagueId ? { leagueId } : {}) });
    };

    return { messages, sendMessage, reportMessage, usersOnline };
};
