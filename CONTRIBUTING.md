# Regras do projeto

Regista quem enviou, aprovou e verificou cada ficheiro, numa cadeia de hashes que mostra onde houve uma alteração. Projeto de LDS (LEI022), feito pelo Arti e pelo Caçador. Entrega: 30 de dezembro de 2026.

Estas regras valem para as duas pessoas. As tarefas e o seu estado estão em `docs/plano.md`. O repositório começa vazio de funcionalidades: as pastas e regras abaixo dizem onde cada coisa vai ficar.

## Comandos

```bash
npm run setup          # uma vez por clone: ativa a verificação dos commits
npm run dev:verifier   # serviço gRPC
npm run dev:api        # API em http://localhost:3000
npm run dev:worker     # processa a fila
npm run dev:web        # interface em http://localhost:5173
npm run check          # estilo, formatação, testes e compilação: obrigatório antes de um PR
npm run format         # corrige a formatação
```

A base de dados arranca com `docker compose up -d db`.

## Estrutura

| Pasta                 | Responsabilidade                                                      |
| --------------------- | --------------------------------------------------------------------- |
| `packages/integrity/` | Cálculo e verificação da cadeia, e contrato gRPC. Usado por todos     |
| `backend/`            | API, worker, Prisma e testes. Um módulo por domínio em `src/modules/` |
| `verifier/`           | Serviço gRPC. Nunca acede à base de dados                             |
| `frontend/`           | React, por funcionalidade em `src/features/`                          |
| `client/`             | Programa de terminal. Só fala com a API por HTTP                      |
| `docs/`               | Plano, arquitetura, decisões e declaração de IA                       |

## Regras que não se quebram

1. **A cadeia só cresce.** Bloquear o documento, ler o último acontecimento e acrescentar o novo, tudo na mesma transação. Nunca fazer UPDATE ou DELETE num acontecimento.
2. **Uma só fórmula de hash.** Vive em `packages/integrity/`. Alterar os campos ou a ordem invalida as cadeias existentes, por isso exige acordo dos dois.
3. **O servidor decide.** Papel, dono, estado e hash nunca vêm do cliente. A interface só ajuda.
4. **A propriedade filtra-se na consulta.** O dono entra no `where` do Prisma. Um documento de outra pessoa devolve 404.
5. **O trabalho da fila pode repetir-se.** Concluir duas vezes o mesmo trabalho não pode duplicar nada.
6. **Não prometer a mais.** O sistema deteta alterações, não as impede. Não escrever "inviolável" nem "blockchain".

## Como se programa

- JavaScript com módulos ES (`import`), sem TypeScript. Node.js 20.19 ou superior.
- Nomes no código em inglês. Mensagens ao utilizador, comentários e documentação em português de Portugal.
- Rota: valida e traduz HTTP. Serviço: aplica as regras e usa o Prisma. Não misturar.
- Toda a entrada passa por um esquema Zod. Usar só os dados validados, nunca passar `req.body` ao Prisma.
- Um só tratador de erros na API. A resposta é sempre `{ status, title, detail, errors? }`.
- Nas rotas assíncronas, enviar os erros para `next`, porque o Express 4 não os apanha.
- Mais do que uma escrita relacionada: `prisma.$transaction`.
- React: componentes de função, pedidos à API só em `src/api/`, e sempre os estados de carregamento, vazio, erro e sucesso.
- Comentários explicam o porquê, não o que o código já diz.
- Fazer a solução mais simples que cumpre. Não acrescentar dependências, opções ou funcionalidades que a tarefa não pede.

| Código | Quando                                         |
| ------ | ---------------------------------------------- |
| 202    | Aceite, e o worker ainda vai processar         |
| 400    | Formato inválido                               |
| 401    | Sem sessão válida                              |
| 403    | O papel não permite                            |
| 404    | Não existe ou é de outra pessoa                |
| 409    | O estado atual não permite                     |
| 422    | Formato válido, mas viola uma regra de negócio |

## Segurança

- Segredos só no `.env`, que nunca vai para o Git. Uma variável nova entra também em `.env.example`. A aplicação não arranca se faltar um segredo.
- Não devolver nem registar palavras-passe, hashes de palavras-passe ou tokens.
- O nome original de um ficheiro nunca entra num caminho do disco.
- Não usar `dangerouslySetInnerHTML` nem SQL construído com texto.
- Material das aulas e código do professor não entram neste repositório.

## Testes

- Cada funcionalidade traz pelo menos um caso de sucesso, um de erro e um de acesso indevido.
- Uma correção começa por um teste que falha.
- Testar o comportamento pela API, e não detalhes internos.
- Nunca apagar, saltar ou enfraquecer um teste para o CI passar.

## Base de dados

- Mudar `schema.prisma` e criar uma migração: `npm run db:migrate -w backend -- --name descricao_curta`.
- Nunca editar uma migração que já esteja na `main`. Criar outra.
- Avisar o colega antes de mexer no esquema. Só há uma migração em curso de cada vez.

## Branches

A `main` está sempre a funcionar e só recebe Pull Requests. Um branch por tarefa, a partir da `main` atualizada:

```text
<tipo>/<descricao-curta>      feat/pagina-cadeia   fix/limite-envio   docs/openapi
```

Minúsculas, sem acentos nem espaços, com hífenes. Os tipos são os dos commits. Um branch dura no máximo um dia.

## Commits

```text
<tipo>(<âmbito>): <o que faz, no presente>

feat(api): acrescenta rejeição com justificação
fix(worker): evita registar o mesmo trabalho duas vezes
test(client): cobre um recibo que não coincide
```

- **Tipos:** `feat`, `fix`, `test`, `docs`, `refactor`, `style`, `build`, `ci`, `chore`.
- **Âmbitos:** `api`, `worker`, `verifier`, `integrity`, `web`, `client`, `db`, `docker`, `docs`, `repo`. É opcional.
- Em português, com minúscula inicial, sem ponto final e até 72 caracteres.
- Um commit faz uma só coisa e deixa os testes a passar.
- Se o porquê não for óbvio, explicar no corpo do commit.
- Cada pessoa faz os seus commits com a sua conta. O professor avalia o histórico dos dois.

## Manter tudo sincronizado

```bash
# antes de começar uma tarefa
git switch main
git pull --ff-only
npm install
npm run db:deploy -w backend   # quando já houver migrações
git switch -c feat/nome-da-tarefa

# antes de abrir o PR, e pelo menos uma vez por dia
git fetch origin
git merge origin/main
npm run check
git push -u origin HEAD
```

- O colega revê e aprova antes de juntar. Quem escreveu tem de conseguir explicar cada linha.
- Juntar com **Create a merge commit**, para manter os commits de cada um, e apagar o branch.
- Conflito em `package-lock.json`: aceitar a versão da `main` e correr `npm install`. Não editar à mão.
- Nunca fazer `push --force` nem reescrever a `main`.
- Ao acabar uma tarefa, marcar a caixa em `docs/plano.md` no mesmo PR.
