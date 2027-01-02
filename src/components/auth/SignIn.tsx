import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { authErrorKey } from './authErrors';
import { EmailForm } from './EmailForm';

/** Connexion ou création de compte, avec Google ou un e-mail. */
export const SignIn: React.FC = () => {
    const { t } = useTranslation();
    const { continueWithGoogle } = useAuth();
    const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const isSignUp = mode === 'signUp';

    const google = async () => {
        setPending(true);
        setError('');
        try {
            await continueWithGoogle();
        } catch (err) {
            console.error('Google sign-in error:', err);
            const key = authErrorKey(err);
            if (key) setError(t(key));
        } finally {
            setPending(false);
        }
    };

    return (
        <>
            <h2 className="text-3xl font-extrabold">{t(isSignUp ? 'auth.signUpTitle' : 'auth.signInTitle')}</h2>
            <button type="button" onClick={google} disabled={pending} className="mt-5 min-h-12 w-full rounded-xs bg-surface-2 px-4 font-display text-lg font-bold hover:bg-line disabled:text-muted">{t('onboarding.google')}</button>
            {error && <p role="alert" className="pt-3 font-semibold text-live">{error}</p>}
            <p className="my-6 border-t border-line pt-6 text-muted">{t('auth.orEmail')}</p>
            <EmailForm key={mode} mode={mode} />
            <p className="mt-6 flex flex-wrap items-center gap-x-2 border-t border-line pt-4">
                {t(isSignUp ? 'auth.hasAccount' : 'auth.noAccount')}
                <button type="button" onClick={() => { setMode(isSignUp ? 'signIn' : 'signUp'); setError(''); }} className="min-h-11 font-bold text-accent underline">{t(isSignUp ? 'auth.signIn' : 'auth.signUp')}</button>
            </p>
        </>
    );
};
