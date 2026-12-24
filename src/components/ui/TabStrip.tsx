import { useEffect, useRef } from 'react';

interface TabStripProps<T extends string> {
    label: string;
    tabs: { value: T; label: string }[];
    selected: T;
    onSelect: (value: T) => void;
}

/** Onglets pleine largeur, le choisi souligné d'un trait neutre (le vert est réservé à l'action). Défilent sur mobile. */
export const TabStrip = <T extends string>({ label, tabs, selected, onSelect }: TabStripProps<T>) => {
    const ref = useRef<HTMLDivElement>(null);
    // Sur mobile, l'onglet choisi peut être hors de l'écran
    useEffect(() => {
        const strip = ref.current;
        const tab = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
        if (!strip || !tab) return;
        const [outer, inner] = [strip.getBoundingClientRect(), tab.getBoundingClientRect()];
        if (inner.right > outer.right) strip.scrollLeft += inner.right - outer.right;
        else if (inner.left < outer.left) strip.scrollLeft += inner.left - outer.left;
    }, [selected]);
    return (
    <div ref={ref} role="group" aria-label={label} className="flex overflow-x-auto border-b border-line no-scrollbar">
        {tabs.map((tab) => (
            <button
                key={tab.value}
                type="button"
                aria-pressed={tab.value === selected}
                onClick={() => onSelect(tab.value)}
                className={`min-h-13 border-e border-line px-4 font-display text-lg font-bold whitespace-nowrap max-sm:grow sm:px-6 ${tab.value === selected ? 'text-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'text-muted hover:bg-surface-2 hover:text-ink'}`}
            >
                <bdi>{tab.label}</bdi>
            </button>
        ))}
    </div>
    );
};
