# E-commerce Performance Lab API

API REST local para aulas de testes de performance com k6 e JMeter. A aplicação usa Node.js, Express e armazenamento exclusivamente em memória; não depende de banco de dados nem de serviços externos. Os dados iniciais são criados novamente a cada inicialização.

## Requisitos e instalação

- Node.js 18 ou superior e npm.

Na pasta do projeto:

```bash
npm install
npm start
```

O serviço inicia em `http://localhost:3000`. Para desenvolvimento com reinício automático: `npm run dev`.

## Usuário de demonstração e autenticação

Credenciais: `admin@ecommerce.local` / `123456`.

```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"email":"admin@ecommerce.local","password":"123456"}'
```

A resposta inclui `token` e `user`. Envie o token nas rotas protegidas usando `Authorization: Bearer <token>`. Também é possível criar uma conta com `POST /auth/register`.

## Endpoints

| Método | Rota | Acesso |
|---|---|---|
| GET | `/status` | Público |
| POST | `/auth/register` | Público |
| POST | `/auth/login` | Público |
| GET | `/auth/me` | JWT |
| GET, POST | `/categories` | POST exige JWT |
| GET | `/categories/:id` | Público |
| GET, POST | `/products` | POST exige JWT |
| GET, PATCH, DELETE | `/products/:id` | PATCH/DELETE exigem JWT |
| GET | `/products/:id/stock` | Público |
| GET | `/search/products` | Público |
| GET, DELETE | `/cart` | JWT |
| POST | `/cart/items` | JWT |
| PATCH, DELETE | `/cart/items/:productId` | JWT |
| GET, POST | `/orders` | JWT |
| GET | `/orders/:id` | JWT |
| PATCH | `/orders/:id/status` | JWT |
| GET, PATCH | `/users/me` | JWT |

As listas de produtos aceitam `category`, `minPrice`, `maxPrice`, `search`, `page` e `limit`. A busca aceita `q`, `category`, `minPrice`, `maxPrice`, `page` e `limit`. `GET /orders` aceita filtro `status`.

## Exemplos

```bash
curl 'http://localhost:3000/products?category=Computers&minPrice=500&maxPrice=5000&page=1&limit=10'
curl 'http://localhost:3000/search/products?q=notebook&category=Computers&minPrice=1000&maxPrice=5000'
curl http://localhost:3000/status
curl http://localhost:3000/cart -H 'Authorization: Bearer SEU_TOKEN'
curl -X POST http://localhost:3000/cart/items -H 'Authorization: Bearer SEU_TOKEN' -H 'Content-Type: application/json' -d '{"productId":10,"quantity":2}'
curl -X POST http://localhost:3000/orders -H 'Authorization: Bearer SEU_TOKEN'
```

Exemplo de resposta paginada: `{"items":[{"id":1,"name":"Notebook Pro 15 1","categoryId":1,"price":49.9,"stock":20,"createdAt":"..."}],"page":1,"limit":10,"total":100,"totalPages":10}`. Um pedido contém `id`, `userId`, `items`, `total`, `status` e `createdAt`.

## Swagger / OpenAPI

Abra [http://localhost:3000/api-docs](http://localhost:3000/api-docs). A especificação JSON fica em `/api-docs/openapi.json`. No Swagger UI, use **Authorize** e informe o JWT para explorar rotas protegidas.

## Testes automatizados

```bash
npm test
```

Os testes usam Jest e Supertest e executam localmente sem serviços externos.

## Testes de performance com k6

Instale o [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) e inicie a API com `npm start`. Em outro terminal PowerShell, na pasta do projeto, execute:

```powershell
k6 run .\k6\fechado.js
k6 run .\k6\aberto.js

$runId = [guid]::NewGuid().ToString()
k6 run -e TEST_RUN_ID=$runId .\k6\cadastro.js
```

O cenário fechado controla usuários virtuais com ramp-up, carga sustentada, ramp-down e think time. O cenário aberto controla a taxa de início de iterações; acompanhe `dropped_iterations` para verificar se a taxa foi sustentada. Os thresholds são exemplos e podem falhar quando a API simula degradação sob carga.

Os cenários de consulta compartilham o fluxo de autenticação e a massa `k6/data/termos.json`. O token é gerado uma vez no `setup` e compartilhado entre os usuários virtuais; `/products` é público, portanto esse fluxo não valida a autorização. Para outra API ou credenciais, informe `BASE_URL`, `USER_EMAIL` e `USER_PASSWORD` com `-e`. O cenário de cadastro exige um `TEST_RUN_ID` novo por execução para gerar e-mails únicos.

### Conceitos aplicados

| Conceito | Onde é aplicado |
|---|---|
| Ramp-up e ramp-down | `stages` em [fechado.js](./k6/fechado.js) |
| Think time | `sleep(1)` em [fechado.js](./k6/fechado.js) |
| Checks | Validações em [fluxo.js](./k6/fluxo.js) e [cadastro.js](./k6/cadastro.js) |
| Thresholds | Limites nos cenários [fechado](./k6/fechado.js), [aberto](./k6/aberto.js) e de [cadastro](./k6/cadastro.js) |
| Geração dinâmica de dados únicos | E-mail gerado com identificador da execução, VU e iteração em [cadastro.js](./k6/cadastro.js) |
| Reaproveitamento de dados | Token do login enviado na consulta em [fluxo.js](./k6/fluxo.js); a rota consultada é pública |
| Variáveis de ambiente | `BASE_URL`, `USER_EMAIL` e `USER_PASSWORD` em [fluxo.js](./k6/fluxo.js); `BASE_URL` e `TEST_RUN_ID` em [cadastro.js](./k6/cadastro.js) |
| SharedArray e massa externa | [termos.json](./k6/data/termos.json), carregado em [fluxo.js](./k6/fluxo.js) |
| Setup | Login em [fluxo.js](./k6/fluxo.js) |
| Métricas customizadas | `erros_produtos` e `duracao_produtos` em [fluxo.js](./k6/fluxo.js) |
| Modelo fechado | Quantidade de VUs controlada em [fechado.js](./k6/fechado.js) |
| Modelo aberto | Taxa de 10 iterações por segundo em [aberto.js](./k6/aberto.js) |
| Modularização | Os cenários de consulta reutilizam [fluxo.js](./k6/fluxo.js) |
