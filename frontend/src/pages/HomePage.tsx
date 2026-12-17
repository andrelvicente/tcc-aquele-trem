import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { api, type HomePayload } from '../api/client'
import { BrandMark } from '../components/BrandMark'

export function HomePage() {
  const [home, setHome] = useState<HomePayload | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [depth, setDepth] = useState<'pratica' | 'cientifica'>('pratica')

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

  return (
    <>
      <section className="hero" aria-label="Apresentação">
        <div className="hero-inner">
          <div className="hero-kicker">
            <BrandMark mode="lockup" variant="on-dark" height={56} />
          </div>
          <h1 className="hero-title">Entender a terra. Decidir com dados.</h1>
          <p className="hero-lead">
            Uma comunidade aberta que aproxima ciência, tecnologia e campo para democratizar a
            inteligência agrícola brasileira.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/analise">
              Explorar dados agrícolas
            </Link>
            <Link className="button button-secondary" to="/chat">
              Perguntar à base
            </Link>
          </div>
          <p className="hero-origin">Raízes mineiras. Conhecimento para o Brasil.</p>
        </div>
      </section>

      <div className="depth-toggle" role="group" aria-label="Nível de leitura">
        <button
          type="button"
          className={depth === 'pratica' ? 'active' : undefined}
          onClick={() => setDepth('pratica')}
        >
          Visão prática
        </button>
        <button
          type="button"
          className={depth === 'cientifica' ? 'active' : undefined}
          onClick={() => setDepth('cientifica')}
        >
          Visão científica
        </button>
      </div>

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

      {depth === 'pratica' ? (
        <div className="two-col">
          <div className="panel">
            <p className="section-label">Para o campo</p>
            <h3>O que você encontra aqui</h3>
            <ul>
              <li>Compare o município com outros de perfil produtivo semelhante.</li>
              <li>Veja como a produção evoluiu no tempo e o que os modelos estimam.</li>
              <li>Pergunte em linguagem natural — os números vêm da base oficial.</li>
            </ul>
            <p className="source-line">
              <strong>Fonte:</strong> {home.source_label}. Unidade: {home.unit_of_analysis}.
            </p>
          </div>
          <div className="panel">
            <p className="section-label">Telas</p>
            <h3>Comece por aqui</h3>
            <ul>
              {home.pages.map((page) => (
                <li key={page.name}>
                  <strong>{page.name}</strong> — {page.summary}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="two-col">
          <div className="panel">
            <p className="section-label">Método</p>
            <h3>Hipóteses e arquitetura</h3>
            <ul>
              {home.hypotheses.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <ul>
              {home.architecture_notes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="panel">
            <p className="section-label">Reprodução</p>
            <h3>Stack e passos</h3>
            <ul>
              {home.stack.map((item) => (
                <li key={item.layer}>
                  <strong>{item.layer}:</strong> {item.technologies}
                </li>
              ))}
            </ul>
            <pre className="code-block">{home.reproduction_steps.join('\n')}</pre>
          </div>
        </div>
      )}
    </>
  )
}
