# Cosibella Backend

Aplikacja backendowa w **Node.js + TypeScript**, która synchronizuje zamówienia i dokumenty z API IdoSell,
zapisuje je w PostgreSQL i udostępnia własne endpointy REST.

## Architektura

```mermaid
flowchart LR
  subgraph external [Zewnętrzne]
    IdoSell[IdoSell API]
  end

  subgraph app [Aplikacja Node.js]
    Cron[node-cron co 5 min]
    Sync[syncService]
    IdoSellClient[idosell/]
    API[Express REST]
  end

  DB[(PostgreSQL)]

  Cron --> Sync
  Sync --> IdoSellClient
  IdoSellClient --> IdoSell
  Sync --> DB
  API --> DB
```

### Warstwy

| Warstwa         | Opis                                                |
| --------------- | --------------------------------------------------- |
| `src/idosell/`  | Klient HTTP do IdoSell (search zamówień, dokumenty) |
| `src/sync/`     | Orkiestracja synchronizacji co 5 minut              |
| `src/entities/` | Encje TypeORM (`orders`, `documents`)               |
| `src/app.ts`    | Express — endpointy REST                            |

### Przepływ synchronizacji

1. `POST /orders/orders/search` — pobranie wszystkich zamówień (paginacja).
2. Dla każdego zamówienia: `GET /orders/documents` × 2 (`sales_confirmation`, `vat_invoice`).
3. Upsert do PostgreSQL. Zamówienia bez faktury są zapisywane; wpisy API z `errors.faultCode` są odfiltrowywane.

### Baza danych

- **orders** — `id` (orderId), `serial_number`, `products_cost`, `synced_at`, `cost_manually_edited`
- **documents** — `id` (klucz z API), `order_id`, `type`, `idosell_id`, `document_number`
- Schemat zarządzany **migracjami TypeORM** (`synchronize: false`, migracje uruchamiane przy starcie)

### Produkcja-ready

- Migracje zamiast `synchronize`
- Mutex synchronizacji (brak równoległych runów)
- Transakcja DB per zamówienie + usuwanie nieaktualnych dokumentów
- Retry z backoff dla IdoSell (429, 5xx)
- HTTP startuje od razu; sync w tle
- Graceful shutdown (`SIGTERM` / `SIGINT`)
- Walidacja body, globalny error handler, limit rozmiaru JSON

---

## Wymagania

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (zalecane — jedna komenda)
- albo lokalnie: Node.js 22+, PostgreSQL 16+

---

## Szybki start (Docker — zalecane)

### 1. Konfiguracja

Skopiuj plik środowiskowy i uzupełnij klucz API:

```bash
cp .env.example .env
```

W `.env` ustaw `IDOSELL_API_KEY` (klucz z zadania rekrutacyjnego).

> W Dockerze `DB_HOST` z pliku `.env` jest nadpisywany na `db` przez `docker-compose.yml`.

### 2. Uruchomienie

```bash
docker compose up --build
```

Pierwszy start może potrwać ~30–60 s (build obrazu + pierwsza synchronizacja z IdoSell).

### 3. Sprawdzenie

```bash
curl http://localhost:3000/health
```

Oczekiwana odpowiedź: `{"ok":true,"db":true,"syncInProgress":false}`

```bash
curl http://localhost:3000/orders
```

```bash
curl -X PATCH http://localhost:3000/orders/{orderId} \
  -H "Content-Type: application/json" \
  -d "{\"productsCost\": 199.99}"
```

### 4. Zatrzymanie

```bash
docker compose down
```

Dane Postgresa są w wolumenie `cosibella_pg_data`. Aby usunąć też dane:

```bash
docker compose down -v
```

---

## Uruchomienie lokalne (bez Dockera)

### 1. PostgreSQL

Uruchom bazę (np. istniejący kontener):

```bash
docker run -d --name cosibella-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=cosibella \
  -p 5432:5432 \
  postgres:16
```

### 2. Zależności i build

```bash
npm install
cp .env.example .env
# uzupełnij .env — DB_HOST=localhost
npm run build
```

### 3. Start

```bash
npm start
```

### Development

```bash
npm run dev
```

### Testy

```bash
npm test
```

### Smoke test API IdoSell (bez bazy)

```bash
npm run smoke
```

---

## Zmienne środowiskowe

| Zmienna           | Opis                | Przykład                            |
| ----------------- | ------------------- | ----------------------------------- |
| `PORT`            | Port HTTP aplikacji | `3000`                              |
| `IDOSELL_DOMAIN`  | Domena sklepu demo  | `demo50-pl.yourtechnicaldomain.com` |
| `IDOSELL_API_KEY` | Klucz API IdoSell   | (z zadania)                         |
| `DB_HOST`         | Host PostgreSQL     | `localhost` / `db` (Docker)         |
| `DB_PORT`         | Port PostgreSQL     | `5432`                              |
| `DB_USER`         | Użytkownik bazy     | `postgres`                          |
| `DB_PASSWORD`     | Hasło bazy          | `postgres`                          |
| `DB_NAME`         | Nazwa bazy          | `cosibella`                         |

---

## API (własne endpointy)

| Metoda  | Endpoint      | Opis                               |
| ------- | ------------- | ---------------------------------- |
| `GET`   | `/health`     | Stan aplikacji i połączenia z bazą |
| `GET`   | `/orders`     | Lista zamówień z dokumentami       |
| `PATCH` | `/orders/:id` | Aktualizacja `productsCost`        |

Body dla `PATCH`:

```json
{ "productsCost": 123.45 }
```

`productsCost` może być `null` (wyczyszczenie wartości).

---

## Przydatne komendy Docker

```bash
# Logi aplikacji
docker compose logs -f app

# Wejście do bazy
docker exec -it cosibella-postgres psql -U postgres -d cosibella

# Liczba zsynchronizowanych rekordów
docker exec -it cosibella-postgres psql -U postgres -d cosibella -c "SELECT COUNT(*) FROM orders;"
```

---

## Struktura projektu

```
src/
├── config/env.ts       # walidacja zmiennych środowiskowych
├── entities/           # Order, Document
├── idosell/            # klient IdoSell API
├── lib/                # helpers (productsCost, sleep)
├── migrations/         # migracje TypeORM
├── sync/syncService.ts # synchronizacja
├── app.ts              # Express
├── data-source.ts      # TypeORM + PostgreSQL
└── index.ts            # start: DB → HTTP → sync w tle → cron
```

---

## Uwagi

- Przy starcie aplikacja **od razu** nasłuchuje HTTP; pierwsza synchronizacja działa **w tle**, potem powtarza się **co 5 minut**.
- `products_cost` edytowany przez `PATCH` nie jest nadpisywany przez sync (`cost_manually_edited`).
- Schemat bazy jest wersjonowany migracjami — przy przejściu ze starego `synchronize: true` uruchom `docker compose down -v` i zsynchronizuj od zera.
- Plik `.env` nie trafia do repozytorium — użyj `.env.example` jako szablonu.
