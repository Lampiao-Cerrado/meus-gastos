import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { useUI } from '../context/UIContext';
import { useData } from '../context/DataContext';
import { GastoSheet } from '../sheets/GastoSheet';
import { Icon, type IconName } from './Icon';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Início', icon: 'home' },
  { to: '/cartoes', label: 'Cartões', icon: 'card' },
  { to: '/pessoas', label: 'Pessoas', icon: 'users' },
  { to: '/futuros', label: 'Futuros', icon: 'calendar' },
];

export function Layout() {
  const { openSheet, closeSheet } = useUI();
  const { ready } = useData();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  useEffect(() => { closeSheet(); main.current?.scrollTo(0, 0); }, [pathname, closeSheet]);

  const tab = (t: typeof TABS[number]) => (
    <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => `tab ${isActive ? 'on' : ''}`}>
      <Icon name={t.icon} /><small>{t.label}</small>
    </NavLink>
  );

  return (
    <>
      <main ref={main} className="screen" key={pathname}>
        {ready ? <Outlet /> : <div className="empty" style={{ paddingTop: 120 }}><span className="spin dark" /></div>}
      </main>
      <nav className="tabbar">
        {TABS.slice(0, 2).map(tab)}
        <button className="tab tab-fab" aria-label="Novo gasto" onClick={() => openSheet(<GastoSheet />, { tall: true })}>
          <span className="fab"><Icon name="plus" /></span><small>Gasto</small>
        </button>
        {TABS.slice(2).map(tab)}
      </nav>
    </>
  );
}
