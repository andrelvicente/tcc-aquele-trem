# ADR 014: UI de paridade em React com adaptador HTTP FastAPI

## Status

Aceito

## Contexto

A versão 1.0.0 entregue na defesa usa Streamlit em `app/pages/`. O núcleo analítico (`etl/`, `db/`, `ml/`, `rag/` e `app/queries`) já separa a leitura das páginas. Para open source e uso por produtores e universitários, a interface passa a React no monorepo, sem segundo repositório e sem reescrever pipelines.

## Decisão

Depois da 1.0.0, a UI de paridade é React em `frontend/`. O HTTP é FastAPI em `app/http` e chama `app/queries` e `RAGQueryEngine.ask`. O núcleo analítico não muda. A release 1.0.0 e os `docs/**/results-v*/` não são reescritos. O Streamlit permanece até a paridade das seis telas estar no ar.

## Consequências

O navegador não fala com o Postgres. O papel `aquele_trem_app` continua na leitura analítica. Cache de frames usa `Cache-Control: max-age=300`, o mesmo `FRAME_CACHE_TTL`. Documentação viva e rules/skills acompanham a troca na aposentadoria do Streamlit.

## Referências

- `app/http/`
- `app/queries/`
- `frontend/`
- ADR 010, ADR 012
