import { Link } from 'react-router-dom';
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
