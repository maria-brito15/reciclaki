# Reciclaki

**Português** · [English](README.en.md)

Coleta seletiva em Belo Horizonte: o cidadão encontra no mapa onde descartar cada material, registra o descarte, ganha pontos e troca por recompensas. A cidade acompanha denúncias, recolhimentos e números em um painel público.

[![CI](https://github.com/maria-brito15/reciclaki/actions/workflows/ci.yml/badge.svg)](https://github.com/maria-brito15/reciclaki/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![MongoDB 7](https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white)

**Demo no navegador:** https://maria-brito15.github.io/reciclaki/ · [em inglês](https://maria-brito15.github.io/reciclaki/en/) (todas as telas em um guia, entrada com um toque em cada perfil)

**Site com servidor:** https://plf-es-2026-2-ti2-7587100-reciclaki.vercel.app

> Projeto acadêmico desenvolvido por uma equipe de sete estudantes. Esta é uma cópia pública só do código, sem a documentação da disciplina e sem o histórico original. Pessoas, documentos e contatos dos dados de exemplo são fictícios.

![Página inicial do Reciclaki, mapa e painel de transparência no celular](docs/telas.webp)

## Sumário

- [Demonstração no navegador](#demonstração-no-navegador)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Como executar](#como-executar)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Perfis de acesso](#perfis-de-acesso)
- [Decisões de implementação](#decisões-de-implementação)
- [Segurança](#segurança)
- [Testes](#testes)
- [Licença](#licença)

## Demonstração no navegador

O [guia da demonstração](https://maria-brito15.github.io/reciclaki/demonstracao/) mostra as 27 telas por perfil. Tocar em uma já entra na conta certa e abre a função, com dados fictícios e histórico pronto.

O GitHub Pages só hospeda arquivos, então a API roda dentro da própria página: as rotas, as regras, as permissões e as validações são as deste repositório. O banco é um substituto pequeno que responde ao mesmo protocolo do RESTHeart, e a suíte de testes do app também roda sobre ele.

O que muda: os dados e as fotos ficam só no navegador de quem acessa, as fotos de exemplo são desenhos, e instalar o aplicativo ou usar sem internet só funciona no site com servidor.

```bash
pnpm demo:test    # testes do app sobre o banco da demonstração
pnpm demo:build   # gera o site estático em .demo/out
```

A demonstração existe em português e em inglês, cada uma com os seus dados. A tradução é feita na montagem, a partir de [`demo/idiomas/en.txt`](demo/idiomas/en.txt), e a montagem para se algum texto de tela ficar sem tradução. O site com servidor continua só em português.

O código da adaptação está em [`demo/`](demo). O envio para a `main` publica a nova versão.

## Funcionalidades

- Mapa dos pontos de coleta, com busca por material e detalhes de cada ponto
- Registro de descarte, com pontos calculados pelo peso
- Catálogo de recompensas, resgate com código e validação pelo gestor
- Denúncia de lixo acumulado, com foto, localização e protocolo de acompanhamento
- Sugestão de novos pontos, com apoios e selo de demanda popular
- Entrega do catador, com foto obrigatória
- Recolhimento pelas cooperativas e ocupação de cada ponto
- Área do gestor para denúncias, sugestões, pontos, resgates e recolhimentos
- Painel público de transparência com os números da cidade
- Aplicativo instalável, com mapa e telas públicas disponíveis sem internet

## Tecnologias

| Camada | Escolha |
|---|---|
| Framework | Next.js 15 (App Router) e React 19 |
| Linguagem | TypeScript |
| Estilos | CSS próprio, com design tokens |
| Dados na interface | TanStack Query e React Hook Form |
| Banco de dados | MongoDB 7, acessado pelo [RESTHeart](https://restheart.org/) |
| Autenticação | JWT (jose) em cookie `httpOnly` e bcrypt |
| Validação | Zod 4 |
| Mapas | Leaflet e OpenStreetMap |
| Imagens | Vercel Blob |
| Testes | Vitest, Testing Library e Playwright com axe-core |
| Infraestrutura | Docker Compose e GitHub Actions |

## Como executar

É preciso ter Node.js 22+, pnpm 9 e Docker.

```bash
git clone https://github.com/maria-brito15/reciclaki.git
cd reciclaki
pnpm install
cp .env.example .env         # preencha JWT_SECRET e SEED_SENHA
docker compose up -d --wait  # MongoDB e RESTHeart
pnpm seed                    # dados de exemplo
pnpm dev                     # http://localhost:3000
```

Se o `pnpm seed` não conseguir conectar, espere o RESTHeart responder em `http://localhost:8080/ping`.

### Contas de demonstração

A senha de todas é o valor de `SEED_SENHA`.

| Perfil | E-mail |
|---|---|
| Cidadão | `rosana.lima@exemplo.com` |
| Catador | `fatima.souza@exemplo.com` |
| Gestor | `ana.lopes@slu.exemplo.gov.br` |

Contas de gestor não são criadas pelo cadastro público. Para criar outra:

```bash
pnpm criar-gestor --nome "Nome" --cpf "000.000.000-00" --email "gestor@exemplo.com" --telefone "(31) 90000-0000" --senha "sua-senha"
```

### Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `RESTHEART_URL` | Endereço do RESTHeart |
| `RESTHEART_USERNAME`, `RESTHEART_PASSWORD` | Credenciais do RESTHeart (`admin` e `secret` no Docker local) |
| `RESTHEART_DATABASE` | Nome do banco |
| `RESTHEART_TIMEOUT_MS` | Tempo limite das consultas, em ms |
| `JWT_SECRET` | Segredo das sessões, com 32 caracteres ou mais. Obrigatória |
| `BLOB_READ_WRITE_TOKEN` | Envio de fotos para o Vercel Blob. Sem ela, em desenvolvimento, as fotos ficam em `.uploads/` |
| `SEED_SENHA` | Senha das contas de demonstração |
| `LIMITE_DEMANDA_POPULAR` | Apoios para uma sugestão ganhar o selo |
| `PESO_MAXIMO_ITEM_KG` | Peso máximo por item de descarte |

### Scripts

| Comando | O que faz |
|---|---|
| `pnpm build` | Gera a versão de produção |
| `pnpm start` | Inicia a versão de produção |
| `pnpm lint` | Executa o ESLint |
| `pnpm typecheck` | Confere os tipos |
| `pnpm format` | Formata o código com o Prettier |
| `pnpm seed:reset` | Apaga e recria os dados de exemplo |
| `pnpm seed:volume` | Cria um volume maior de dados |

## Estrutura do projeto

```
src/
├── app/            # páginas e rotas da API
├── components/     # componentes, por funcionalidade
├── services/       # regras de negócio
├── models/         # coleções do banco
├── schemas/        # validação de entrada
├── hooks/          # consultas às rotas da API
├── lib/            # autenticação, cliente do RESTHeart, upload e utilitários
└── styles/         # tokens e estilos
data/               # modelo do banco e dados de exemplo
scripts/            # seed e criação de gestor
e2e/                # testes de ponta a ponta
demo/               # versão que roda só no navegador
public/             # ícones, service worker e imagens da ajuda
```

## Perfis de acesso

| Perfil | Acesso |
|---|---|
| Visitante | Mapa, busca de materiais, pontos de coleta e painel de transparência |
| Cidadão (`CIDADAO`) | Descartes, resgates, denúncias, sugestões e perfil |
| Catador (`CATADOR`) | O mesmo do cidadão, mais o registro de entregas |
| Gestor (`GESTOR`) | Área `/gestor`: denúncias, sugestões, pontos, resgates, recolhimentos e ocupação |

## Decisões de implementação

- **Rotas finas.** As rotas validam a entrada e o perfil. As regras ficam em `services/`.
- **Um schema para os dois lados.** O formulário e a API validam com o mesmo schema do Zod.
- **Transações no que envolve saldo e estoque.** Pontos, resgates e ocupação mudam juntos ou não mudam.
- **Celular primeiro.** A navegação fica ao alcance do polegar, e as telas de conta nunca ficam guardadas no aparelho.

## Segurança

- Senhas protegidas com bcrypt e sessão em cookie `httpOnly`
- Perfil conferido em cada rota protegida, e origem conferida em toda alteração
- Limite de tentativas de login
- Senha atual exigida para trocar a senha
- Conteúdo das fotos conferido, além da extensão

## Testes

Os testes apagam os dados do banco que usam. Por segurança, só aceitam um banco local com nome terminado em `_test`, como o do `.env.example`.

```bash
pnpm test   # unitários e de integração, com MongoDB real
pnpm e2e    # ponta a ponta, no celular e no computador
```

Rode `pnpm seed:reset` antes dos testes de ponta a ponta.

## Licença

[CC BY 4.0](LICENSE). Ao reutilizar, dê crédito à equipe do Reciclaki e diga se fez alterações.

---

Publicado por [Duda P. Brito](https://dudabrito.netlify.app/), integrante da equipe

Se este projeto te ajudou, [me paga um café no Ko-fi](https://ko-fi.com/dudapbrt) ☕
