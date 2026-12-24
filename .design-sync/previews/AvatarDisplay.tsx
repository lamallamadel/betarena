import React, { useState } from 'react';
import { AvatarDisplay } from 'funkora';
export const Cadres = () => <div style={{ display: 'flex', gap: 24, padding: 16 }}><AvatarDisplay avatar="🦁" frame="border-line" level={1} /><AvatarDisplay avatar="🦁" frame="border-emerald-500" level={4} size="w-16 h-16" /></div>;
