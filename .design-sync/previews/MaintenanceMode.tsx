import React from 'react';
import { MaintenanceMode } from 'funkora';

export const Default = () => <MaintenanceMode />;
export const CustomMessage = () => <MaintenanceMode message="Mise à jour du moteur de résolution des paris. Retour prévu à 18h00." />;
