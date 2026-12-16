# Aquele Trem — Documentação de Pesquisa

Documentação exploratória e evidências para o TCC. Todo experimento, decisão metodológica e resultado deve ser preservado aqui para análise futura e defesa na banca.

A versão **1.0.0** (14 de dezembro de 2026) é o marco da defesa aprovada. A leitura congelada, com `run_id`, vereditos e limites, está em [releases/v1.0.0.md](releases/v1.0.0.md).

## Índice

| Seção | Descrição |
|-------|-----------|
| [releases/v1.0.0.md](releases/v1.0.0.md) | Marco da defesa: protocolo, números e limites da versão 1.0.0 |
| [conventions.md](conventions.md) | Como documentar descobertas (obrigatório para agentes e humanos) |
| [decisions/](decisions/) | ADRs — Architecture / Analysis Decision Records (inclui [014-ui-http-react.md](decisions/014-ui-http-react.md)) |
| [cp4-clustering/](cp4-clustering/) | Clustering de municípios MG por cultura (CP4) |
| [cp5-prediction/](cp5-prediction/) | Predição de produção agrícola MG (CP5) |
| [cp6-rag/](cp6-rag/) | Consulta em linguagem natural (CP6) |

## Checkpoints documentados

| CP | Status | Documentação |
|----|--------|--------------|
| CP0–CP3 | Concluídos | Ver `README.md` na raiz |
| CP4 | Concluído (v3; reexecução v5 com o mesmo k) | [cp4-clustering/](cp4-clustering/) — v1–v4 arquivados |
| CP5 | Concluído (v6 no protocolo de 2018–2019; v5 no protocolo anterior) | [cp5-prediction/](cp5-prediction/) — v1–v5 arquivados |
| CP6 | Concluído (v3 ponta a ponta; v4 do catálogo interno) | [cp6-rag/](cp6-rag/) |
| CP8 | Concluído | Defesa em Streamlit (1.0.0); UI atual React + FastAPI — ver `README.md` e [ADR 014](decisions/014-ui-http-react.md) |
| CP9 | Aberto | Integração ponta a ponta; ver `README.md` |

## Princípio de preservação

- **Nunca sobrescrever** resultados arquivados em `docs/**/results-v*/`
- Artefatos ativos ficam em `data/processed/`; versões históricas ficam em `docs/`
- JSONs em `docs/` são rastreados pelo git (`!docs/**/*.json` no `.gitignore`)
