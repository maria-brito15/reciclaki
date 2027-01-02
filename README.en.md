# Reciclaki

[Português](README.md) · **English**

Selective waste collection in Belo Horizonte, Brazil: citizens find on a map where to drop off each material, log what they recycle, earn points and trade them for rewards. The city tracks reports, pickups and figures on a public dashboard. The interface is in Portuguese.

[![CI](https://github.com/maria-brito15/reciclaki/actions/workflows/ci.yml/badge.svg)](https://github.com/maria-brito15/reciclaki/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![MongoDB 7](https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white)

**In-browser demo:** https://maria-brito15.github.io/reciclaki/en/ · [in Portuguese](https://maria-brito15.github.io/reciclaki/) (every screen in one guide, one-tap sign-in for each profile)

**Site with a server:** https://plf-es-2026-2-ti2-7587100-reciclaki.vercel.app

> Academic project built by a team of seven students. This is a public, code-only copy, without the course documentation or the original history. People, documents and contacts in the sample data are fictional.

![Reciclaki home page, with the map and the transparency dashboard on a phone](docs/telas.webp)

## Contents

- [In-browser demo](#in-browser-demo)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Access profiles](#access-profiles)
- [Implementation decisions](#implementation-decisions)
- [Security](#security)
- [Tests](#tests)
- [License](#license)

## In-browser demo

The [demo guide](https://maria-brito15.github.io/reciclaki/en/demonstracao/) shows the 27 screens by profile. Tapping one signs you in to the right account and opens the feature, with fictional data and a ready-made history.

GitHub Pages only hosts files, so the API runs inside the page itself: the routes, rules, permissions and validation are the ones in this repository. The database is a small substitute that speaks the same protocol as RESTHeart, and the app's test suite also runs on it.

What differs: data and photos stay only in the visitor's browser, sample photos are drawings, and installing the app or using it offline only works on the site with a server.

```bash
pnpm demo:test    # app tests on the demo database
pnpm demo:build   # builds the static site into .demo/out
```

The demo exists in English and in Portuguese, each with its own data. The translation happens at build time, from [`demo/idiomas/en.txt`](demo/idiomas/en.txt), and the build stops if a screen text has no translation. The site with a server is in Portuguese only.

The adaptation code is in [`demo/`](demo). Pushing to `main` publishes the new version.

## Features

- Map of collection points, with search by material and details of each point
- Recycling log, with points calculated by weight
- Rewards catalog, redemption codes and validation by the manager
- Reports of dumped waste, with photo, location and tracking number
- Suggestions for new points, with supporters and a popular demand badge
- Waste picker deliveries, with a required photo
- Pickups by cooperatives and occupancy of each point
- Manager area for reports, suggestions, points, redemptions and pickups
- Public transparency dashboard with the city's figures
- Installable app, with the map and public screens available offline

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) and React 19 |
| Language | TypeScript |
| Styles | Custom CSS with design tokens |
| Interface data | TanStack Query and React Hook Form |
| Database | MongoDB 7, accessed through [RESTHeart](https://restheart.org/) |
| Authentication | JWT (jose) in an `httpOnly` cookie and bcrypt |
| Validation | Zod 4 |
| Maps | Leaflet and OpenStreetMap |
| Images | Vercel Blob |
| Tests | Vitest, Testing Library and Playwright with axe-core |
| Infrastructure | Docker Compose and GitHub Actions |

## Getting started

You need Node.js 22+, pnpm 9 and Docker.

```bash
git clone https://github.com/maria-brito15/reciclaki.git
cd reciclaki
pnpm install
cp .env.example .env         # fill in JWT_SECRET and SEED_SENHA
docker compose up -d --wait  # MongoDB and RESTHeart
pnpm seed                    # sample data
pnpm dev                     # http://localhost:3000
```

If `pnpm seed` cannot connect, wait until RESTHeart answers at `http://localhost:8080/ping`.

### Demo accounts

They all use the value of `SEED_SENHA` as password.

| Profile | Email |
|---|---|
| Citizen | `rosana.lima@exemplo.com` |
| Waste picker | `fatima.souza@exemplo.com` |
| Manager | `ana.lopes@slu.exemplo.gov.br` |

Manager accounts are not created by the public sign-up. To create another one:

```bash
pnpm criar-gestor --nome "Name" --cpf "000.000.000-00" --email "gestor@exemplo.com" --telefone "(31) 90000-0000" --senha "your-password"
```

### Environment variables

| Variable | Description |
|---|---|
| `RESTHEART_URL` | RESTHeart address |
| `RESTHEART_USERNAME`, `RESTHEART_PASSWORD` | RESTHeart credentials (`admin` and `secret` in local Docker) |
| `RESTHEART_DATABASE` | Database name |
| `RESTHEART_TIMEOUT_MS` | Query timeout, in ms |
| `JWT_SECRET` | Session secret, 32 characters or more. Required |
| `BLOB_READ_WRITE_TOKEN` | Photo uploads to Vercel Blob. Without it, in development, photos are kept in `.uploads/` |
| `SEED_SENHA` | Password of the demo accounts |
| `LIMITE_DEMANDA_POPULAR` | Supporters needed for the popular demand badge |
| `PESO_MAXIMO_ITEM_KG` | Maximum weight per recycled item |

### Scripts

| Command | What it does |
|---|---|
| `pnpm build` | Builds the production version |
| `pnpm start` | Starts the production version |
| `pnpm lint` | Runs ESLint |
| `pnpm typecheck` | Checks types |
| `pnpm format` | Formats the code with Prettier |
| `pnpm seed:reset` | Deletes and recreates the sample data |
| `pnpm seed:volume` | Creates a larger volume of data |

## Project structure

```
src/
├── app/            # pages and API routes
├── components/     # components, by feature
├── services/       # business rules
├── models/         # database collections
├── schemas/        # input validation
├── hooks/          # API queries
├── lib/            # authentication, RESTHeart client, uploads and utilities
└── styles/         # tokens and styles
data/               # database model and sample data
scripts/            # seed and manager creation
e2e/                # end-to-end tests
demo/               # browser-only version
public/             # icons, service worker and help images
```

## Access profiles

| Profile | Access |
|---|---|
| Visitor | Map, material search, collection points and transparency dashboard |
| Citizen (`CIDADAO`) | Recycling log, redemptions, reports, suggestions and profile |
| Waste picker (`CATADOR`) | Same as citizen, plus deliveries |
| Manager (`GESTOR`) | `/gestor` area: reports, suggestions, points, redemptions, pickups and occupancy |

## Implementation decisions

- **Thin routes.** Routes validate input and profile. Rules live in `services/`.
- **One schema for both sides.** The form and the API validate with the same Zod schema.
- **Transactions where balance and stock are involved.** Points, redemptions and occupancy change together or not at all.
- **Mobile first.** Navigation stays within thumb reach, and account screens are never stored on the device.

## Security

- Passwords hashed with bcrypt and sessions in an `httpOnly` cookie
- Profile checked on every protected route, and origin checked on every change
- Login attempt limit
- Current password required to change the password
- Photo contents checked, not just the extension

## Tests

Tests erase the data in the database they use. For safety, they only accept a local database whose name ends in `_test`, like the one in `.env.example`.

```bash
pnpm test   # unit and integration, with a real MongoDB
pnpm e2e    # end to end, on mobile and desktop
```

Run `pnpm seed:reset` before the end-to-end tests.

## License

[CC BY 4.0](LICENSE). When reusing it, credit the Reciclaki team and state any changes.

---

Published by [Duda P. Brito](https://dudabrito.netlify.app/), a member of the team

If this project helped you, [buy me a coffee on Ko-fi](https://ko-fi.com/dudapbrt) ☕
