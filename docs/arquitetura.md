# Arquitetura prevista

```mermaid
flowchart LR
  web[Página Web] -->|HTTP/JSON| api[API]
  cli[Programa de terminal] -->|HTTP/JSON| api
  api --> db[(PostgreSQL)]
  worker[Worker] -->|lê a fila| db
  api -->|gRPC| verifier[Serviço de verificação]
  worker -->|gRPC| verifier
```

Completar à medida que cada parte for feita.
