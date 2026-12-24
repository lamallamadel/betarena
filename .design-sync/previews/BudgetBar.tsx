import React from 'react';
import { BudgetBar, Button } from 'funkora';
export const Incomplete = () => <BudgetBar rest={28.5} count={10}><Button fullWidth>Ajouter 5 joueurs</Button></BudgetBar>;
export const Complete = () => <BudgetBar rest={3.5} count={15}><Button fullWidth>Enregistrer</Button></BudgetBar>;
