import React, { useState } from 'react';
import { ToastNotification } from 'funkora';
const Box = ({ children }: any) => <div style={{ height: 150, position: 'relative', transform: 'translateZ(0)' }}>{children}</div>;
export const Succes = () => <Box><ToastNotification show type="success" message="Pronostic enregistré" /></Box>;
export const Erreur = () => <Box><ToastNotification show type="error" message="Le match a commencé" /></Box>;
