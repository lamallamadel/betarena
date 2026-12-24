import React, { useState } from 'react';
import { NotificationsOverlay } from 'funkora';
export const Resultats = () => <div style={{ height: 300, position: 'relative', transform: 'translateZ(0)' }}><NotificationsOverlay onClose={() => {}} items={[{ id: '1', title: 'Score exact trouvé', text: 'Raja CA – Wydad AC · 2 - 1', time: '24 déc.', isGood: true }, { id: '2', title: 'Perdu', text: 'FUS Rabat – MAS Fès · FUS Rabat', time: '23 déc.' }]} /></div>;
