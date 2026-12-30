# ProofChain

Regista quem enviou, aprovou e verificou um ficheiro, e deteta se alguém o alterou. Projeto de LDS (LEI022), 2026/27.

## Instalar

É preciso o Git e o Docker Desktop aberto.

```bash
git clone https://github.com/artiomgusanu/proofchain.git
cd proofchain
cp .env.example .env
docker compose up -d --build
docker compose exec backend npm run db:deploy
docker compose exec -e SEED_PASSWORD=demo-proofchain backend npm run db:seed
```

Abrir <http://localhost:8080>. Para parar, `docker compose down`.

## Contas de demonstração

A palavra-passe de todas é `demo-proofchain`.

| Email                       | Papel        |
| --------------------------- | ------------ |
| `marta@proofchain.test`     | Contribuidor |
| `tiago@proofchain.test`     | Contribuidor |
| `auditoria@proofchain.test` | Auditor      |

## Programa de terminal

É preciso o Node.js 20.19 ou superior e a aplicação a correr.

```bash
node client/src/cli.js entrar marta@proofchain.test
node client/src/cli.js enviar README.md
node client/src/cli.js listar
node client/src/cli.js verificar 1
```

O número do `verificar` é o que aparece no `listar`.

## Testes

```bash
npm install
npm run db:generate -w backend
docker compose up -d db
npm run db:test:deploy -w backend
npm run check
```

## Documentação

[Arquitetura](docs/arquitetura.md) · [Modelo de dados](docs/modelo-dados.md) · [Rotas da API](docs/openapi.yaml) · [Decisões](docs/decisoes/README.md) · [Plano](docs/plano.md) · [Declaração de IA](docs/declaracao-ia.md) · [Regras do projeto](CONTRIBUTING.md)
