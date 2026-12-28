# Plano

Entrega: quarta-feira, 30 de dezembro de 2026, até às 16h.

Uma tarefa só se marca quando os seus testes passam e o responsável a consegue explicar. O critério de cada uma está em [ProofChain-plano.pdf](ProofChain-plano.pdf).

## Feito

- [x] Arti: estrutura do repositório e Docker
- [x] Arti: modelo de dados, migração e contas de demonstração
- [x] Arti: cadeia de hashes

## Arti: o caminho do ficheiro

- [ ] Dom, 27: **Preparar o repositório para três.** Juntar o Pull Request aberto, convidar o Caniço e atualizar o CONTRIBUTING, o README e a declaração de IA.
- [ ] Seg, 28 manhã: **Serviço de envio.** Funções `createDocument` e `addVersion`: guardar o ficheiro com nome gerado e gravar tudo numa transação.
- [ ] Seg, 28 tarde: **Rotas de documentos.** Enviar, listar e ver o detalhe, com limite de 10 MB, já ligadas ao login do Caçador.
- [ ] Seg, 28 tarde: **Worker: registar.** Procurar versões por calcular, obter o hash e acrescentar `REGISTERED` à cadeia. Começa com uma função local, até o gRPC estar pronto.
- [ ] Ter, 29 manhã: **Página de documentos.** Lista e formulário de envio, com carregamento, vazio e erro.
- [ ] Ter, 29 tarde: **Página de detalhe.** Versões de um documento, com o estado de cada uma e o envio de uma versão nova. Deixa espaço para a cadeia do Caçador.
- [ ] Ter, 29 tarde: **README e arquitetura.** Instalação, contas de demonstração, problemas comuns e diagrama igual ao que foi construído.

## Caçador: quem pode fazer o quê

- [x] Dom, 27: **Preparar o computador.** Clonar, arrancar com Docker e ler o CONTRIBUTING e o modelo de dados.
- [x] Seg, 28 manhã: **Base de dados nos testes.** Acrescentar PostgreSQL à integração contínua e uma base de dados só para testes.
- [x] Seg, 28 manhã: **Contas e papéis.** Registo, login e perfil. `requireAuth` preenche `req.user` com id e role, e `requireRole` limita por papel. Pull Request até às 13h, porque o Arti depende disto.
- [x] Seg, 28 tarde: **Aprovar e rejeitar.** Só para auditores, com motivo obrigatório na rejeição, e o acontecimento acrescentado à cadeia.
- [x] Seg, 28 tarde: **Rota da cadeia.** Devolver os acontecimentos de um documento e o resultado de `verifyChain`.
- [x] Ter, 29 manhã: **Página de login.** Entrar, criar conta e sair. Inclui o ficheiro que faz os pedidos à API, usado também pelo Arti. Pull Request até às 11h.
- [x] Ter, 29 manhã: **Página da cadeia.** Linha de acontecimentos com o elo partido em destaque, e botões para decidir e pedir verificação.
- [x] Ter, 29 tarde: **OpenAPI e decisões técnicas.** Contrato de todas as rotas e uma linha por decisão, com duas razões e uma desvantagem.

## Caniço: provar que nada mudou

- [ ] Dom, 27: **Entrar no projeto.** Aceitar o convite, clonar, arrancar com Docker e ler o CONTRIBUTING e o modelo de dados.
- [ ] Seg, 28 manhã: **Serviço gRPC.** Ficheiro `.proto` e método `HashFile`, que recebe o ficheiro em blocos e devolve o SHA-256. Pull Request até às 13h, porque o worker depende disto.
- [ ] Seg, 28 tarde: **Ligar o worker ao gRPC.** Função no backend que envia o ficheiro ao serviço e substitui a função local do Arti.
- [ ] Seg, 28 tarde: **Simulador de ataques.** Comando que altera um ficheiro, falsifica um acontecimento ou recalcula a cadeia inteira.
- [ ] Ter, 29 manhã: **Verificar um ficheiro.** Rota para pedir a verificação, e worker a comparar o hash atual com o registado.
- [ ] Ter, 29 tarde: **Programa de terminal.** Comandos listar, enviar e verificar. Recalcula a cadeia e guarda um recibo com o último hash.

## Os três

- [ ] Dom, 27: **Fechar os contratos.** Os nove campos do hash, o conteúdo de `req.user`, as rotas abaixo e o método `HashFile`.
- [ ] Ter, 29 às 18h: **Parar as funcionalidades e juntar tudo.** Fazer os sete passos da demonstração, do início ao fim. À noite, só correções.
- [ ] Qua, 30 manhã: **Instalar num computador limpo.** O Caniço segue só o README. Os outros corrigem o que falhar.
- [ ] Qua, 30 manhã: **Fechar a declaração de IA.** Cada um escreve o que usou, alterou e fez sozinho.
- [ ] Qua, 30 tarde: **Ensaiar e entregar.** Demonstração cronometrada, com cada um a explicar a parte que reviu.

Se não houver Pull Request do login até às 13h de segunda, o Arti faz o login e o Caçador fica com as páginas de documentos.

## Revisões

O Arti revê o Caçador, o Caçador revê o Caniço e o Caniço revê o Arti. Cada um explica no ensaio a parte que reviu.

## Rotas

| Rota                                                                  | Responsável |
| --------------------------------------------------------------------- | ----------- |
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Caçador     |
| `GET /api/documents`, `POST /api/documents`, `GET /api/documents/:id` | Arti        |
| `POST /api/documents/:id/versions`                                    | Arti        |
| `POST /api/documents/:id/versions/:number/decision`                   | Caçador     |
| `GET /api/documents/:id/chain`                                        | Caçador     |
| `POST /api/documents/:id/versions/:number/verifications`              | Caniço      |
