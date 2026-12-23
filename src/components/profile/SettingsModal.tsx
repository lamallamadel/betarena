import React from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, LayoutDashboard, Database, RefreshCw, LogOut, Link2, CheckCircle2, type LucideIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { doc, deleteDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { db, auth, APP_ID } from '../../config/firebase';
import { Dialog } from '../ui/Dialog';
import { setTheme, useTheme } from '../../hooks/useTheme';
import { LANGUAGES, setLanguage } from '../../i18n';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    userUid: string;
    isDebugMode: boolean;
    onToggleDebug: () => void;
}

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <section className="border-b border-line last:border-b-0">
        <h3 className="px-4 pt-5 pb-1 text-lg font-bold text-muted">{title}</h3>
        {children}
    </section>
);

const Row: React.FC<{ icon: LucideIcon; label: string; hint?: string; danger?: boolean; onClick?: () => void; children?: React.ReactNode }> = ({ icon: Icon, label, hint, danger, onClick, children }) => {
    const className = `flex w-full min-h-14 items-center gap-4 px-4 py-2.5 text-start ${danger ? 'text-live' : ''} ${onClick ? 'hover:bg-surface-2' : ''}`;
    const content = (
        <>
            <Icon size={20} className={danger ? '' : 'text-muted'} />
            <span className="flex-1">
                <span className="block font-semibold">{label}</span>
                {hint && <span className="block text-sm text-muted">{hint}</span>}
            </span>
            {children}
        </>
    );
    return onClick ? <button type="button" onClick={onClick} className={className}>{content}</button> : <div className={className}>{content}</div>;
};

/** Choix entre quelques valeurs, affichées côte à côte. */
const Choice = <T extends string>({ label, value, options, onChange }: { label: string; value: string; options: readonly { code: T; label: string }[]; onChange: (value: T) => void }) => (
    <div role="group" aria-label={label} className="flex items-center gap-4 px-4 py-2">
        <span className="flex-1 font-semibold">{label}</span>
        <div className="flex gap-px bg-line p-px">
            {options.map((option) => (
                <button
                    key={option.code}
                    type="button"
                    aria-pressed={value === option.code}
                    onClick={() => onChange(option.code)}
                    className={`min-h-11 min-w-20 px-3 font-semibold ${value === option.code ? 'bg-accent text-on-accent' : 'bg-surface text-muted hover:text-ink'}`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    </div>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
    isOpen, 
    onClose, 
    userUid,
    isDebugMode,
    onToggleDebug
}) => {
    const { t, i18n } = useTranslation();
    const theme = useTheme();
    const { isAnonymous, continueWithGoogle } = useAuth();
    if (!isOpen) return null;

    const handleLinkGoogle = async () => {
        try {
            const result = await continueWithGoogle();
            alert(t(result === 'linked' ? 'settings.linkDone' : 'settings.linkSwitched'));
            if (result === 'switched') window.location.reload();
        } catch (e) {
            const code = (e as { code?: string }).code;
            if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
                alert(t('settings.linkFailed', { reason: (e as Error).message }));
            }
        }
    };

    const handleDeleteProfile = async () => {
        if (window.confirm(t('settings.deleteConfirm'))) {
            try {
                const userRef = doc(db, 'artifacts', APP_ID, 'users', userUid, 'data', 'profile');
                await deleteDoc(userRef);
                await signOut(auth);
                window.location.reload();
            } catch (e) {
                console.error("Erreur lors de la suppression du profil:", e);
                alert(t('settings.deleteFailed'));
            }
        }
    };

    // Auth anonyme : se déconnecter abandonne ce compte (pas d'identifiant pour y revenir).
    const handleLogout = async () => {
        const message = t(isAnonymous ? 'settings.logoutConfirmAnonymous' : 'settings.logoutConfirmGoogle');
        if (window.confirm(message)) {
            try {
                await signOut(auth);
                window.location.reload();
            } catch (e) {
                console.error("Erreur lors de la déconnexion:", e);
                alert(t('settings.logoutFailed'));
            }
        }
    };

    const handleOpenAdminPanel = () => {
        // Redirige vers la racine avec ?admin=true
        const url = new URL(window.location.origin);
        url.searchParams.set('admin', 'true');
        window.location.href = url.toString();
    };

    return (
        <Dialog title={t('settings.title')} onClose={onClose}>
            <Section title={t('settings.display')}>
                <Choice
                    label={t('theme.label')}
                    value={theme}
                    options={[{ code: 'dark', label: t('theme.dark') }, { code: 'light', label: t('theme.light') }]}
                    onChange={setTheme}
                />
                <Choice label={t('language.label')} value={i18n.language} options={LANGUAGES} onChange={setLanguage} />
            </Section>

            <Section title={t('settings.account')}>
                {isAnonymous
                    ? <Row icon={Link2} label={t('settings.linkGoogle')} hint={t('settings.linkGoogleHint')} onClick={handleLinkGoogle} />
                    : <Row icon={CheckCircle2} label={t('settings.linked')} hint={t('settings.linkedHint')} />}
                <Row icon={LogOut} label={t('settings.logout')} hint={t(isAnonymous ? 'settings.logoutHintAnonymous' : 'settings.logoutHintGoogle')} onClick={handleLogout} />
                <Row icon={Trash2} danger label={t('settings.delete')} hint={t('settings.deleteHint')} onClick={handleDeleteProfile} />
            </Section>

            <Section title={t('settings.test')}>
                <Row icon={Database} label={t('settings.simulator')} hint={t('settings.simulatorHint')}>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={isDebugMode}
                        aria-label={t('settings.simulator')}
                        onClick={onToggleDebug}
                        className={`flex h-7 w-12 items-center rounded-full p-1 ${isDebugMode ? 'justify-end bg-accent' : 'justify-start bg-line'}`}
                    >
                        <span className="size-5 rounded-full bg-white" />
                    </button>
                </Row>
                <Row icon={LayoutDashboard} label={t('settings.admin')} hint={t('settings.adminHint')} onClick={handleOpenAdminPanel} />
                <Row icon={RefreshCw} label={t('settings.reload')} onClick={() => window.location.reload()} />
            </Section>
        </Dialog>
    );
};
