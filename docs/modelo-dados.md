# Modelo de dados

Quatro tabelas chegam: utilizadores, documentos, versões e acontecimentos. Decidido a 26 de dezembro, a pedido do Arti.

**Por confirmar com o Caçador:** os campos e a ordem do hash. Mudá-los depois invalida as cadeias já gravadas.

## Tabelas

### User

| Campo          | Tipo                       | Notas                      |
| -------------- | -------------------------- | -------------------------- |
| `id`           | inteiro automático         | chave primária             |
| `email`        | texto                      | único                      |
| `name`         | texto                      |                            |
| `passwordHash` | texto                      | nunca sai da API           |
| `role`         | `CONTRIBUTOR` ou `AUDITOR` | por omissão, `CONTRIBUTOR` |

### Document

| Campo     | Tipo               | Notas                 |
| --------- | ------------------ | --------------------- |
| `id`      | inteiro automático | chave primária        |
| `name`    | texto              |                       |
| `ownerId` | ligação a `User`   | quem criou e pode ver |

### Version

| Campo                | Tipo                       | Notas                                                          |
| -------------------- | -------------------------- | -------------------------------------------------------------- |
| `id`                 | inteiro automático         | chave primária                                                 |
| `documentId`         | ligação a `Document`       | único em conjunto com `number`                                 |
| `number`             | inteiro                    | 1, 2, 3… dentro de cada documento                              |
| `fileName`           | texto                      | nome original, só para mostrar                                 |
| `storageKey`         | texto                      | único, nome gerado pelo servidor para guardar no disco         |
| `status`             | estado, ver abaixo         | por omissão, `PENDING`                                         |
| `createdAt`          | data e hora                | momento do envio                                               |
| `checkRequestedById` | ligação a `User`, opcional | quem pediu o cálculo do hash. Vazio quando não há nada a fazer |

### Event

Cada linha é um elo da cadeia. Só se acrescentam linhas, nunca se alteram nem apagam.

| Campo           | Tipo                 | Notas                                          |
| --------------- | -------------------- | ---------------------------------------------- |
| `id`            | inteiro automático   | chave primária                                 |
| `documentId`    | ligação a `Document` | único em conjunto com `seq`                    |
| `seq`           | inteiro              | posição na cadeia do documento, a começar em 1 |
| `type`          | tipo, ver abaixo     |                                                |
| `actorId`       | ligação a `User`     | quem provocou o acontecimento                  |
| `versionNumber` | inteiro              | versão a que se refere                         |
| `sha256`        | texto, opcional      | hash calculado do ficheiro. Vazio nas decisões |
| `note`          | texto, opcional      | motivo da rejeição, por exemplo                |
| `occurredAt`    | data e hora          | definida pela aplicação, porque entra no hash  |
| `prevHash`      | texto                | hash do elo anterior. No primeiro são 64 zeros |
| `hash`          | texto                | hash deste elo                                 |

Tipos: `REGISTERED`, `APPROVED`, `REJECTED`, `VERIFIED` e `COMPROMISED`.

## Estados de uma versão

O estado é da versão e não do documento, porque a versão 1 pode estar aprovada e a 2 ainda à espera.

| De                                   | Para                      | Quem muda | Acontecimento            |
| ------------------------------------ | ------------------------- | --------- | ------------------------ |
| (envio)                              | `PENDING`                 | API       | nenhum                   |
| `PENDING`                            | `REGISTERED`              | worker    | `REGISTERED`             |
| `REGISTERED`                         | `APPROVED` ou `REJECTED`  | auditor   | `APPROVED` ou `REJECTED` |
| `REGISTERED`, `APPROVED`, `REJECTED` | igual, se o hash coincide | worker    | `VERIFIED`               |
| `REGISTERED`, `APPROVED`, `REJECTED` | `COMPROMISED`             | worker    | `COMPROMISED`            |

`COMPROMISED` é final: corrige-se enviando uma versão nova. Se o ficheiro desaparecer do disco, a versão também fica `COMPROMISED`, com a explicação em `note`.

## Trabalho em segundo plano

Não há tabela de trabalhos. O campo `checkRequestedById` faz de fila:

1. Um envio, ou um pedido de verificação, preenche-o com o utilizador que o fez.
2. O worker procura versões com o campo preenchido e calcula o hash do ficheiro.
3. Numa só transação, bloqueia o documento, confirma que o campo continua preenchido, acrescenta o acontecimento, atualiza o estado e limpa o campo.

Se o worker parar a meio, o campo continua preenchido e o trabalho é repetido. Se for processado duas vezes, a segunda encontra o campo vazio e não faz nada. Uma versão com erro não pode impedir o worker de avançar para as seguintes.

## Hash de um acontecimento

SHA-256, em hexadecimal, do texto UTF-8 de `JSON.stringify` aplicado a uma lista com estes campos, por esta ordem:

| Ordem | Campo           | Porque entra                                    |
| ----- | --------------- | ----------------------------------------------- |
| 1     | `documentId`    | o elo não pode ser copiado para outro documento |
| 2     | `seq`           | não se pode trocar a ordem                      |
| 3     | `type`          | uma rejeição não pode passar a aprovação        |
| 4     | `actorId`       | não se pode atribuir o ato a outra pessoa       |
| 5     | `versionNumber` | a aprovação não pode passar para outra versão   |
| 6     | `sha256`        | liga o elo ao conteúdo do ficheiro              |
| 7     | `note`          | o motivo não pode ser reescrito                 |
| 8     | `occurredAt`    | a data não pode ser mudada                      |
| 9     | `prevHash`      | é o que prende este elo ao anterior             |

- `sha256` e `note` vazios entram como `""`.
- `occurredAt` entra como `toISOString()`, sempre em UTC e com milissegundos.
- `hash` não entra, porque é o resultado. O `id` também não, porque só existe depois de gravar.

Exemplo para um teste:

```text
[1,1,"REGISTERED",1,1,"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad","","2026-12-26T21:00:00.000Z","0000000000000000000000000000000000000000000000000000000000000000"]

SHA-256: 683000b44a95836334023aa64164826dcf64f0240f37faf93232c4b9c5cde7f9
```

O `sha256` do exemplo é o de um ficheiro que só contém `abc`.

## Contas de demonstração

| Nome          | Email                     | Papel         |
| ------------- | ------------------------- | ------------- |
| Marta Reis    | marta@proofchain.test     | `CONTRIBUTOR` |
| Tiago Lopes   | tiago@proofchain.test     | `CONTRIBUTOR` |
| Helena Duarte | auditoria@proofchain.test | `AUDITOR`     |

São precisos dois contribuidores para mostrar que um não vê os documentos do outro. A palavra-passe vem do `.env`, e guarda-se com Argon2id.

## Para explicar na defesa

- **Porque não há tabela de trabalhos?** Só há um tipo de tarefa e um worker, por isso um campo chega. A desvantagem é não guardar o número de tentativas nem o último erro.
- **Porque está o SHA-256 em `Event` e não em `Version`?** Para haver um só valor e estar protegido pela cadeia. A desvantagem é ser preciso procurar o acontecimento `REGISTERED` para comparar.
- **Porque há uma cadeia por documento?** Dois documentos podem avançar em simultâneo, e um problema num não afeta os outros. A desvantagem é que apagar um documento inteiro não deixa rasto nas outras cadeias.
- **Dois pedidos simultâneos podem partir a cadeia?** Não. A transação bloqueia o documento antes de ler o último elo, e a base de dados recusa um `seq` repetido.
- **O estado da versão está protegido?** Não. Quem mexer na base de dados pode mudá-lo. Em caso de dúvida, conta o que está na cadeia.

O [PDF do plano](ProofChain-plano.pdf) é anterior e fala de uma tabela de trabalhos e de um elo "Enviado". Vale este documento.
