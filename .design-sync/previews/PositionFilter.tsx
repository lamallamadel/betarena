import React, { useState } from 'react';
import { PositionFilter } from 'funkora';
const counts = { GK: 1, DEF: 3, MID: 4, FWD: 1 };
export const Filtre = () => { const [s, set] = useState<any>('MID'); return <PositionFilter selected={s} countOf={(p) => counts[p]} onSelect={set} />; };
