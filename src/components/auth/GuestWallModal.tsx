import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../ui/Dialog';

interface GuestWallModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLogin?: () => void;
    onSignup?: () => void;
}

/**
 * Modale d'incitation à l'inscription pour les invités
 * S'affiche quand un guest tente d'ajouter un favori
 */
export const GuestWallModal: React.FC<GuestWallModalProps> = ({ isOpen, onClose, onLogin, onSignup }) => {
    const { t } = useTranslation();
    if (!isOpen) return null;

    return (
        <Dialog title={t('guestWall.title')} onClose={onClose}>
            <div className="flex flex-col gap-3 p-4">
                <p className="pb-2 text-muted">{t('guestWall.text')}</p>
                <button type="button" onClick={onSignup} className="min-h-12 rounded-xs bg-accent px-4 font-bold text-on-accent">{t('guestWall.signup')}</button>
                <button type="button" onClick={onLogin} className="min-h-12 rounded-xs bg-surface-2 px-4 font-bold">{t('guestWall.login')}</button>
            </div>
        </Dialog>
    );
};
