import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

export interface NotificationItem {
    id: string;
    title: React.ReactNode;
    text: React.ReactNode;
    time: string;
    /** Bonne nouvelle : titre en couleur. */
    isGood?: boolean;
    onOpen?: () => void;
}

interface NotificationsOverlayProps {
    items?: NotificationItem[];
    onClose: () => void;
}

/** Panneau de la cloche : derniers résultats du joueur. */
export const NotificationsOverlay: React.FC<NotificationsOverlayProps> = ({ items = [], onClose }) => {
    const { t } = useTranslation();
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <section aria-label={t('header.notifications')} className="fixed inset-x-0 top-[var(--bar-top)] z-[100] max-h-[70dvh] overflow-y-auto border-b border-line bg-surface text-ink shadow-xl md:start-auto md:end-0 md:w-96 md:border-s">
            <div className="flex min-h-14 items-center justify-between border-b border-line ps-4 pe-1">
                <h2 className="text-2xl font-extrabold">{t('header.notifications')}</h2>
                <button type="button" onClick={onClose} aria-label={t('common.close')} className="grid size-11 place-items-center text-muted hover:text-ink"><X size={20} /></button>
            </div>
            {items.length === 0 && <p className="px-4 py-6 text-muted">{t('notifications.empty')}</p>}
            <ul className="divide-y divide-line">
                {items.map(({ id, title, text, time, isGood, onOpen }) => (
                    <li key={id}>
                        <button type="button" onClick={onOpen} className="w-full px-4 py-3 text-start hover:bg-surface-2">
                            <span className="flex justify-between gap-3"><span className={`font-bold ${isGood ? 'text-accent' : ''}`}>{title}</span><span className="shrink-0 text-sm text-muted">{time}</span></span>
                            <span className="block text-muted">{text}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
};
