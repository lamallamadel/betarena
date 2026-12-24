import React, { useId } from 'react';

export const INPUT = 'min-h-11 w-full border border-line bg-surface-2 px-3 text-base';
export const PRIMARY = 'min-h-11 rounded-xs bg-accent px-5 font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100';
export const SECONDARY = 'min-h-11 rounded-xs bg-surface-2 px-4 font-semibold hover:bg-line disabled:text-muted';

export const Field: React.FC<{ label: string; className?: string; children: (id: string) => React.ReactNode }> = ({ label, className = '', children }) => {
    const id = useId();
    return <div className={`flex flex-col gap-1.5 ${className}`}><label htmlFor={id} className="font-semibold">{label}</label>{children(id)}</div>;
};
