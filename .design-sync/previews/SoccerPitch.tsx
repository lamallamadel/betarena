import React, { useState } from 'react';
import { SoccerPitch } from 'funkora';
import { starters } from './_data';
export const Domicile = () => <SoccerPitch starters={starters} isHome />;
