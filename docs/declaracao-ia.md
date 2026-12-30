# Declaração de uso de IA

| Ferramenta                                                                 | Finalidade                                                                                                        | Verificação                                                                               |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| GPT (OpenAI)                                                               | Sugestão da ideia do ProofChain                                                                                   | Escolhida pelo grupo                                                                      |
| Claude (Anthropic)                                                         | Desenho do modelo de dados, e revisão e correção do esquema e do seed                                             | Escritos pelo Artiom e testados localmente                                                |
| Claude (Anthropic)                                                         | Especificação da cadeia de hashes, correções ao `verifyChain` e parte dos testes                                  | Código revisto pelo Arti e 10 testes a passar                                             |
| Antigravity (Google)                                                       | Base de dados nos testes/CI, contas e papéis, rotas de decisão e cadeia, UI de login e cadeia, OpenAPI e decisões | Código revisto e validado pelo Caçador; `lint`, `format:check`, `build` e testes a passar |
| Claude (Anthropic)                                                         | Envio de documentos: serviço, rotas e testes                                                                      | Código revisto pelo Arti e testes a passar                                                |
| Claude (Anthropic)                                                         | Correção do arranque em Docker                                                                                    | Revista pelo Arti e contentores a arrancar                                                |
| Claude (Anthropic)                                                         | Worker: registo das versões na cadeia e testes                                                                    | Código revisto pelo Arti e testes a passar                                                |
| Claude (Anthropic)                                                         | Página de documentos: lista e envio                                                                               | Código revisto pelo Arti e experimentado no browser                                       |
| Claude (Anthropic)                                                         | README, arquitetura e correções ao CONTRIBUTING                                                                   | Textos revistos pelo Arti                                                                 |
| Claude (Anthropic)                                                         | Serviço gRPC: contrato `.proto`, método `HashFile` e testes                                                       | 3 testes a passar. Revisão: por preencher                                                 |
| Claude (Anthropic)                                                         | Ligação do worker ao gRPC: envio do ficheiro em blocos e testes                                                   | 3 testes novos a passar. Revisão: por preencher                                           |
| Claude (Anthropic)                                                         | Verificar uma versão: rota, comparação no worker e testes                                                         | 9 testes novos a passar. Revisão: por preencher                                           |
| Acrescentar cada uso e o que o grupo alterou, rejeitou ou escreveu sem IA. |

## Contributos

| Elemento | Contributo                                                                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Arti     | por preencher                                                                                                                                  |
| Caçador  | PostgreSQL nos testes e CI, autenticação JWT e papéis, aprovar/rejeitar, rota da cadeia, login e página da cadeia, OpenAPI e decisões técnicas |
