# Design system — Aquele Trem

**Direção:** Cerrado editorial, com continuidade da Estação de dados.  
**Assinatura:** Comunidade de Inteligência Agrícola.  
**Slogan:** Entender a terra. Decidir com dados.  
**Origem:** Raízes mineiras. Conhecimento para o Brasil.

## Essência

Marca mineira de alcance nacional. Confiança científica + proximidade com o campo. O nome é o herói; o símbolo oficial é o **hexágono foliar** (estrutura + crescimento) — sem locomotiva e sem mapa literal de MG.

Arquétipos: Sábio (principal), Cuidador (secundário).

## Assets oficiais

| Arquivo | Uso |
|---------|-----|
| `img/logo_branca.svg` | Lockup em fundo escuro (sidebar, hero) |
| `img/logo_verde.svg` | Lockup em fundo claro |
| `img/icone.png` | Ícone de aplicativo (fonte) |
| `public/brand/icone-*.png` | Ícones otimizados para web |
| `public/favicon.svg` | Favicon (hexágono oficial) |

Componente: `BrandMark` (`mode="lockup" | "mark"`, `variant="on-dark" | "on-light"`).

## Tokens

Definidos em `src/styles/tokens.css` (paleta Terra e Evidência).

| Token | Hex | Uso |
|-------|-----|-----|
| `--brand` | `#21483B` | Verde Cerrado institucional |
| `--ink` | `#202A25` | Texto |
| `--soil` | `#B75B39` | Acento / temperatura |
| `--crop` | `#A9B88C` | Apoio vegetal |
| `--warn` | `#D9A52E` | Atenção |
| `--canvas` | `#F5F7F4` | Fundo |
| `--surface` | `#FFFFFF` | Painéis |
| `--border` | `#CDD6CD` | Bordas |
| `--text-secondary` | `#58665E` | Texto secundário |

Domínios analíticos: `--data-production`, `--data-territory`, `--data-rainfall`, `--data-temperature`, `--data-market`. Estimativa vs observado: `--data-estimate` / `--data-observed`.

## Tipografia

- **Sora** — display, títulos, marca (`--font-display`)
- **Source Sans 3** — interface e leitura (`--font-body`)
- **IBM Plex Mono** — números e código (`--font-mono`)

## Componentes

Classes globais em `src/index.css`: `.button`, `.filters`, `.metric`, `.panel`, `.map-frame`, `.chat-bubble`, `.hero`, `.depth-toggle`, estados `.warning` / `.error` / `.info`.

Símbolo: `src/components/BrandMark.tsx`. Favicon: `public/favicon.svg`.

## Níveis de leitura

Na home, **Visão prática** e **Visão científica** coexistem no mesmo produto (produtor e pesquisador).

## Cartografia

Módulo: `src/cartography/` (`scales.ts`, `MapLegend.tsx`).

| Escala | Uso |
|--------|-----|
| Verde Cerrado sequencial | Produção, produtividade, território |
| Terra e vegetação (divergente) | Crescimento, anomalia, desvio |
| Azul das águas | Precipitação (futuro) |
| Terra mineira | Temperatura (futuro) |
| Ouro do campo | Mercado (futuro) |
| Categorias institucionais | Clusters e culturas |

Regras: fundo OSM (sem API key), limites discretos, município selecionado em Verde Cerrado, ausentes em cinza+hachura, zero distinto de nulo, legenda com indicador/unidade/período/método/fonte, tabela como canal não cromático. Sem arco-íris. Não usar tiles Carto sem chave.

## Restrições

Sem roxo de IA, neon, glassmorphism, dark mode padrão, mascote, locomotiva literal ou infantilização do campo.

## Expansão futura

Submarcas possíveis (não marcas independentes): Dados, Educação, Pesquisa, No Campo — mesma identidade.
