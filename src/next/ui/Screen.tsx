import React from 'react';
import { usesNextInterface } from '../interfaceChoice';
import { Card } from './Card';

/**
 * Cadre d'un écran déjà existant. Dans la nouvelle interface, son contenu tient dans une carte
 * posée sur le fond de l'app ; dans l'interface actuelle, rien ne change.
 */
export const Screen: React.FC<{ children: React.ReactNode }> = ({ children }) => (usesNextInterface()
    ? (
        <div className="flex flex-1 flex-col bg-app text-ink">
            <div className="mx-auto flex w-full max-w-[92rem] flex-1 flex-col px-3 py-3 xl:px-5 xl:py-5">
                <Card className="flex flex-1 flex-col">{children}</Card>
            </div>
        </div>
    )
    : <div className="flex flex-1 flex-col bg-surface">{children}</div>);
