import React from 'react';
import { TeamLogo } from 'funkora';

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-900" style={{ width: 'fit-content', display: 'flex', gap: 20, alignItems: 'center', padding: 20 }}>{children}</div>
);

// Mock data uses emoji; API-Football data passes an https:// logo URL (rendered as <img>).
export const Sizes = () => (
  <Row>
    <TeamLogo src="🟢" alt="Raja CA" size="sm" />
    <TeamLogo src="🟢" alt="Raja CA" size="md" />
    <TeamLogo src="🟢" alt="Raja CA" size="lg" />
    <TeamLogo src="🟢" alt="Raja CA" size="xl" />
  </Row>
);
export const Clubs = () => (
  <Row>
    <TeamLogo src="🟢" alt="Raja CA" size="lg" />
    <TeamLogo src="🔴" alt="Wydad AC" size="lg" />
    <TeamLogo src="⚫" alt="AS FAR" size="lg" />
    <TeamLogo src="🟠" alt="RS Berkane" size="lg" />
  </Row>
);
