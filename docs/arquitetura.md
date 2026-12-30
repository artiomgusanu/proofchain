# Arquitetura

```mermaid
flowchart LR
  web[Página Web] -->|HTTP/JSON| api[API]
  api -->|Prisma| db[(PostgreSQL)]
  api -->|guarda o ficheiro| files[(Pasta de ficheiros)]
  worker[Worker] -->|lê a fila e grava o elo| db
  worker -->|lê o ficheiro| files
  cli[Programa de terminal] -->|HTTP/JSON| api
  worker -->|gRPC HashFile| verifier[Serviço de verificação]
```

| Parte                  | O que faz                                                                        | Onde está               |
| ---------------------- | -------------------------------------------------------------------------------- | ----------------------- |
| Página Web             | Login, envio, lista e cadeia de cada documento                                   | `frontend/`             |
| API                    | Decide quem pode fazer o quê, guarda ficheiros e regista as decisões             | `backend/src/app.js`    |
| Worker                 | De 2 em 2 segundos, regista os ficheiros novos e trata os pedidos de verificação | `backend/src/worker.js` |
| Serviço de verificação | Recebe um ficheiro em blocos e devolve o SHA-256. Não acede à base de dados      | `verifier/`             |
| Programa de terminal   | Entrar, listar, enviar e verificar. Só fala com a API                            | `client/`               |
| Código da cadeia       | Calcula e verifica os hashes. A API e o worker usam o mesmo                      | `packages/integrity/`   |
| PostgreSQL             | Utilizadores, documentos, versões e acontecimentos                               | `backend/prisma/`       |
| Pasta de ficheiros     | O conteúdo enviado, com um nome aleatório                                        | volume `files`          |

## O caminho de um ficheiro

1. O contribuidor envia o ficheiro. A API guarda-o na pasta, cria a versão 1 como `PENDING` e responde 202.
2. O worker encontra a versão, envia o ficheiro em blocos ao serviço gRPC, recebe o SHA-256 e, numa só transação, acrescenta o elo `REGISTERED` e muda o estado.
3. O auditor aprova ou rejeita. A API acrescenta o elo da decisão.
4. Ao abrir um documento, a API recalcula a cadeia e indica o primeiro elo que não coincide.

## Verificar outra vez

1. O dono ou um auditor pede a verificação. A API põe a versão na fila e responde 202.
2. O worker calcula o hash do ficheiro guardado e compara-o com o do elo `REGISTERED`.
3. Se for igual, acrescenta `VERIFIED` e mantém o estado. Se for diferente, ou se o ficheiro já não existir, acrescenta `COMPROMISED`.

Se o serviço gRPC estiver desligado, o pedido fica na fila. Uma falha do serviço não conta como ficheiro alterado.

## O que ficou de fora

O simulador de ataques, os recibos do programa de terminal e o envio de novas versões. Sem recibos, quem controlar o servidor pode recalcular a cadeia inteira sem ser detetado.
