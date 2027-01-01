# ADR — Fundação DEV
**Decisão:** publicar código no branch dev, mantendo main intacto até revisão. Não disponibilizar serviço sem controle de acesso.

O motor existente e o protótipo sem dependências continuam executáveis localmente. O build estático demonstra o fluxo, mas não representa o frontend React/Carbon final. Não armazenar dados pessoais, metas, refeições reais ou informações de saúde no Git. O repositório é público.

## Cloudflare
- Worker preparado: nutrition-dev, com D1 próprio apenas quando criado e autorizado. D1 exclusivo criado e vinculado em DEV; IDs remotos seguem fora do Git.
- Wrangler DEV está preparado para encaminhar assets por Worker com autenticação obrigatória; workers.dev e preview_urls desativados. Não configurar rota principal nesta fase.
- Configurar domínio DEV separado (proposta: nutrition-dev.marcelobiondo.com.br); domínio nutrition.marcelobiondo.com.br reservado para produção futura.
- Cloudflare Access com audience específica e política explícita, validar JWT de usuário via jose no Worker antes de servir os assets ou operações privadas. Não reutilizar chave, banco ou audience dos outros apps. Garantir ausência de rota de bypass e validar isolamento com duas contas.
- Transição: React/TS/Vite/Carbon + Worker API + D1 separado, testes de autorização e dados sintéticos.
- Service Bindings podem integrar Workers na mesma conta; validar autorização na origem/destino, pois contexto Access não é automaticamente herdado. Comunicar somente dados necessários e tornar exportação idempotente.
- Não há deploy automatizado neste CI.

Referências: https://developers.cloudflare.com/workers/static-assets/ ; https://developers.cloudflare.com/workers/previews/custom-domains/ ; https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/

O procedimento operacional e o seed do catálogo estão em [DEPLOY-DEV.md](DEPLOY-DEV.md).

Em 2027-01-01, o domínio DEV foi publicado com Access, D1 e upload manual. A configuração versionada continua sem rotas ou identificadores remotos; a configuração local ignorada foi usada para o deploy. Teste autenticado e deploy automático permanecem pendentes.

## Persistência DEV v0.4
Uma aplicação privada para um único domicílio explicitamente configurado. As duas identidades permitidas pelo Access devem também constar no segredo HOUSEHOLD_MEMBERS. A API compartilha somente o cardápio e porções planejadas entre os dois; dados clínicos, perfis, objetivos, alergias e consumo real não são persistidos. O controle de concorrência por revisão impede sobrescritas silenciosas. A exclusão lógica mantém somente uma revisão sem conteúdo; backups/time travel do provedor podem reter versões anteriores segundo sua política. O frontend atual continua modular HTML/JS; migração React/Carbon permanece etapa posterior.
