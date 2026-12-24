import React, { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../components/ui/Dialog';
import { PATHS } from '../../../routes/paths';
import { createLeague, joinLeague, leagueErrorKey } from '../leagueActions';

const FORMS = {
    create: { submit: createLeague, title: 'league.create', label: 'league.name', hint: 'league.nameHint', maxLength: 30, minLength: 3 },
    join: { submit: joinLeague, title: 'league.join', label: 'league.code', hint: 'league.codeHint', maxLength: 6, minLength: 6 },
} as const;

interface LeagueDialogProps {
    kind: keyof typeof FORMS;
    initialValue?: string;
    onClose: () => void;
}

const LeagueDialog: React.FC<LeagueDialogProps> = ({ kind, initialValue = '', onClose }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const form = FORMS[kind];
    const [value, setValue] = useState(initialValue);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const id = useId();
    const isReady = value.trim().length >= form.minLength;

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isReady || busy) return;
        setBusy(true);
        setError(null);
        try {
            const leagueId = await form.submit(value.trim());
            onClose();
            navigate(PATHS.league(leagueId));
        } catch (err) {
            console.error('League error:', err);
            setError(t(leagueErrorKey(err)));
            setBusy(false);
        }
    };

    return (
        <Dialog title={t(form.title)} onClose={onClose}>
            <form onSubmit={submit} className="flex flex-col gap-2 p-4">
                <label htmlFor={id} className="font-semibold">{t(form.label)}</label>
                <input
                    id={id}
                    data-autofocus
                    autoComplete="off"
                    value={value}
                    dir={kind === 'join' ? 'ltr' : 'auto'}
                    maxLength={form.maxLength}
                    onChange={(e) => setValue(kind === 'join' ? e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') : e.target.value)}
                    aria-describedby={`${id}-hint`}
                    aria-invalid={error !== null}
                    className={`min-h-13 border border-line bg-surface-2 px-4 ${kind === 'join' ? 'font-display text-3xl font-extrabold tracking-widest' : 'text-lg'}`}
                />
                <p id={`${id}-hint`} className="text-muted">{t(form.hint)}</p>
                {error && <p role="alert" className="font-semibold text-live">{error}</p>}
                <button type="submit" disabled={!isReady || busy} className="mt-2 min-h-13 rounded-xs bg-accent px-5 font-display text-lg font-bold text-on-accent disabled:bg-line disabled:text-muted">
                    {t(busy ? 'common.loading' : form.title)}
                </button>
            </form>
        </Dialog>
    );
};

/** Boutons « Créer » et « Rejoindre ». `inviteCode` (lien reçu) ouvre directement « Rejoindre ». */
export const LeagueForms: React.FC<{ inviteCode?: string | null; onInviteClosed?: () => void }> = ({ inviteCode, onInviteClosed }) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState<keyof typeof FORMS | null>(inviteCode ? 'join' : null);
    const button = 'min-h-12 flex-1 rounded-xs px-4 font-display text-lg font-bold';
    return (
        <div className="flex gap-0.5 p-4">
            <button type="button" onClick={() => setOpen('create')} className={`${button} bg-accent text-on-accent hover:brightness-110`}>{t('league.createShort')}</button>
            <button type="button" onClick={() => setOpen('join')} className={`${button} bg-surface-2 hover:bg-line`}>{t('league.joinShort')}</button>
            {open && (
                <LeagueDialog
                    key={open}
                    kind={open}
                    initialValue={open === 'join' ? inviteCode?.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : ''}
                    onClose={() => { setOpen(null); onInviteClosed?.(); }}
                />
            )}
        </div>
    );
};
