import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../components/ui/Dialog';
import { useCoins } from '../../../hooks/useCoins';
import type { Card } from '../../../types/types';
import { listCard, marketErrorKey, netForSeller } from '../marketActions';

/** Mise en vente d'une carte, avec ce que le vendeur touchera après la taxe. */
export const SellDialog: React.FC<{ card: Card; onSold: () => void; onClose: () => void }> = ({ card, onSold, onClose }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const [price, setPrice] = useState(String(card.player.base_value || 100));
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const amount = Number(price);
    const isValid = Number.isInteger(amount) && amount > 0;

    const sell = async (e: React.FormEvent) => {
        e.preventDefault();
        setPending(true);
        setError('');
        try {
            await listCard(card.id, amount);
            onSold();
        } catch (err) {
            console.error('Sell error:', err);
            setError(t(marketErrorKey(err)));
            setPending(false);
        }
    };

    return (
        <Dialog title={t('market.sellTitle', { name: card.player.name })} onClose={onClose}>
            <form onSubmit={sell} className="p-4">
                <label className="block font-semibold">
                    {t('market.sellPrice')}
                    <input
                        data-autofocus type="number" inputMode="numeric" min={1} step={1} value={price} onChange={(e) => setPrice(e.target.value)}
                        className="mt-2 min-h-12 w-full border border-line bg-app px-3 text-lg"
                    />
                </label>
                <p className="pt-3 text-muted">{isValid ? t('market.sellNet', { amount: coins(netForSeller(amount)) }) : t('market.sellInvalid')}</p>
                {error && <p role="alert" className="pt-3 font-semibold text-live">{error}</p>}
                <button
                    type="submit" disabled={!isValid || pending}
                    className="mt-4 min-h-12 w-full rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
                >
                    {t(pending ? 'purchase.pending' : 'market.sellConfirm')}
                </button>
            </form>
        </Dialog>
    );
};
