# Marble Circuit

**Physics-based marble racing with parimutuel betting — a spectacle-first iGaming product for mobile-first markets (Rwanda, EAC, crypto).**

This repository is **Project 2** in a two-product strategy. **Project 1 is [Umukino](../monopoly)** — skill-based board-game tournaments. Both products share identity, wallet, and compliance infrastructure in production, but **Marble Circuit is a separate codebase** with its own services, frontend, and release cycle.

---

## Table of contents

1. [Product vision](#1-product-vision)
2. [Relationship to Umukino](#2-relationship-to-umukino)
3. [Core user journey](#3-core-user-journey)
4. [Race formats & tracks](#4-race-formats--tracks)
5. [Marbles & ownership](#5-marbles--ownership)
6. [Betting system](#6-betting-system)
7. [Provably fair & race pipeline](#7-provably-fair--race-pipeline)
8. [Revenue model](#8-revenue-model)
9. [Regulatory positioning](#9-regulatory-positioning)
10. [System architecture](#10-system-architecture)
11. [Tech stack](#11-tech-stack)
12. [Repository layout](#12-repository-layout)
13. [Data models](#13-data-models)
14. [API & WebSocket contracts](#14-api--websocket-contracts)
15. [Frontend experience](#15-frontend-experience)
16. [Shared platform integration](#16-shared-platform-integration)
17. [Phased build plan (for humans & AI agents)](#17-phased-build-plan-for-humans--ai-agents)
18. [Environment variables](#18-environment-variables)
19. [Local development](#19-local-development)
20. [Testing strategy](#20-testing-strategy)
21. [Competitive reference](#21-competitive-reference)
22. [Glossary](#22-glossary)

---

## 1. Product vision

### One-liner

> Every 2 minutes, a new marble race. Bet before the start, watch 45–90 seconds of chaos, get paid in seconds.

### What makes it different from generic casino games

| Generic slots / crash | Marble Circuit |
|----------------------|----------------|
| Abstract numbers | **Visible physics spectacle** — marbles, tracks, obstacles |
| Anonymous outcomes | **Named characters** with stats, form, rivalries |
| Play alone | **Spectator mode + race chat** — social by default |
| Static UI | **Track themes** (Kigali Circuit, Volcano Descent, …) |
| Trust me bro | **Provably fair** — committed seed, verifiable replay |

### Target users

- **Primary:** Mobile-first bettors in Rwanda / EAC (MTN MoMo, M-Pesa)
- **Secondary:** Crypto-native users (USDT, provably-fair culture)
- **Tertiary:** Spectators who don’t bet but own marbles / watch friends

### Success metrics (MVP)

| Metric | Target (90 days post-launch) |
|--------|------------------------------|
| Races watched / day | 10,000+ |
| Bet participation rate | ≥ 25% of spectators |
| Median session length | ≥ 15 min |
| D1 retention | ≥ 35% |
| Average rake per race | Stable 5% of pool |

---

## 2. Relationship to Umukino

```
┌─────────────────────────────────────────────────────────────┐
│                    UMUKINO PLATFORM (shared)                 │
│  Auth · User profiles · Wallet · KYC hooks · Notifications   │
└──────────────────────────┬──────────────────────────────────┘
                           │ SSO + shared userId + wallet API
           ┌───────────────┴───────────────┐
           ▼                               ▼
┌─────────────────────┐         ┌─────────────────────┐
│  UMUKINO (Project 1) │         │ MARBLE CIRCUIT (P2) │
│  Skill board game    │         │ Chance-based racing │
│  Long sessions       │         │ Short sessions      │
│  Tournament rake 10% │         │ Parimutuel rake 5%  │
└─────────────────────┘         └─────────────────────┘
```

**Shared in production (not duplicated in this repo):**

- User accounts & JWT (auth-service or shared IdP)
- Wallet balances, holds, payouts (wallet-service)
- Payment rails: MTN MoMo mock → real, Airtel, USDT
- Admin / compliance tooling (shadow bans, transaction logs)

**Owned by Marble Circuit (this repo):**

- Race scheduler & lifecycle
- Physics simulation engine (deterministic WASM)
- Betting engine (odds, pools, settlement)
- Marble roster, cosmetics, season pass logic
- Race viewer (WebGL/Canvas animation synced to telemetry)
- Race chat (can reuse chat patterns, own channel namespace)

**Branding:** Same parent company, different product name in nav: **“Marble Circuit”** vs **“Umukino”**. Cross-link in app switcher.

---

## 3. Core user journey

```
┌──────────┐    ┌──────────────┐    ┌─────────────┐    ┌──────────────┐    ┌─────────┐
│  Lobby   │───▶│ Upcoming     │───▶│ Place bets  │───▶│ Watch race   │───▶│ Payout  │
│  entry   │    │ race + odds  │    │ (pre-race)  │    │ (45–90 sec)  │    │ + next  │
└──────────┘    └──────────────┘    └─────────────┘    └──────────────┘    └─────────┘
                      │                                      │
                      │         Spectator-only path          │
                      └──────────────────────────────────────┘
```

### Step-by-step

1. **Enter Marble Circuit lobby** — see countdown to next race (~120s cycle), current track theme, marble lineup.
2. **Review marbles** — name, color, weight class, recent form (🥇🥈🥉), track specialty, owner (if player-owned).
3. **Place bets** (optional) — Win / Place / Show / Exacta / Trifecta; wallet hold until settlement.
4. **Betting closes** — typically 5s before sim run; server commits `hash(server_seed)`.
5. **Race plays** — client animates **pre-computed telemetry** (not live physics on client for outcome).
6. **Results & payouts** — parimutuel split minus rake; balance credited; next race in ~30s.

### Personas

| Persona | Behavior | Monetization |
|---------|----------|--------------|
| **Bettor** | Bets most races, checks odds | Rake |
| **Marble owner** | Watches own marble even when not betting | Marble sales, season pass |
| **Spectator** | Chat + watch, occasional bet | Converts to bettor |
| **Degenerate** | Exotic + multi-race parlays (Phase 3) | High rake events |

---

## 4. Race formats & tracks

### Race formats (phased)

| Format | Marbles | Duration | Bets (MVP → full) | Phase |
|--------|---------|----------|-------------------|-------|
| **Sprint** | 8 | 30–45s | Win / Place / Show | **MVP** |
| **Circuit** | 12 | 60–90s | + Exacta | **MVP** |
| **Elimination** | 16 → 4 rounds | 3–4 min | Progressive round bets | Phase 2 |
| **Team Relay** | 4×4 teams | 2–3 min | Team + leg bets | Phase 3 |
| **Gauntlet** | 20 + obstacles | ~90s | Trifecta, Superfecta | Phase 2 |

### Track themes

Each track modifies physics parameters (friction, bounce, gravity bias, obstacle timing):

| Theme | Visual | Physics hook |
|-------|--------|--------------|
| 🏔️ **Volcano Descent** | Lava, ash | Heat zones slow marbles; sudden drops |
| 🌧️ **Rainforest Rush** | Mud, vines | High friction patches; slippery bridges |
| 🏙️ **Kigali Circuit** | Urban neon | Roundabouts, speed bumps, tight corners |
| 🏜️ **Sahara Sprint** | Dunes | Momentum loss in sand; mirage visual splits |
| ❄️ **Glacier Run** | Ice | Low friction; random crack gaps |
| 🐘 **Savannah Stampede** | Wide track | Obstacle animals bump marbles |
| 🌊 **Coral Reef** | Underwater | Bubble boosts; current drift |

**MVP ships with 3 tracks:** Kigali Circuit, Volcano Descent, Rainforest Rush.

### Scheduler rules

- New race every **120 seconds** (configurable).
- **30s** inter-race buffer for results + chat hype.
- Track rotation: weighted random, avoid same track 3× in a row.
- Marble selection: roster rotation + ensure owned marbles appear ≥ N times per hour.

---

## 5. Marbles & ownership

### Marble profile (example)

```
Marble: "Ruby Rush"
  ID:           marble_ruby_rush_01
  Color:        Deep red + gold flecks
  Weight class: Heavy (slow start, high momentum)
  Specialty:    Downhill / Volcano Descent
  Stats:        ACC ★★☆☆☆  SPD ★★★★☆  COR ★★★☆☆  REC ★★★★★  CON ★★★☆☆
  Record:       47W / 230 races (20.4% win rate)
  Recent form:  🥇 🥈 🥉 🥇 🥇
  Owner:        user_kigaliking (optional)
  Rarity:       Rare (Season 2)
```

Stats affect **simulation parameters** (mass, restitution, drag) — not outcome scripts. Same seed + same stats = deterministic result.

### Acquisition model

| Method | Price (RWF) | Notes |
|--------|-------------|-------|
| Free rotation | 0 | 8 basic marbles always in pool |
| Season pass | 5,000 / month | 12 exclusive marbles + reduced rake |
| Individual purchase | 500–2,000 | Permanent unlock |
| Race winnings | Earned | Milestone unlocks |
| Limited edition | 5,000–50,000 | Event skins |
| Random packs | 2,000 (5-pack) | Gacha-style cosmetics |

**Retention loop:** Owners watch races featuring their marble → bet on it → buy skins → share wins on WhatsApp.

### MVP scope

- 24 marbles in DB (8 free + 16 premium placeholders)
- Ownership stored; **cosmetic shop Phase 2**
- Display owner nameplate on race UI

---

## 6. Betting system

### Bet types

#### MVP (Phase 1)

| Type | Description | Pool logic |
|------|-------------|------------|
| **Win** | Pick 1st place | Parimutuel on winners |
| **Place** | 1st or 2nd | Split pool among place finishers |
| **Show** | 1st, 2nd, or 3rd | Split pool among show finishers |
| **Exacta** | 1st + 2nd exact order | Higher odds, single winner pool |

#### Phase 2

| Type | Description |
|------|-------------|
| Quinella | 1st + 2nd any order |
| Trifecta | 1st + 2nd + 3rd exact |
| Superfecta | Top 4 exact |
| Head-to-head | Marble A beats Marble B |

#### Phase 3 (exotics — high risk, high engagement)

First to Crash, Over/Under position, Comeback King, DNF (Gauntlet only).

### Parimutuel math (not fixed odds)

```
Total pool     = sum of all bets on race
Platform rake  = pool × rake_rate (default 5%, PRO 4%)
Net pool       = pool - rake
Payout per winner = net_pool × (bet_amount / sum_of_winning_bets)
```

**Displayed “odds”** are **indicative** estimates from pool composition, updated as bets arrive — not guaranteed quotes.

### Live betting (Phase 3 — defer)

Server knows final outcome before animation finishes. Live odds during race are **cosmetic/indicative** unless licensed and disclosed. **Do not build for MVP** — regulatory and trust risk.

### Limits

| Limit | Default |
|-------|---------|
| Min bet | 100 RWF |
| Max bet per race | 50,000 RWF |
| Max bets per user per race | 10 |
| Daily loss cap (configurable) | 200,000 RWF |

---

## 7. Provably fair & race pipeline

### Principle

> Outcome is computed **once** on the server from a committed seed. Animation is a **replay** of stored telemetry. Clients cannot influence results.

### Pipeline

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. SCHEDULER creates Race record (status: BETTING_OPEN)                 │
│ 2. Publish hash(server_seed) to all clients                               │
│ 3. Optional: collect client_seed contributions until bet close            │
│ 4. combined_seed = HMAC(server_seed, client_seeds...)                     │
│ 5. PHYSICS ENGINE runs deterministic sim → finishing order + telemetry    │
│ 6. Store telemetry blob (S3/MinIO) + results in Postgres                  │
│ 7. BETTING ENGINE settles all bets                                        │
│ 8. Publish server_seed (reveal) + race_id to clients                      │
│ 9. ANIMATION SERVICE streams telemetry frames → viewers sync              │
│10. status: COMPLETE → scheduler starts inter-race countdown              │
└─────────────────────────────────────────────────────────────────────────┘
```

### Verification (user-facing)

After race, any user can:

1. Confirm `SHA256(server_seed) === published_hash`
2. Re-run open-source verifier with `combined_seed`, track config, marble stats
3. Compare finish order to official results

Ship a **`/verify/:raceId`** page and npm package `@marble-circuit/verify`.

### Physics engine requirements

| Requirement | Detail |
|-------------|--------|
| Determinism | Same seed + config → identical finish order on Node WASM and browser |
| Performance | ≥ 1,000 sims/sec for odds estimation (Monte Carlo for display only) |
| Telemetry | Position `(x,y)`, velocity, rotation @ 10–20 Hz per marble |
| Engine | **Rapier2D via `@dimforge/rapier2d-compat`** (WASM) — preferred |

**Do not** use client-side physics for outcome. **Do not** use Matter.js for production settlement (non-deterministic across platforms).

### Anti-cheat

- All bets server-authoritative
- Idempotent bet IDs
- Rate limits on bet placement
- Wallet holds until settlement
- Audit log: seed, config hash, result hash, settlement hash

---

## 8. Revenue model

| Stream | Share (target) | Phase |
|--------|----------------|-------|
| Betting rake (5%) | ~60% | MVP |
| Marble / skin sales | ~20% | Phase 2 |
| Season pass | ~10% | Phase 2 |
| Tournament entry fees | ~5% | Phase 2 |
| UGC track publishing fee | ~5% | Phase 3 |

### Example race economics

```
Total bets:     100,000 RWF
Rake (5%):        5,000 RWF  → platform
Net pool:        95,000 RWF  → winners

If Win bettor pool on Ruby Rush = 20,000 RWF (20% of win bets)
  and Ruby wins:
  Payout multiplier ≈ 95,000 × (user_bet / 20,000) for win pool share
  (Exact split depends on bet type pools)
```

---

## 9. Regulatory positioning

> **This product is gambling under Rwanda Law 58/2011** when real money is involved. Plan for **RDB (Rwanda Development Board)** licensing — Category E (Internet gaming) or equivalent. Contact: **NLGC@rdb.rw**. Gross gambling revenue tax: **40%** (2025 reform).

### Launch strategy

| Market | Approach |
|--------|----------|
| **Development** | Mock wallet, no real money — full product demo |
| **Rwanda production** | RDB license + MoMo integration + responsible gaming |
| **Kenya / EAC** | M-Pesa rails, local license path |
| **Crypto** | USDT optional; offshore users |

### Required compliance features (before real money)

- [ ] 18+ age gate + ID verification hook
- [ ] Self-exclusion & deposit limits
- [ ] Responsible gaming messaging
- [ ] Transaction reporting for regulator
- [ ] No MoMo deposits without licensed status (2024 Gambling Policy)

### Umukino vs Marble Circuit (legal)

| | Umukino | Marble Circuit |
|---|---------|----------------|
| Mechanism | Player decisions | Random seed / physics chaos |
| Positioning | Skill tournament | Licensed betting product |
| Launch without license | Gray — tournaments only | **Not recommended** |

---

## 10. System architecture

```
                         ┌─────────────────┐
                         │   web (Next.js)  │
                         │  Race viewer UI  │
                         └────────┬────────┘
                                  │ HTTP + WS
                         ┌────────▼────────┐
                         │   api-gateway    │
                         │   ws-gateway     │
                         └────────┬────────┘
        ┌────────────────────────┼────────────────────────┐
        │                        │                        │
┌───────▼────────┐    ┌──────────▼──────────┐    ┌────────▼────────┐
│ race-scheduler │    │   betting-engine    │    │  marble-catalog  │
│ service        │    │   service           │    │  service           │
└───────┬────────┘    └──────────┬──────────┘    └───────────────────┘
        │                        │
        │              ┌─────────▼─────────┐
        └─────────────▶│  physics-engine   │
                       │  service (WASM)   │
                       └─────────┬─────────┘
                                 │
                       ┌─────────▼─────────┐
                       │ telemetry-store   │
                       │ (Postgres + S3)   │
                       └───────────────────┘

External (Umukino platform):
  auth-service · wallet-service · notification-service
```

### Service responsibilities

| Service | Port (dev) | Responsibility |
|---------|------------|----------------|
| `web` | 3100 | Lobby, bet slip, race viewer, verify page |
| `api-gateway` | 4100 | HTTP routing, auth passthrough |
| `ws-gateway` | 3103 | Race sync, chat, live countdown |
| `race-scheduler` | 4110 | Cron races, state machine, seed commit/reveal |
| `physics-engine` | 4111 | Deterministic sim, telemetry generation |
| `betting-engine` | 4112 | Bets, pools, settlement, limits |
| `marble-catalog` | 4113 | Marble defs, ownership, seasons, cosmetics |
| `race-replay` | 4114 | Telemetry fetch, frame streaming (optional split) |

**Phase 1 simplification:** Merge `physics-engine` + `race-scheduler` into **`race-service`**. Merge `betting-engine` into **`race-service`** or **`wallet` adapter**. Start monolith-within-monorepo, split later.

---

## 11. Tech stack

### Core (match Umukino conventions where possible)

| Layer | Choice | Why |
|-------|--------|-----|
| Language | **TypeScript 5.x** | Shared types with Umukino, agent-friendly |
| Runtime | **Node.js 20 LTS** | NestJS ecosystem |
| HTTP API | **NestJS 10** | Same as Umukino services |
| WebSocket | **Socket.io** via ws-gateway | Proven in Umukino |
| Frontend | **Next.js 14 App Router** | SSR lobby, client race viewer |
| Race rendering | **PixiJS 8** or **Three.js** (2.5D track) | GPU sprites, smooth 60fps |
| Physics | **Rapier2D WASM** | Deterministic, fast |
| Primary DB | **PostgreSQL 16** | Races, bets, marbles |
| Cache / pubsub | **Redis 7** | Race state, countdown, chat |
| Object storage | **MinIO / S3** | Telemetry JSON (large blobs) |
| Queue (Phase 2) | **BullMQ** | Settlement retries, analytics |
| Monorepo | **npm workspaces** | `apps/*`, `packages/*` |

### DevOps

| Tool | Use |
|------|-----|
| Docker Compose | Local stack |
| GitHub Actions | CI build + push GHCR |
| Terraform (later) | Prod infra |

### Explicit non-goals for MVP

- No React Native app (PWA first)
- No on-chain settlement (optional Phase 3)
- No user-generated tracks
- No live in-play betting

---

## 12. Repository layout

```
marble-circuit/
├── README.md                 ← this file
├── docker-compose.yml
├── package.json              ← npm workspaces root
├── .env.example
├── apps/
│   ├── web/                  ← Next.js frontend
│   ├── api-gateway/
│   ├── ws-gateway/
│   ├── race-service/         ← scheduler + physics + lifecycle (MVP monolith)
│   ├── betting-service/      ← split when needed
│   └── marble-service/       ← roster, ownership, cosmetics
├── packages/
│   ├── shared-types/         ← Race, Bet, Marble, Telemetry types
│   ├── shared-events/        ← Redis + WS event names
│   ├── physics-core/         ← Rapier sim — imported by race-service AND verify pkg
│   ├── track-data/           ← Track configs (JSON)
│   └── verify/               ← CLI + lib for provably fair check
├── scripts/
│   ├── init-db.sql
│   ├── seed-marbles.ts
│   └── dev-all.sh
└── docs/
    ├── ARCHITECTURE.md       ← deep dives (optional)
    ├── BETTING-MATH.md
    └── REGULATORY-RW.md
```

---

## 13. Data models

### `races`

```typescript
interface Race {
  id: string;                    // e.g. "mc_847291"
  status: 'SCHEDULED' | 'BETTING_OPEN' | 'BETTING_CLOSED' | 'SIMULATING'
        | 'RACING' | 'SETTLING' | 'COMPLETE' | 'CANCELLED';
  format: 'SPRINT' | 'CIRCUIT';
  trackId: string;
  scheduledAt: string;           // ISO
  bettingClosesAt: string;
  serverSeedHash: string;        // published before bets close
  serverSeed?: string;           // revealed after complete
  clientSeeds: Record<string, string>; // userId → seed
  combinedSeed?: string;
  marbleIds: string[];           // lineup order
  results?: RaceResult[];        // sorted by position
  telemetryUrl?: string;         // S3 path
  totalPoolRwf: number;
  rakeRwf: number;
  createdAt: string;
}

interface RaceResult {
  marbleId: string;
  position: number;              // 1-based
  finishTimeMs: number;
}
```

### `bets`

```typescript
interface Bet {
  id: string;
  raceId: string;
  userId: string;
  type: 'WIN' | 'PLACE' | 'SHOW' | 'EXACTA';
  selection: string[];           // marbleIds — [1st] or [1st,2nd] for exacta
  amountRwf: number;
  status: 'HELD' | 'WON' | 'LOST' | 'REFUNDED';
  payoutRwf?: number;
  idempotencyKey: string;
  createdAt: string;
}
```

### `marbles`

```typescript
interface Marble {
  id: string;
  slug: string;                  // "ruby-rush"
  displayName: string;
  colorHex: string;
  rarity: 'COMMON' | 'RARE' | 'LEGENDARY';
  weightClass: 'LIGHT' | 'MEDIUM' | 'HEAVY';
  stats: { acceleration: number; topSpeed: number; cornering: number; recovery: number; consistency: number };
  ownerUserId?: string;
  wins: number;
  races: number;
  skinId?: string;
}
```

### `tracks`

```typescript
interface TrackConfig {
  id: string;                    // "kigali_circuit"
  displayName: string;
  lengthUnits: number;
  gravity: { x: number; y: number };
  friction: number;
  obstacles: ObstacleDef[];
  spawnPoints: { x: number; y: number }[];
  // Used by physics-core to build Rapier world
}
```

### Telemetry blob (S3 JSON)

```json
{
  "raceId": "mc_847291",
  "version": 1,
  "tickHz": 15,
  "marbles": {
    "ruby_rush_01": [
      { "t": 0, "x": 0, "y": 0, "vx": 0, "vy": 0, "a": 0 },
      { "t": 66, "x": 12.4, "y": -2.1, "vx": 180, "vy": -40, "a": 1.2 }
    ]
  }
}
```

---

## 14. API & WebSocket contracts

### REST (via api-gateway)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | — | Health check |
| GET | `/races/current` | optional | Active or next race + countdown |
| GET | `/races/:id` | optional | Race detail + results if complete |
| GET | `/races/:id/telemetry` | optional | Signed URL or frame stream meta |
| POST | `/races/:id/bets` | JWT | Place bet `{ type, selection, amountRwf, idempotencyKey }` |
| GET | `/races/:id/bets/me` | JWT | User's bets for race |
| GET | `/marbles` | — | Catalog |
| GET | `/marbles/:id` | — | Profile + history |
| GET | `/tracks` | — | Track list |
| POST | `/races/:id/verify` | — | Run verification, return `{ valid, expected, actual }` |

### WebSocket events (`marble-events` channel)

```typescript
// Server → client
'race.scheduled'      // { race, startsInMs }
'race.betting_open'   // { race, marbles, pools }
'race.pool_update'    // { raceId, pools, estimatedOdds }
'race.betting_closed' // { raceId, serverSeedHash }
'race.simulated'      // { raceId, results, serverSeed } — after reveal
'race.frame'          // { raceId, t, frames } — batched telemetry
'race.complete'       // { raceId, results, payoutsSummary }
'chat.message'        // { raceId, user, text }

// Client → server
'chat.send'           // { raceId, text }
'race.subscribe'      // { raceId }
```

---

## 15. Frontend experience

### Pages

| Route | Purpose |
|-------|---------|
| `/` | Lobby — next race, countdown, quick bet |
| `/race/[id]` | Full race view + bet slip + chat |
| `/race/[id]/verify` | Provably fair checker |
| `/marbles` | Catalog + owned marbles |
| `/marbles/[slug]` | Career stats, form chart |
| `/history` | Past races & personal bet history |
| `/store` | Skins, season pass (Phase 2) |

### Race viewer (critical path)

1. Load track assets (sprites / tilemap)
2. Subscribe WS `race.subscribe`
3. On `race.frame`, interpolate marble positions
4. Camera modes: Broadcast (auto), Follow marble, Overhead
5. Results overlay + payout toast

### Design language

- Dark base (`#0d0d1a`), neon accents per track theme
- Kigali Circuit: purple + gold (align with Umukino brand family)
- Mobile-first: bet slip bottom sheet, thumb-friendly

---

## 16. Shared platform integration

### Auth

- Validate JWT from Umukino auth-service (same `JWT_SECRET` or JWKS)
- Header: `Authorization: Bearer <token>`
- User fields: `sub`, `displayName`, `avatar`

### Wallet

All money flows through Umukino **wallet-service**:

```
POST /wallet/internal/hold      { userId, amount, reference: "bet:mc_847291:uuid" }
POST /wallet/internal/release   { reference }
POST /wallet/internal/credit    { userId, amount, reference, metadata }
```

**Do not** implement a second balance table in Marble Circuit.

### Environment

```bash
AUTH_SERVICE_URL=http://localhost:3001
WALLET_SERVICE_URL=http://localhost:3004
UMUKINO_WEB_URL=http://localhost:3000   # app switcher link
```

---

## 17. Phased build plan (for humans & AI agents)

> **AI agents:** Pick **one phase at a time**. Complete acceptance criteria before moving on. Never implement real-money settlement without compliance flags.

### Phase 0 — Scaffold (Week 1)

**Goal:** Monorepo runs; empty race loop ticks.

- [ ] npm workspaces + Docker Compose (Postgres, Redis, MinIO)
- [ ] `race-service` with cron: new race every 120s
- [ ] `shared-types`, `shared-events`
- [ ] `web` shows countdown only
- [ ] ws-gateway broadcasts `race.scheduled`

**Acceptance:** `docker compose up` → browser countdown resets every 2 min.

---

### Phase 1 — MVP betting + physics (Weeks 2–5)

**Goal:** End-to-end race with mock wallet.

- [ ] `packages/physics-core` — Rapier sim, 8 marbles, 1 track (Kigali)
- [ ] Seed commit → sim → telemetry to MinIO → reveal
- [ ] Bets: WIN, PLACE, SHOW on mock balance (in-memory or wallet mock)
- [ ] Parimutuel settlement
- [ ] Race viewer animates telemetry
- [ ] `/verify/:raceId` page

**Acceptance:** User places bet → watches race → balance updates correctly; verify page passes.

---

### Phase 2 — Production hardening (Weeks 6–8)

- [ ] Umukino wallet integration (hold/credit)
- [ ] 3 tracks, 12-marble Circuit format
- [ ] Exacta bets
- [ ] Marble catalog + 24 seeded marbles
- [ ] Race chat + spectator mode (no bet)
- [ ] Rate limits, idempotency, audit logs

---

### Phase 3 — Monetization & growth (Weeks 9–12)

- [ ] Marble ownership + store (mock → real)
- [ ] Season pass flag (reduced rake)
- [ ] Weekly Grand Prix tournament bracket
- [ ] WhatsApp share card for bets
- [ ] Head-to-head rivalry stats

---

### Phase 4 — Compliance & launch

- [ ] KYC gate, self-exclusion, deposit limits
- [ ] RDB reporting exports
- [ ] Real MTN MoMo (when licensed)
- [ ] Load test: 500 concurrent spectators / race

---

## 18. Environment variables

```bash
# ── Core ──
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/marble_circuit
REDIS_URL=redis://localhost:6379
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=marble-telemetry
S3_ACCESS_KEY=minio
S3_SECRET_KEY=minio123

# ── Services ──
API_GATEWAY_PORT=4100
WS_GATEWAY_PORT=3103
RACE_SERVICE_URL=http://localhost:4110
WEB_URL=http://localhost:3100

# ── Umukino platform ──
JWT_SECRET=shared-with-umukino
AUTH_SERVICE_URL=http://localhost:3001
WALLET_SERVICE_URL=http://localhost:3004

# ── Race config ──
RACE_INTERVAL_SEC=120
RACE_RAKE_PERCENT=5
BETTING_CLOSE_BEFORE_MS=5000
MIN_BET_RWF=100
MAX_BET_RWF=50000

# ── Compliance (prod) ──
REQUIRE_KYC=false
MOCK_WALLET=true
```

---

## 19. Local development

```bash
# Clone (when repo exists)
git clone git@github.com:YOUR_ORG/marble-circuit.git
cd marble-circuit
cp .env.example .env

# Start Umukino wallet + auth (separate terminal / compose network)
cd ../monopoly && docker compose up auth-service wallet-service postgres redis

# Start Marble Circuit
docker compose up --build

# Or dev script
./scripts/dev-all.sh
```

| Service | URL |
|---------|-----|
| Web | http://localhost:3100 |
| API | http://localhost:4100 |
| WebSocket | ws://localhost:3103 |

---

## 20. Testing strategy

| Layer | Tool | Focus |
|-------|------|-------|
| Unit | Jest | Parimutuel math, seed hashing |
| Physics | Jest + WASM | Same seed → same order (100 runs) |
| Integration | Supertest | Bet → settle flow |
| E2E | Playwright | Place bet, watch race, see payout |
| Load | k6 | 500 WS connections, pool updates |

**Golden rule test:**

```typescript
it('deterministic simulation', () => {
  const a = simulate({ seed: 'abc', track: 'kigali', marbles: LINEUP });
  const b = simulate({ seed: 'abc', track: 'kigali', marbles: LINEUP });
  expect(a.finishOrder).toEqual(b.finishOrder);
});
```

---

## 21. Competitive reference

| Product | Model | Takeaway |
|---------|-------|----------|
| **Ezugi EZ Marble Race** | RNG + pre-baked animation | Fast rounds; 5 marbles; casino integration |
| **Sportsbet.io Marble Racing** | Live studio marbles | Spectacle + real physics hype |
| **Stake / Crash games** | Provably fair hash | Seed commit pattern we adopt |
| **Jelle's Marble Runs (YouTube)** | Entertainment only | Proves audience demand for marble drama |

**Differentiator:** Named persistent marbles + ownership + Kigali-local tracks + shared Umukino wallet/community.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **Parimutuel** | Winners split the pool proportionally |
| **Rake** | Platform fee taken from pool |
| **Telemetry** | Time-series positions for animation replay |
| **Server seed** | Secret randomness committed via hash before bets |
| **Combined seed** | server_seed + client seeds → sim input |
| **Sprint / Circuit** | 8 vs 12 marble race formats |
| **Exacta** | Bet on 1st and 2nd in exact order |

---

## Quick reference for AI agents

**You are building:** A NestJS + Next.js marble racing betting platform with deterministic Rapier physics, parimutuel settlement, and provably fair seeds.

**Start here:** Phase 0 scaffold → Phase 1 physics + WIN bets + telemetry viewer.

**Do not:** Use client physics for outcomes; duplicate wallet balances; ship live in-play betting in MVP; launch real-money in Rwanda without license flag.

**Shared with Umukino:** Auth JWT, wallet-service, user IDs, design tokens (optional).

**Questions?** See `docs/` folder or Umukino repo `docs/marble-circuit/` for updates to this spec.

---

*Last updated: May 2026 · Product spec v1.0*
