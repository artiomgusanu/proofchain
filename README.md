# ProofChain

Prova quem enviou, aprovou e verificou um ficheiro, e mostra onde alguém o alterou. Projeto aplicado de Laboratório de Desenvolvimento de Software (LEI022), 2026/27.

**Estado:** só a base. Cada parte arranca vazia e ainda não há funcionalidades. Ver o [plano](docs/plano.md).

## Arrancar com Docker

Requisitos: Docker Desktop. As portas 8080, 3000, 5432 e 50051 têm de estar livres.

```bash
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
docker compose up --build -d
```

A página fica em <http://localhost:8080> e a API em <http://localhost:3000/health>.

## Desenvolver

Requisitos: Node.js 20.19 ou superior.

```bash
npm install
npm run setup               # uma vez por clone: ativa a verificação dos commits
docker compose up -d db
```

Depois, cada um no seu terminal: `npm run dev:api`, `npm run dev:web`, `npm run dev:worker` e `npm run dev:verifier`. Antes de um Pull Request, correr `npm run check`.

As regras de código, commits e branches estão em [CONTRIBUTING.md](CONTRIBUTING.md).

## Estrutura

```text
backend/              API, worker e Prisma
verifier/             Serviço gRPC
frontend/             Página em React
client/               Programa de terminal
packages/integrity/   Código da cadeia, partilhado
docs/                 Plano, arquitetura, decisões e declaração de IA
```
