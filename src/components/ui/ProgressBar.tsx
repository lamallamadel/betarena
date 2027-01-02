import React from 'react';

interface ProgressBarProps {
    value: number;
    color?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ value, color = "bg-accent" }) => (
    <div className="h-2 w-full overflow-hidden bg-surface-2">
        <div className={`h-full transition-all duration-500 ${color}`} style={{ width: `${value}%` }} />
    </div>
);
