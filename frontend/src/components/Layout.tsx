import { NavLink, Outlet } from 'react-router-dom'

import { BrandMark } from './BrandMark'

const links = [
  { to: '/', label: 'Início' },
  { to: '/mapa-clusters', label: 'Dashboard' },
  { to: '/analise', label: 'Análise Municipal' },
  { to: '/clusters', label: 'Clusters' },
  { to: '/chat', label: 'Chat' },
  { to: '/mapa', label: 'Mapa de Calor' },
]

export function Layout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" end className="sidebar-brand" aria-label="Aquele Trem — início">
          <BrandMark mode="lockup" variant="on-dark" height={44} />
        </NavLink>
        <nav aria-label="Principal">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <p className="sidebar-foot">
          Entender a terra.
          <br />
          Decidir com dados.
        </p>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
