import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { authErrorKey } from './authErrors';

const MIN_PASSWORD = 8;
type Mode = 'signIn' | 'signUp';

interface EmailFormProps {
    mode: Mode;
    onDone?: () => void;
}

/** E-mail et mot de passe : connexion, ou création (rattachée au compte sans identifiant s'il y en a un). */
export const EmailForm: React.FC<EmailFormProps> = ({ mode, onDone }) => {
    const { t } = useTranslation();
    const { signInWithEmail, signUpWithEmail, resetPassword } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState<{ isError: boolean; text: string } | null>(null);
    const [pending, setPending] = useState(false);
    const isSignUp = mode === 'signUp';

    const run = async (action: () => Promise<void>) => {
        setPending(true);
        setMessage(null);
        try {
            await action();
        } catch (error) {
            console.error('Auth error:', error);
            const key = authErrorKey(error);
            if (key) setMessage({ isError: true, text: t(key) });
        } finally {
            setPending(false);
        }
    };

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (isSignUp && password.length < MIN_PASSWORD) return setMessage({ isError: true, text: t('auth.error.password') });
        void run(async () => {
            await (isSignUp ? signUpWithEmail : signInWithEmail)(email.trim(), password);
            onDone?.();
        });
    };
    const reset = () => {
        if (!email.trim()) return setMessage({ isError: true, text: t('auth.resetNeedsEmail') });
        void run(async () => {
            await resetPassword(email.trim());
            setMessage({ isError: false, text: t('auth.resetSent') });
        });
    };

    const input = 'mt-2 min-h-12 w-full border border-line bg-app px-3 text-lg rtl:text-right';
    return (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            <label className="font-semibold">
                {t('auth.email')}
                <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={input} />
            </label>
            <label className="font-semibold">
                {t('auth.password')}
                <input
                    type="password"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    aria-describedby={isSignUp ? 'mot-de-passe-aide' : undefined}
                    className={input}
                />
                {isSignUp && <span id="mot-de-passe-aide" className="block pt-1.5 text-sm font-normal text-muted">{t('auth.passwordHint')}</span>}
            </label>
            {message && <p role={message.isError ? 'alert' : 'status'} className={`font-semibold ${message.isError ? 'text-live' : 'text-accent'}`}>{message.text}</p>}
            <button type="submit" disabled={pending || !email.trim() || !password} className="min-h-12 rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100">
                {t(pending ? 'common.loading' : isSignUp ? 'auth.signUp' : 'auth.signIn')}
            </button>
            {!isSignUp && <button type="button" onClick={reset} disabled={pending} className="min-h-11 self-start font-semibold text-muted underline hover:text-ink">{t('auth.forgot')}</button>}
        </form>
    );
};
