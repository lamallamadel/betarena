import React, { useState } from 'react';
import { TeamChoice } from 'funkora';
export const Choix = () => { const [s, set] = useState<any>('1'); return <div style={{ padding: 16 }}><TeamChoice home="Raja CA" away="Wydad AC" selected={s} onSelect={set} /></div>; };
