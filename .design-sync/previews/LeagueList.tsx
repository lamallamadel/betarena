import React, { useState } from 'react';
import { LeagueList } from 'funkora';
import { league } from './_data';
export const Detaillee = () => <LeagueList detailed leagues={[league, { ...league, id: 'l2', name: 'Famille' }]} userId="u3" />;
