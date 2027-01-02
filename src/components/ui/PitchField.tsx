import React from 'react';

const LINE = 'border-2 border-white/45';

/** Pelouse vue de dessus avec ses lignes. Les joueurs se placent en % par-dessus. */
export const PitchField: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
    <div dir="ltr" className={`relative w-full overflow-hidden bg-[repeating-linear-gradient(180deg,#0d6644_0_12.5%,#0b5a3c_12.5%_25%)] text-white ${className}`}>
        <div aria-hidden="true" className={`absolute inset-[3%] ${LINE}`}>
            <div className="absolute inset-x-0 top-1/2 border-t-2 border-white/45" />
            <div className={`absolute top-1/2 left-1/2 aspect-square w-[28%] -translate-1/2 rounded-full ${LINE}`} />
            <div className={`absolute inset-x-[27%] -top-0.5 h-[15%] ${LINE}`} />
            <div className={`absolute inset-x-[27%] -bottom-0.5 h-[15%] ${LINE}`} />
        </div>
        {children}
    </div>
);
