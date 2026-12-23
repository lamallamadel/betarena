interface TabStripProps<T extends string> {
    label: string;
    tabs: { value: T; label: string }[];
    selected: T;
    onSelect: (value: T) => void;
}

/** Onglets pleine largeur séparés par des lignes ; défilent sur mobile. */
export const TabStrip = <T extends string>({ label, tabs, selected, onSelect }: TabStripProps<T>) => (
    <div role="group" aria-label={label} className="flex overflow-x-auto border-b border-line no-scrollbar">
        {tabs.map((tab) => (
            <button
                key={tab.value}
                type="button"
                aria-pressed={tab.value === selected}
                onClick={() => onSelect(tab.value)}
                className={`min-h-13 border-e border-line px-4 font-display text-lg font-bold whitespace-nowrap max-sm:grow sm:px-6 ${tab.value === selected ? 'bg-accent text-on-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'}`}
            >
                <bdi>{tab.label}</bdi>
            </button>
        ))}
    </div>
);
