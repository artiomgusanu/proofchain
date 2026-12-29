# ProofChain

Mostra quem enviou, aprovou e verificou um ficheiro, e onde alguém o alterou. Cada documento tem uma cadeia de acontecimentos, e cada elo guarda o hash do anterior. Projeto aplicado de Laboratório de Desenvolvimento de Software (LEI022), 2026/27.

## Estado

| Parte                                                       | Estado        |
| ----------------------------------------------------------- | ------------- |
| Contas, papéis e login                                      | Feito         |
| Enviar e listar documentos                                  | Feito         |
| Worker que calcula o hash e regista o ficheiro na cadeia    | Feito         |
| Aprovar ou rejeitar, e página da cadeia                     | Feito         |
| Cálculo do hash por gRPC (`verifier/`)                      | Por completar |
| Verificar outra vez um ficheiro (botão "Pedir verificação") | Por completar |
| Programa de terminal (`client/`)                            | Por completar |

## Instalar

Só é preciso o [Git](https://git-scm.com/downloads) e o [Docker Desktop](https://www.docker.com/products/docker-desktop/), que tem de estar aberto. As portas 8080, 3000, 5441 e 50051 têm de estar livres.

1. Descarregar o projeto e criar o `.env`:

   ```bash
   git clone https://github.com/artiomgusanu/proofchain.git
   cd proofchain
   cp .env.example .env
   ```

2. Arrancar tudo. A primeira vez demora alguns minutos:

   ```bash
   docker compose up -d --build
   ```

3. Criar as tabelas e as contas de demonstração, uma vez por instalação:

   ```bash
   docker compose exec backend npm run db:deploy
   docker compose exec -e SEED_PASSWORD=demo-proofchain backend npm run db:seed
   ```

4. Abrir <http://localhost:8080>.

Para parar, `docker compose down`. Os dados ficam guardados.

## Contas de demonstração

A palavra-passe de todas é `demo-proofchain`. São só para uso local.

| Email                       | Papel        | O que pode fazer                            |
| --------------------------- | ------------ | ------------------------------------------- |
| `marta@proofchain.test`     | Contribuidor | Enviar documentos e ver os seus             |
| `tiago@proofchain.test`     | Contribuidor | O mesmo, mas não vê os da Marta             |
| `auditoria@proofchain.test` | Auditor      | Ver todos os documentos, aprovar e rejeitar |

## Experimentar

1. Entrar como Marta e enviar um ficheiro. Em poucos segundos passa de "Pendente" a "Registado".
2. Sair e entrar como Tiago. O documento da Marta não aparece.
3. Sair, entrar como auditor, abrir a cadeia e aprovar. Aparece o segundo elo, ligado ao primeiro.

## Desenvolver

Além do Docker, é preciso o Node.js 20.19 ou superior. Com o `.env` já criado:

```bash
npm install
npm run db:generate -w backend
docker compose up -d db
npm run db:deploy -w backend
npm run db:seed -w backend
npm run db:test:deploy -w backend
npm run check
```

O `npm run check` corre o estilo, a formatação, os testes e a compilação. Os testes usam uma base de dados à parte, a `proofchain_test`.

Para trabalhar no código, parar primeiro os contentores da API e do worker com `docker compose stop backend worker`. Depois, cada comando no seu terminal:

```bash
npm run dev:api
npm run dev:worker
npm run dev:web
```

A página de desenvolvimento fica em <http://localhost:5173>. As regras de código, commits e branches estão em [CONTRIBUTING.md](CONTRIBUTING.md).

## Problemas comuns

| O que aparece                                                       | Solução                                                                                                                                                        |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Copie .env.example para .env" ou "Faltam variáveis de ambiente"    | Falta o `.env`, ou é de uma versão antiga. Comparar com o `.env.example` e acrescentar o que faltar, como `JWT_SECRET`, `JWT_EXPIRES_IN` e `TEST_DATABASE_URL` |
| "The table ... does not exist"                                      | Faltam as tabelas. Repetir o passo 3 da instalação. Nos testes, `npm run db:test:deploy -w backend`                                                            |
| "Database `proofchain_test` does not exist"                         | A base de dados de testes só é criada com um volume novo. Correr `docker compose exec db createdb -U proofchain proofchain_test`                               |
| "Unable to start a transaction in the given time", ou testes lentos | No Windows, `localhost` pode demorar a ligar. No `.env`, usar `127.0.0.1` em `DATABASE_URL` e `TEST_DATABASE_URL`                                              |
| Um documento fica sempre "Pendente"                                 | Ver o erro com `docker compose logs worker`. A API e o worker têm de correr os dois em Docker, ou os dois com `npm run dev`, para usarem a mesma pasta         |
| "port is already allocated"                                         | Outro programa usa a porta. Fechar esse programa, ou um `npm run dev` esquecido                                                                                |

## Estrutura

```text
backend/              API, worker e Prisma
frontend/             Página em React
packages/integrity/   Cálculo e verificação da cadeia
verifier/             Serviço gRPC (por completar)
client/               Programa de terminal (por completar)
docs/                 Documentação
```

Mais em [arquitetura](docs/arquitetura.md), [modelo de dados](docs/modelo-dados.md), [rotas da API](docs/openapi.yaml), [decisões](docs/decisoes/README.md), [plano](docs/plano.md) e [declaração de IA](docs/declaracao-ia.md).
