import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react';

interface ToastNotificationProps {
    message: string;
    show: boolean;
    type?: 'success' | 'warning' | 'error' | 'info';
}

const STYLES = {
    success: { icon: CheckCircle, color: 'text-accent', border: 'border-accent' },
    warning: { icon: AlertTriangle, color: 'text-gold', border: 'border-gold' },
    error: { icon: XCircle, color: 'text-live', border: 'border-live' },
    info: { icon: Info, color: 'text-ink', border: 'border-ink' },
};

/** Message bref sous la barre du haut, annoncé aux lecteurs d'écran. */
export const ToastNotification: React.FC<ToastNotificationProps> = ({ message, show, type = 'success' }) => {
    const { icon: Icon, color, border } = STYLES[type];
    return (
        <div role={type === 'error' ? 'alert' : 'status'} className="pointer-events-none fixed inset-x-0 top-20 z-[200] mx-auto w-full max-w-md px-4">
            {show && (
                <div data-theme="dark" className={`flex min-h-14 animate-slide-up items-center gap-3 border-s-4 bg-surface-2 px-4 py-3 text-ink shadow-xl ${border}`}>
                    <Icon size={20} aria-hidden="true" className={`shrink-0 ${color}`} />
                    <p className="flex-1 font-semibold">{message}</p>
                </div>
            )}
        </div>
    );
};
