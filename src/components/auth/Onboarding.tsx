import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { signOut } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { LANGUAGES, setLanguage } from '../../i18n';
import { SignIn } from './SignIn';

const MIN_PSEUDO = 3;
const MAX_PSEUDO = 20;
const ERROR_KEYS = {
    'functions/not-found': 'onboarding.error.referral',
    'functions/invalid-argument': 'onboarding.error.pseudo',
} as const;

const codeOf = (error: unknown) => (error as { code?: string }).code ?? '';

/** Connexion d'abord, puis choix du pseudo pour un nouveau compte. */
export const Onboarding: React.FC = () => {
    const { t, i18n } = useTranslation();
    useDocumentTitle();
    const { user, isAnonymous, completeOnboarding } = useAuth();
    const [pseudo, setPseudo] = useState('');
    const [referral, setReferral] = useState('');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const otherLanguage = LANGUAGES.find((l) => l.code !== i18n.language) ?? LANGUAGES[0];

    const run = async (action: () => Promise<void>, onError: (err: unknown) => string) => {
        setPending(true);
        setError('');
        try {
            await action();
        } catch (err) {
            console.error('Onboarding error:', err);
            setError(onError(err));
        } finally {
            setPending(false);
        }
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (pseudo.trim().length < MIN_PSEUDO) return setError(t('onboarding.error.pseudo'));
        void run(
            () => completeOnboarding(pseudo, referral),
            (err) => t(ERROR_KEYS[codeOf(err) as keyof typeof ERROR_KEYS] ?? 'onboarding.error.other')
        );
    };
    const input = 'mt-2 min-h-12 w-full border border-line bg-app px-3 text-lg';
    return (
        <div className="grid min-h-dvh bg-surface text-ink md:grid-cols-2">
            <section data-theme="dark" className="flex flex-col justify-between gap-10 bg-[#0b5a3c] px-4 py-6 text-white md:px-10 md:py-10">
                <strong className="font-display text-4xl font-extrabold">BetArena</strong>
                <div>
                    <h1 className="max-w-xl text-5xl leading-none font-extrabold md:text-7xl">{t('onboarding.title')}</h1>
                    <p className="max-w-md pt-4 text-lg">{t('onboarding.text')}</p>
                </div>
                <p className="hidden md:block">{t('footer.tagline')}</p>
            </section>
            <main className="flex flex-col px-4 py-4 md:px-10 md:py-10">
                <button type="button" lang={otherLanguage.code} onClick={() => setLanguage(otherLanguage.code)} className="min-h-11 self-end px-3 font-semibold text-muted hover:text-ink">{otherLanguage.label}</button>
                <div className="my-auto w-full max-w-md py-4">
                    {!user || isAnonymous ? <SignIn /> : <>
                    <h2 className="text-3xl font-extrabold">{t('onboarding.create')}</h2>
                    <form onSubmit={submit} noValidate className="flex flex-col gap-5 pt-5">
                        <label className="font-semibold">
                            {t('onboarding.pseudo')}
                            <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={MAX_PSEUDO} autoComplete="nickname" aria-describedby="pseudo-aide" className={input} />
                            <span id="pseudo-aide" className="block pt-1.5 text-sm font-normal text-muted">{t('onboarding.pseudoHint')}</span>
                        </label>
                        <label className="font-semibold">
                            {t('onboarding.referral')}
                            <input dir="ltr" value={referral} onChange={(e) => setReferral(e.target.value)} autoComplete="off" autoCapitalize="characters" aria-describedby="code-aide" className={`${input} uppercase rtl:text-right`} />
                            <span id="code-aide" className="block pt-1.5 text-sm font-normal text-muted">{t('onboarding.referralHint')}</span>
                        </label>
                        {error && <p role="alert" className="font-semibold text-live">{error}</p>}
                        <button type="submit" disabled={pending || !pseudo.trim()} className="min-h-12 rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100">{t(pending ? 'common.loading' : 'onboarding.submit')}</button>
                    </form>
                    <div className="mt-8 flex flex-wrap items-center gap-x-2 border-t border-line pt-4 text-muted">
                        {user.email && <bdi className="break-all">{user.email}</bdi>}
                        <button type="button" onClick={() => signOut(auth)} className="min-h-11 font-semibold underline hover:text-ink">{t('auth.otherAccount')}</button>
                    </div>
                    </>}
                </div>
            </main>
        </div>
    );
};
