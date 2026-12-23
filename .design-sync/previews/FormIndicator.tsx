import React from 'react';
import { FormIndicator } from 'funkora';

const Row = ({ team, children }: { team: string; children: React.ReactNode }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '8px 16px' }}>
    <span className="text-sm font-bold text-white">{team}</span>{children}
  </div>
);

export const InForm = () => <div className="bg-slate-900" style={{ width: 260, padding: 8 }}><Row team="Raja"><FormIndicator results={['W', 'W', 'D', 'W', 'W']} /></Row></div>;
export const Mixed = () => (
  <div className="bg-slate-900" style={{ width: 260, padding: 8 }}>
    <Row team="Wydad"><FormIndicator results={['D', 'W', 'L', 'W', 'D']} /></Row>
    <Row team="Berkane"><FormIndicator results={['L', 'W', 'D', 'D', 'W']} /></Row>
    <Row team="CAYB"><FormIndicator results={['L', 'L', 'L', 'D', 'L']} /></Row>
  </div>
);
