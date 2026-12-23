import React from 'react';
import { AvatarDisplay } from 'funkora';

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ width: 'fit-content', display: 'flex', gap: 24, alignItems: 'center', padding: 20 }}>{children}</div>
);

// `frame` takes the Tailwind border classes sold in the shop (see MOCK shop items).
export const Default = () => <Row><AvatarDisplay avatar="🦁" frame="border-slate-700" level={3} /></Row>;
export const ShopFrames = () => (
  <Row>
    <AvatarDisplay avatar="🦁" frame="border-slate-700" level={1} />
    <AvatarDisplay avatar="🦅" frame="border-emerald-500" level={4} />
    <AvatarDisplay avatar="🐺" frame="border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]" level={9} />
  </Row>
);
export const LargeWithShop = () => (
  <Row><AvatarDisplay size="w-16 h-16" avatar="🦁" frame="border-emerald-500" level={7} showShop onShopClick={() => {}} /></Row>
);
