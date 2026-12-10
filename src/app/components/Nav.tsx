import { Link, NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';

export function Nav({ children }: { children?: ReactNode }) {
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="wordmark" aria-label="Iwe home">
          Iwe<span className="wordmark-dot">.</span>
        </Link>
        <nav className="nav-actions" aria-label="Main">
          {children}
        </nav>
      </div>
    </header>
  );
}

export function CircleTabs({ circleId }: { circleId: string }) {
  const items = [
    { to: `/c/${circleId}`, label: 'Book', end: true },
    { to: `/c/${circleId}/tray`, label: 'Tray' },
    { to: `/c/${circleId}/members`, label: 'Members' },
    { to: `/c/${circleId}/verify`, label: 'Verify' },
  ];
  return (
    <nav className="tabs" aria-label="Book sections">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `tab mono${isActive ? ' tab--active' : ''}`}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
