import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCoins } from '../../hooks/useCoins';
import { Dialog } from './Dialog';

interface PurchaseDialogProps {
    title: string;
    price: number;
    /** Pièces du joueur avant l'achat. */
    balance: number;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
    /** Phrase à afficher quand le serveur refuse. */
    errorText: (error: unknown) => string;
    onClose: () => void;
    children?: React.ReactNode;
}

/** Confirmation avant toute dépense de pièces : prix, solde restant, refus éventuel. */
export const PurchaseDialog: React.FC<PurchaseDialogProps> = ({ title, price, balance, confirmLabel, onConfirm, errorText, onClose, children }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const isAffordable = balance >= price;

    const confirm = async () => {
        setPending(true);
        setError('');
        try {
            await onConfirm();
        } catch (err) {
            console.error('Purchase error:', err);
            setError(errorText(err));
            setPending(false);
        }
    };

    return (
        <Dialog title={title} onClose={onClose}>
            <div className="p-4">
                {children}
                <dl className="divide-y divide-line border-y border-line [&>div]:flex [&>div]:min-h-12 [&>div]:items-center [&>div]:justify-between">
                    <div><dt>{t('purchase.price')}</dt><dd className="font-bold">{coins(price)}</dd></div>
                    <div><dt>{t('purchase.balance')}</dt><dd className="font-bold">{coins(balance)}</dd></div>
                    {isAffordable && <div><dt>{t('purchase.after')}</dt><dd className="font-bold">{coins(balance - price)}</dd></div>}
                </dl>
                {(error || !isAffordable) && <p role="alert" className="pt-4 font-semibold text-live">{error || t('purchase.notEnough')}</p>}
                <button
                    type="button" onClick={confirm} disabled={pending || !isAffordable}
                    className="mt-4 min-h-12 w-full rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
                >
                    {pending ? t('purchase.pending') : confirmLabel}
                </button>
            </div>
        </Dialog>
    );
};
