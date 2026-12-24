import React, { useState } from 'react';
import { ScorePicker } from 'funkora';
export const Score = () => { const [s, set] = useState({ h: 2, a: 1 }); return <div style={{ padding: 16 }}><ScorePicker home="Raja CA" away="Wydad AC" score={s} onChange={set} /></div>; };
