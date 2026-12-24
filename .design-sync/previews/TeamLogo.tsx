import React, { useState } from 'react';
import { TeamLogo } from 'funkora';
export const Tailles = () => <div style={{ display: 'flex', gap: 20, alignItems: 'center', padding: 16 }}>{(['sm', 'md', 'lg', 'xl'] as const).map((s) => <TeamLogo key={s} src="🟢" size={s} />)}</div>;
