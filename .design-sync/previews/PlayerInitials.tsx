import React, { useState } from 'react';
import { PlayerInitials } from 'funkora';
export const Joueurs = () => <div style={{ display: 'flex', gap: 12, padding: 16 }}>{['Yassine', 'Salma', 'Mehdi', 'Adel'].map((n) => <PlayerInitials key={n} name={n} />)}<PlayerInitials name="Omar" avatar="🦁" /></div>;
