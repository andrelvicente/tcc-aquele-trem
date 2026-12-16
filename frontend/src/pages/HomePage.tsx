import { useEffect, useState } from 'react'

import { api, type HomePayload } from '../api/client'

export function HomePage() {
  const [home, setHome] = useState<HomePayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .home()
      .then(setHome)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Falha ao carregar início'),
      )
  }, [])

  if (error) {
    return <p className="error">{error}</p>
  }
  if (!home) {
    return <p>Carregando…</p>
  }

  const demo = new Set(home.demo_pages)

  return (
    <>
      <h2 className="page-title">{home.title}</h2>
      <p className="page-caption">{home.subtitle}</p>
      <p>{home.pitch}</p>

      <div className="metrics">
        <div className="metric">
          <span>Municípios (MG)</span>
          <strong>{home.mg_municipios}</strong>
        </div>
        <div className="metric">
          <span>Período</span>
          <strong>{home.period}</strong>
        </div>
        <div className="metric">
          <span>Culturas</span>
          <strong>{home.culturas}</strong>
        </div>
        <div className="metric">
          <span>Registros (Sudeste)</span>
          <strong>{home.sudeste_registros.toLocaleString('pt-BR')}</strong>
        </div>
      </div>

      <p>
        <strong>Fonte:</strong> {home.source_label}
        <br />
        <strong>Unidade do painel:</strong> {home.unit_of_analysis}
        <br />
        Extrato processado: {home.sudeste_municipios} municípios no Sudeste.
      </p>

      <div className="panel">
        <h3>Telas</h3>
        <ul>
          {home.pages.map((page) => (
            <li key={page.name}>
              <strong>{page.name}</strong> — {page.summary}
              {demo.has(page.name) ? ' · roteiro de demo' : ''}
            </li>
          ))}
        </ul>
      </div>

      <div className="two-col">
        <div className="panel">
          <h3>Características e resultados</h3>
          <h4>Hipóteses avaliadas</h4>
          <ul>
            {home.hypotheses.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h4>Arquitetura</h4>
          <ul>
            {home.architecture_notes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h4>Culturas</h4>
          <p>{home.crop_names.join(', ')}</p>
        </div>
        <div className="panel">
          <h3>Stack</h3>
          <ul>
            {home.stack.map((item) => (
              <li key={item.layer}>
                <strong>{item.layer}:</strong> {item.technologies}
              </li>
            ))}
          </ul>
          <h3>Reprodução local</h3>
          <pre className="code-block">{home.reproduction_steps.join('\n')}</pre>
        </div>
      </div>
    </>
  )
}
