import React from 'react';
import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { PATHS } from '../../../routes/paths';
import { pitchPlaces, type Players } from '../team';
import type { StarterPack } from '../types';
import { PackSpending } from './PackSpending';

/** Un pack : sa formation en petit, et où va son budget. Une ligne sur mobile, une colonne sur grand écran. */
export const PackRow: React.FC<{ pack: StarterPack; players: Players }> = ({ pack, players }) => (
    <li className="border-b border-line xl:border-e">
        <Link to={PATHS.fantasyPack(pack.id)} className="flex h-full gap-3.5 px-4 py-3.5 hover:bg-surface-2 xl:flex-col">
            <span aria-hidden="true" dir="ltr" className="relative h-23 w-16.5 shrink-0 border border-white/45 bg-[#0b5a3c] xl:h-53 xl:w-full">
                <span className="absolute inset-x-0 top-1/2 border-t border-white/45" />
                {pitchPlaces(pack.formation).map(({ slot, x, y }) => <span key={slot} className="absolute size-2 -translate-1/2 rounded-full bg-white xl:size-4" style={{ left: `${x}%`, top: `${y}%` }} />)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center justify-between gap-2">
                    <strong className="font-display text-2xl leading-7 font-extrabold"><bdi>{pack.name}</bdi></strong>
                    <span className="flex shrink-0 items-center gap-1 font-display text-xl font-bold"><bdi dir="ltr">{pack.formation}</bdi><ChevronRight size={20} aria-hidden="true" className="text-muted xl:hidden rtl:-scale-x-100" /></span>
                </span>
                <span className="text-sm text-muted"><bdi>{pack.style}</bdi></span>
                <PackSpending ids={pack.ids} players={players} className="mt-auto pt-2" />
            </span>
        </Link>
    </li>
);
