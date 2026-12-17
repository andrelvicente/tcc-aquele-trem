import { useEffect, useState, type FormEvent } from 'react'

import { api, type ChatResponse, type ChatStatus } from '../api/client'
import { DataTable } from '../components/DataTable'

type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  intent?: Record<string, unknown> | null
  facts?: Record<string, unknown>[] | null
  sugestoes?: string[]
  log_id?: number | null
}

function periodLabel(intent: Record<string, unknown> | null | undefined): string {
  if (!intent) {
    return '—'
  }
  const inicio = intent.ano_inicio
  const fim = intent.ano_fim
  const ano = intent.ano
  if (typeof inicio === 'number' && typeof fim === 'number') {
    return `${inicio}–${fim}`
  }
  if (typeof ano === 'number') {
    return String(ano)
  }
  return '—'
}

function suggestionPrompt(suggestion: string, intent: Record<string, unknown> | null | undefined) {
  if (suggestion.includes('?')) {
    return suggestion
  }
  const culturas = intent?.cultura_slugs
  const cultura =
    Array.isArray(culturas) && culturas.length ? String(culturas[0]) : 'soja'
  const ano = intent?.ano
  const anoTxt = typeof ano === 'number' ? ` em ${ano}` : ''
  return `produção de ${cultura} em ${suggestion}${anoTxt}`
}

export function ChatPage() {
  const [status, setStatus] = useState<ChatStatus | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [question, setQuestion] = useState('')
  const [previousIntent, setPreviousIntent] = useState<Record<string, unknown> | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.chatStatus().then(setStatus).catch(() => {
      setStatus({
        configured: false,
        provider_label: 'Indisponível',
        caption: 'Não foi possível consultar o status do chat.',
      })
    })
  }, [])

  async function ask(prompt: string) {
    setBusy(true)
    setMessages((current) => [...current, { role: 'user', content: prompt }])
    try {
      const response: ChatResponse = await api.chatAsk({
        question: prompt,
        previous_intent: previousIntent,
      })
      if (response.intent && response.modo !== 'recusa') {
        setPreviousIntent(response.intent)
      }
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: response.answer,
          sources: response.sources,
          intent: response.intent,
          facts: response.facts,
          sugestoes: response.sugestoes,
          log_id: response.log_id,
        },
      ])
    } catch {
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: 'Não foi possível responder agora.' },
      ])
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const prompt = question.trim()
    if (!prompt || busy) {
      return
    }
    setQuestion('')
    void ask(prompt)
  }

  return (
    <>
      <h2 className="page-title">Chat</h2>
      <p className="page-caption">
        Pergunte em linguagem natural sobre produção, clusters e previsões. Números
        vêm da base; quando não houver evidência suficiente, a resposta deixa isso
        explícito.
      </p>

      {status ? (
        <div className={status.configured ? 'info' : 'warning'}>
          <strong>Provedor:</strong> {status.provider_label}
          <br />
          {status.caption}
        </div>
      ) : null}

      <div className="chat-log">
        {messages.map((message, index) => (
          <div className={`chat-bubble ${message.role}`} key={`${message.role}-${index}`}>
            <p>{message.content}</p>
            {message.facts && message.facts.length >= 2 ? (
              <DataTable rows={message.facts} />
            ) : null}
            {message.intent ? (
              <details>
                <summary>Entidades detectadas</summary>
                <p>
                  Cultura:{' '}
                  {Array.isArray(message.intent.cultura_slugs)
                    ? message.intent.cultura_slugs.join(', ') || '—'
                    : '—'}
                </p>
                <p>Variável: {String(message.intent.variavel ?? '—')}</p>
                <p>Período: {periodLabel(message.intent)}</p>
              </details>
            ) : null}
            {message.sources?.length ? (
              <details>
                <summary>Fontes</summary>
                {message.sources.map((source) => (
                  <p key={source}>{source}</p>
                ))}
              </details>
            ) : null}
            {message.log_id !== null && message.log_id !== undefined ? (
              <div className="suggestions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => void api.chatFeedback({ log_id: message.log_id!, value: 1 })}
                >
                  Útil
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => void api.chatFeedback({ log_id: message.log_id!, value: -1 })}
                >
                  Não útil
                </button>
              </div>
            ) : null}
            {message.sugestoes?.length ? (
              <div className="suggestions">
                {message.sugestoes.map((suggestion) => {
                  const label = suggestion.includes('?')
                    ? suggestion
                    : `Você quis dizer ${suggestion}?`
                  return (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={busy}
                      onClick={() => void ask(suggestionPrompt(suggestion, message.intent))}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <form className="chat-form" onSubmit={onSubmit}>
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Pergunte sobre municípios, culturas ou clusters..."
          disabled={busy}
        />
        <button type="submit" disabled={busy || !question.trim()}>
          Enviar
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setMessages([])
            setPreviousIntent(null)
          }}
        >
          Limpar conversa
        </button>
      </form>
    </>
  )
}
