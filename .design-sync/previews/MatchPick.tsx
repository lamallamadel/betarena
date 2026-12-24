import React, { useState } from 'react';
import { MatchPick } from 'funkora';
const Row = ({ init, ...p }: any) => { const [s, set] = useState(init); return <MatchPick {...p} selected={s} saved={!!s} onSelect={set} />; };
export const Liste = () => <div><Row time="16:00" competition="Botola Pro" home="FUS Rabat" away="MAS Fès" init="1" /><Row time="18:00" competition="Botola Pro" home="Raja CA" away="Wydad AC" init={null} /></div>;
