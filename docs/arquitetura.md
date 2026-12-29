# Arquitetura

As linhas a cheio já funcionam. As linhas a tracejado estão por completar.

```mermaid
flowchart LR
  web[Página Web] -->|HTTP/JSON| api[API]
  api -->|Prisma| db[(PostgreSQL)]
  api -->|guarda o ficheiro| files[(Pasta de ficheiros)]
  worker[Worker] -->|lê a fila e grava o elo| db
  worker -->|lê o ficheiro| files
  cli[Programa de terminal] -.->|HTTP/JSON| api
  worker -.->|gRPC HashFile| verifier[Serviço de verificação]
```

| Parte              | O que faz                                                              | Onde está               |
| ------------------ | ---------------------------------------------------------------------- | ----------------------- |
| Página Web         | Login, envio, lista e cadeia de cada documento                         | `frontend/`             |
| API                | Decide quem pode fazer o quê, guarda ficheiros e regista as decisões   | `backend/src/app.js`    |
| Worker             | De 2 em 2 segundos, calcula o hash dos ficheiros novos e acrescenta-os | `backend/src/worker.js` |
| Código da cadeia   | Calcula e verifica os hashes. A API e o worker usam o mesmo            | `packages/integrity/`   |
| PostgreSQL         | Utilizadores, documentos, versões e acontecimentos                     | `backend/prisma/`       |
| Pasta de ficheiros | O conteúdo enviado, com um nome aleatório                              | volume `files`          |

## O caminho de um ficheiro

1. O contribuidor envia o ficheiro. A API guarda-o na pasta, cria a versão 1 como `PENDING` e responde 202.
2. O worker encontra a versão, calcula o SHA-256 e, numa só transação, acrescenta o elo `REGISTERED` e muda o estado.
3. O auditor aprova ou rejeita. A API acrescenta o elo da decisão.
4. Ao abrir um documento, a API recalcula a cadeia e indica o primeiro elo que não coincide.

## O que está por completar

- **gRPC:** por agora, o worker calcula o hash em `backend/src/lib/hashFile.js`. Só esse ficheiro muda quando o serviço estiver pronto. O contentor `verifier` arranca, mas ainda não tem métodos.
- **Verificar outra vez:** falta comparar o ficheiro guardado com o hash registado. Até lá, uma alteração na cadeia é detetada, mas uma alteração no ficheiro não.
- **Programa de terminal:** só tem a estrutura.
