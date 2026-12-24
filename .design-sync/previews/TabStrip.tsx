import React, { useState } from 'react';
import { TabStrip } from 'funkora';
const tabs = [{ value: 'a', label: 'Classement' }, { value: 'b', label: 'Matchs' }, { value: 'c', label: 'Chat' }];
export const Onglets = () => { const [s, set] = useState('a'); return <TabStrip label="Ligue" tabs={tabs} selected={s} onSelect={set} />; };
