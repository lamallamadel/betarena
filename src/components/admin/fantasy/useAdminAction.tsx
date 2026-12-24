import { useState } from 'react';

/** Lance une action admin et garde son résultat : la fonction renvoie le message à afficher. */
export const useAdminAction = () => {
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
    const run = async (action: () => Promise<string | void>) => {
        setBusy(true);
        setMessage(null);
        try {
            const text = await action();
            if (text) setMessage({ text, isError: false });
        } catch (err) {
            console.error('[Admin] Fantasy error:', err);
            setMessage({ text: `Échec : ${(err as Error).message}`, isError: true });
        } finally {
            setBusy(false);
        }
    };
    const feedback = message && <p role={message.isError ? 'alert' : 'status'} className={`border-b border-line p-4 font-semibold ${message.isError ? 'text-live' : 'text-accent'}`}>{message.text}</p>;
    return { busy, run, feedback };
};
