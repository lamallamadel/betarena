import React, { useState } from 'react';
import { UnderlineTabs } from 'funkora';
const tabs = [{ value: 'h', label: 'Hier' }, { value: 'a', label: 'Aujourd’hui' }, { value: 'd', label: 'Demain' }, { value: 's', label: 'sam. 26' }];
export const Jours = () => { const [s, set] = useState('a'); return <UnderlineTabs label="Jours" tabs={tabs} selected={s} onSelect={set} />; };
