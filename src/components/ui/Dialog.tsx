import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

interface DialogProps {
    title: string;
    onClose: () => void;
    children: React.ReactNode;
}

/**
 * Fenêtre commune : panneau du bas sur mobile, fenêtre centrée sur ordinateur.
 * <dialog> natif : focus gardé à l'intérieur et fermeture avec Échap. À monter
 * seulement quand elle est ouverte. Rendue dans <body> pour suivre le thème et le
 * sens de lecture de la page, même ouverte depuis un ancien écran resté sombre.
 */
export const Dialog: React.FC<DialogProps> = ({ title, onClose, children }) => {
    const { t } = useTranslation();
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        dialog?.showModal();
        // showModal met le focus sur « Fermer » : un formulaire désigne son champ avec data-autofocus
        dialog?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = overflow;
            dialog?.close();
        };
    }, []);

    return createPortal(
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            onCancel={(e) => { e.preventDefault(); onClose(); }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
            className="m-0 mt-auto w-full max-w-none max-h-[85dvh] bg-surface text-ink border-t-4 border-accent animate-slide-up backdrop:bg-black/70 md:m-auto md:max-w-lg"
        >
            <div className="flex max-h-[calc(85dvh-4px)] flex-col">
                <div className="flex items-center justify-between border-b border-line ps-4 pe-1.5 min-h-15">
                    <h2 id={titleId} className="text-2xl font-extrabold">{title}</h2>
                    <button type="button" onClick={onClose} aria-label={t('common.close')} className="grid size-11 place-items-center text-muted hover:text-ink">
                        <X size={22} />
                    </button>
                </div>
                <div className="overflow-y-auto pb-[env(safe-area-inset-bottom)]">{children}</div>
            </div>
        </dialog>,
        document.body
    );
};
