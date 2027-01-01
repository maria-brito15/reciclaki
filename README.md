# Reciclaki

O Reciclaki é um sistema de coleta seletiva e reciclagem para Belo Horizonte. Ele ajuda os moradores a descartar o lixo reciclável do jeito certo: o cidadão encontra no mapa os pontos de coleta que aceitam cada material, registra o descarte, ganha pontos pelo peso entregue e troca esses pontos por recompensas.

O sistema também reúne o módulo Cidadão em Ação, em que o cidadão faz denúncias de lixo acumulado e sugere novos pontos de coleta, que outros usuários podem apoiar. Catadores registram o que entregam nos pontos, cooperativas fazem os recolhimentos, gestores da prefeitura acompanham denúncias e moderam sugestões, e um painel de transparência mostra os números da cidade.

## Sobre este repositório

Cópia pública do código da aplicação, sem a documentação acadêmica e sem o histórico do repositório original. Pessoas, CPFs, e-mails, telefones e organizações dos dados de exemplo são fictícios.

O Reciclaki foi desenvolvido por uma equipe de sete estudantes em um projeto acadêmico.

## Funcionalidades

| Requisito | Descrição |
| --- | --- |
| RF-01 | Cadastro, autenticação e edição de perfil de cidadãos e catadores |
| RF-02 | Mapa dos pontos de coleta, com detalhes de cada ponto, e cadastro e edição de pontos pelo gestor |
| RF-03 | Busca de pontos de coleta por material, por texto ou pelo catálogo de materiais |
| RF-04 | Registro de descarte, com cálculo de pontos pelo peso entregue |
| RF-05A | Catálogo de recompensas e resgate com os pontos acumulados |
| RF-05B | Validação pelo gestor do código de resgate apresentado pelo cidadão |
| RF-06 | Denúncia cidadã de lixo acumulado, com foto, localização e protocolo de acompanhamento |
| RF-07 | Sugestão de novos pontos de coleta |
| RF-08 | Registro de entrega do catador nos pontos de coleta, com foto obrigatória |
| RF-09A / RF-09B | Gestão de denúncias pelo gestor e linha do tempo da situação de cada denúncia |
| RF-10A | Apoios a sugestões de pontos e selo de demanda popular |
| RF-10B | Moderação das sugestões de pontos pelo gestor |
| RF-11 | Painel público de transparência com os números da cidade |
| RF-12 | Recolhimento de materiais pelas cooperativas e acompanhamento da ocupação dos pontos |

### No celular

O Reciclaki é um aplicativo web instalável (PWA). No Android e no computador, o próprio site oferece a instalação; no iPhone, ele mostra o caminho pelo menu Compartilhar. Sem internet, o mapa e as telas públicas abrem com os últimos dados vistos. Telas de conta nunca ficam guardadas no aparelho.

### Perfis de acesso

| Perfil | Acesso |
| --- | --- |
| Visitante | Página inicial, mapa, busca de materiais, detalhes dos pontos, painel de transparência e página sobre |
| Cidadão (`CIDADAO`) | Perfil, descartes, resgates, denúncias e sugestões |
| Catador (`CATADOR`) | Tudo o que o cidadão acessa e o registro de entregas (`/catador/entrega`) |
| Gestor (`GESTOR`) | Área `/gestor`: denúncias, sugestões, pontos de coleta, validação de resgates, recolhimentos e ocupação dos pontos |

Cidadãos e catadores criam a conta pela tela de cadastro. O perfil de gestor só é criado pelo script `criar-gestor` (veja abaixo).

## Estrutura do Repositório

| Diretório | Conteúdo |
| --- | --- |
| `src/app/` | Páginas e rotas de API (Next.js App Router) |
| `src/components/` | Componentes React, organizados por funcionalidade |
| `src/services/` | Regras de negócio e acesso aos dados |
| `src/models/` | Modelos das coleções do banco |
| `src/schemas/` | Validação de entrada com Zod |
| `src/hooks/` | Hooks React de consulta às APIs (TanStack Query) |
| `src/lib/` | Utilitários: autenticação, cliente do RESTHeart, configuração, upload etc. |
| `data/database_model.json` | Modelo do banco e dados iniciais usados pelo seed |
| `scripts/` | Scripts de seed e de criação de gestor |
| `e2e/` | Testes end-to-end (Playwright) |
| `screenshots/` | Capturas de tela da aplicação em desktop (1360 px) e celular (390 px) |

## Instruções de Utilização

### Tecnologias

* [Next.js 15](https://nextjs.org/) (App Router), React 19 e TypeScript
* CSS próprio com design tokens (`src/styles/`), React Hook Form, Zod e TanStack Query
* Leaflet / React-Leaflet para os mapas
* [RESTHeart](https://restheart.org/) sobre MongoDB 7 como camada de persistência
* JWT (`jose`) e `bcryptjs` para autenticação
* Vercel Blob para armazenamento de imagens
* Vitest, Testing Library e Playwright (com `axe-core` para acessibilidade) para testes

### Pré-requisitos

* [Node.js](https://nodejs.org/) 22 ou superior (versão sugerida em `.nvmrc`)
* [pnpm](https://pnpm.io/) 9 (`corepack enable` ou `npm install -g pnpm`)
* [Docker](https://www.docker.com/) e Docker Compose, para executar o banco de dados

### Instalação

```bash
pnpm install
```

### Configuração do ambiente

Copie o arquivo de exemplo e preencha as variáveis:

```bash
cp .env.example .env.local
```

| Variável | Descrição |
| --- | --- |
| `RESTHEART_URL` | URL do RESTHeart (padrão: `http://localhost:8080`) |
| `RESTHEART_USERNAME` / `RESTHEART_PASSWORD` | Credenciais de acesso ao RESTHeart (no Docker local: `admin` / `secret`) |
| `RESTHEART_DATABASE` | Nome do banco de dados utilizado (padrão: `reciclaki`). Para rodar os testes, o nome precisa terminar em `_test` |
| `RESTHEART_TIMEOUT_MS` | Tempo limite das requisições ao banco, em ms (padrão: `10000`) |
| `JWT_SECRET` | **Obrigatória.** Segredo usado para assinar os tokens de sessão. Deve ter 32 caracteres ou mais |
| `BLOB_READ_WRITE_TOKEN` | Token do Vercel Blob, usado no envio de imagens. Obrigatório em produção |
| `SEED_SENHA` | Senha atribuída aos usuários criados pelo script de seed |
| `LIMITE_DEMANDA_POPULAR` | Número de apoios para uma sugestão ser considerada popular (padrão: `15`) |
| `PESO_MAXIMO_ITEM_KG` | Peso máximo permitido por item de descarte, em kg (padrão: `200`) |

Em desenvolvimento, se `BLOB_READ_WRITE_TOKEN` estiver vazio, as imagens são salvas na pasta local `.uploads/`. As imagens aceitas são jpeg, png ou webp, com até 4 MB.

### Banco de dados

Suba o MongoDB e o RESTHeart com Docker Compose:

```bash
docker compose up -d
```

O RESTHeart ficará disponível em `http://localhost:8080` (responde em `/ping` quando estiver pronto). Em seguida, popule o banco com dados iniciais:

```bash
pnpm seed          # carga inicial de dados
pnpm seed:reset    # limpa e recarrega os dados
pnpm seed:volume   # carga inicial com um volume maior de dados de exemplo
```

O seed cria as contas abaixo. A senha de todas é o valor de `SEED_SENHA`.

| Perfil | E-mail |
| --- | --- |
| Cidadão | `rosana.lima@exemplo.com` |
| Catador | `fatima.souza@exemplo.com` |
| Gestor | `ana.lopes@slu.exemplo.gov.br` |

Para criar outro usuário gestor (perfil da prefeitura):

```bash
pnpm criar-gestor --nome "Nome" --cpf "000.000.000-00" --email "gestor@exemplo.com" --telefone "(31) 90000-0000" --senha "sua-senha"
```

### Execução

```bash
pnpm dev      # ambiente de desenvolvimento em http://localhost:3000
```

Para gerar e executar a versão de produção:

```bash
pnpm build
pnpm start
```

### Testes e qualidade de código

```bash
pnpm test         # testes unitários e de integração (Vitest)
pnpm test:watch   # testes unitários em modo observação
pnpm e2e          # testes end-to-end (Playwright, desktop e mobile)
pnpm lint         # análise estática (ESLint)
pnpm typecheck    # verificação de tipos (TypeScript)
pnpm format       # formatação (Prettier)
```

Os testes usam o banco configurado no `.env`, então o banco precisa estar em execução. Os testes de serviço apagam os dados do seed. Execute `pnpm seed:reset` antes de rodar os testes end-to-end.

## Licença

[Creative Commons Atribuição 4.0 Internacional (CC BY 4.0)](LICENSE). Ao reutilizar, dê crédito à equipe do Reciclaki e diga se fez alterações.
