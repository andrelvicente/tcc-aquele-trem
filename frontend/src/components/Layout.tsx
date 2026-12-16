import { NavLink, Outlet } from 'react-router-dom'

const links = [
  { to: '/', label: 'Início' },
  { to: '/mapa-clusters', label: 'Dashboard' },
  { to: '/analise', label: 'Análise Municipal' },
  { to: '/clusters', label: 'Clusters' },
  { to: '/chat', label: 'Chat RAG' },
  { to: '/mapa', label: 'Mapa de Calor' },
]

export function Layout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1>Aquele Trem</h1>
        <nav>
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
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
