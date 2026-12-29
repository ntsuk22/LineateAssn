# Mini Shop: e-commerce checkout

A small full-stack shop. Customers browse products, manage a cart, place an order, and pay for it or cancel it.

- **Backend:** NestJS (TypeScript), PostgreSQL 17, Prisma
- **Frontend:** React, Redux Toolkit, Tailwind CSS, Vite
- **Tests:** Vitest, Supertest with a real PostgreSQL, Playwright

## Run with Docker

You need only Docker.

```sh
docker compose up --build
```

Open <http://localhost:8080>. The tables and sample products are created automatically.

To stop and delete all data: `docker compose down --volumes`

## Run without Docker

You need Node.js 22.22.3+, 24.15+ or 26, and a running PostgreSQL (tested with version 17).

1. Install the packages:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` and replace `change-me` with your PostgreSQL password. The databases do not have to exist yet.

3. Create the database, its tables and the sample products:

   ```sh
   npm run db:setup
   ```

4. Start the API and the web app:

   ```sh
   npm run dev
   ```

Open <http://localhost:5173>. The API runs on port 3000. To use another port, set `API_PORT` in `.env`.

## Tests

The tests need the `.env` file from the steps above. They use the separate database in `TEST_DATABASE_URL`, **delete the data in it**, and create its tables automatically.

```sh
npm test                          # API and web tests
npx playwright install chromium   # once, before the first browser test
npm run test:e2e                  # one complete purchase in a real browser
```

Do not run the last command at the same time as `npm test`, because both use the same database.

Other checks: `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run build`.

GitHub Actions runs all of this on every push. It also starts the Docker version and runs the browser test against it.

## What is implemented

| Requirement                                       | Where                                                                                                      |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Product catalog                                   | [products](apps/api/src/products), [catalog page](apps/web/src/catalog)                                    |
| Cart: add, remove, change quantity                | [cart in the web app](apps/web/src/cart)                                                                   |
| Subtotal and total                                | [pricing.ts](apps/api/src/cart/pricing.ts)                                                                 |
| Create and save orders                            | [orders.service.ts](apps/api/src/orders/orders.service.ts), [schema.prisma](apps/api/prisma/schema.prisma) |
| Bonus: stock limits, concurrency and transactions | [orders.service.ts](apps/api/src/orders/orders.service.ts), [tests](apps/api/test/orders.spec.ts)          |
| Bonus: order statuses                             | `PENDING` → `PAID` or `CANCELLED`; cancelling returns the items to stock                                   |
| Bonus: server-side prices                         | The browser never sends prices to be saved, only the total the customer saw, which the server compares     |

To try the special cases, use **Vintage Camera** (only one in stock) and **Wall Clock** (out of stock). Order the camera in a normal and a private window at the same time: one order succeeds, the other gets a clear message.

## Main decisions

- **Money is stored in whole cents.** Decimal numbers such as 19.99 cause rounding errors in JavaScript.
- **Total = subtotal + shipping.** The assignment does not define the difference, so I chose shipping of $5, free from $50.
- **The cart lives in the browser** and contains only product IDs and quantities. No login is needed, and prices and stock always come from the server.
- **Creating an order is one transaction.** Stock is reduced with a single `UPDATE ... WHERE stock >= quantity`, so two customers cannot buy the same last item. Products are always updated in the same sequence to avoid deadlocks.
- **A repeated request does not create a second order.** The browser sends a unique key (idempotency key) with each checkout. A PostgreSQL advisory lock makes simultaneous requests with the same key wait for each other.
- **The customer never pays an unexpected price.** If the total has changed since the customer saw it, the API refuses the order and returns the new total.
- **Order items keep a copy of the product name and price,** so old orders do not change when a product does.
- **The database has its own rules** (`CHECK` constraints), for example that stock cannot be negative. They protect the data even if the code has a bug.
- **API tests use a real PostgreSQL,** because mocks cannot show that locking works. For example, one test sends 20 orders for 5 items at the same time.

## API

| Request                       | Purpose                                              |
| ----------------------------- | ---------------------------------------------------- |
| `GET /api/products`           | List products                                        |
| `POST /api/cart/quote`        | Calculate prices for a cart, without saving anything |
| `POST /api/orders`            | Create an order                                      |
| `GET /api/orders/:id`         | Get an order                                         |
| `POST /api/orders/:id/pay`    | Pay (simulated)                                      |
| `POST /api/orders/:id/cancel` | Cancel and return the items to stock                 |
| `GET /api/health`             | Check the API and its database connection            |

Errors have the form `{ "code": "INSUFFICIENT_STOCK", "message": "...", "details": { } }`. The health check is the exception: it always returns its own status format.

## Known limits

I kept these out to focus on a reliable checkout:

- **No login.** Anyone who has an order's address can open, pay or cancel it. The IDs are random UUIDs, so they cannot be guessed in practice. "My orders" lists only orders placed in the same browser.
- **No real payment.** With a payment provider, an order would become `PAID` only after the provider confirms it.
- **Unpaid orders keep their stock** until they are cancelled. A real shop would cancel them automatically after some time.
- **The idempotency key is lost when the checkout page is reloaded.** If the connection fails and the customer reloads and orders again, there can be two orders.
- **No admin pages, product search or pages in the catalog,** and no cloud deployment.

## Use of AI

I built this project with Claude Code, an AI coding assistant. It wrote the code, tests and documentation in small steps, following a plan that I approved. I reviewed the steps, tried the application, and merged each step through a pull request.

## Project structure

```
apps/api   NestJS API; prisma/ contains the schema and migrations
apps/web   React web app
e2e        Playwright browser test
docker     nginx settings for the web container
```
