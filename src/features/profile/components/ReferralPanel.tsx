import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy } from 'lucide-react';

/** Code à donner à un ami, qui le saisit à l'inscription. */
export const ReferralPanel: React.FC<{ code: string }> = ({ code }) => {
    const { t } = useTranslation();
    const [message, setMessage] = useState('');
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setMessage(t('league.codeCopied'));
        } catch {
            setMessage(t('profile.copyFailed'));
        }
    };
    return (
        <div className="border-b border-line p-4">
            <p className="pb-3 text-muted">{t('profile.referralText')}</p>
            <div className="flex items-center justify-between bg-surface-2 ps-4">
                <bdi dir="ltr" className="font-display text-3xl font-extrabold tracking-widest">{code}</bdi>
                <button type="button" onClick={copy} aria-label={t('league.copyCode')} className="grid size-15 place-items-center hover:bg-line"><Copy size={20} /></button>
            </div>
            <p role="status" className="min-h-6 pt-2 text-sm text-muted">{message}</p>
        </div>
    );
};
