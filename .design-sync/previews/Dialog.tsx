import React, { useState } from 'react';
import { Dialog } from 'funkora';
export const Ouverture = () => { const [open, set] = useState(false); return <><button type="button" onClick={() => set(true)} className="min-h-12 rounded-xs bg-surface-2 px-5 font-display text-lg font-bold">Ouvrir la fenêtre</button>{open && <Dialog title="Rejoindre une ligue" onClose={() => set(false)}><p className="px-4 py-5 text-muted">Demande le code à 6 caractères au créateur de la ligue.</p></Dialog>}</>; };
