# Operação DEV — Cloudflare
Status em 2027-01-01: Worker, D1, domínio e Access exclusivos publicados/configurados. A primeira implantação ocorreu manualmente via Wrangler; o build automático ainda não foi conectado.

## Recursos exclusivos
- Worker: `nutrition-dev`
- D1: `nutrition-dev-db`, binding `DB`
- Domínio: `nutrition-dev.marcelobiondo.com.br`
- Access: aplicação exclusiva desse Worker/domínio, com política Allow somente para os e-mails previamente autorizados (Marcelo e Gabi), sem Bypass ou Everyone.
- Produção (`nutrition.marcelobiondo.com.br`), Workout, Groceries e Financial permanecem intocados.

Não colocar IDs, dados pessoais, credenciais ou tokens neste repositório público. Não habilitar deploy automático até os testes de acesso. Não criar recursos pagos nem alterar as políticas das outras aplicações.

## Ordem de configuração (após login)
1. Verificar conta/zona, ausência de recursos conflitantes e plano Free. Instalar dependências (`npm ci`), executar `npm test`, `npm run seed:catalog` e validar o empacotamento com `npx wrangler deploy --dry-run --config wrangler.dev.jsonc`.
2. Criar um D1 exclusivo (dashboard ou `npx wrangler d1 create nutrition-dev-db`). Anotar ID no ambiente local/Cloudflare, não no Git. Criar uma cópia ignorada `.local/wrangler.dev.jsonc` usando caminhos absolutos para `main`, `assets.directory` e `migrations_dir` quando necessário. Adicionar `d1_databases` com binding DB, database_name nutrition-dev-db, ID real e migrations_dir do projeto. Não apontar para D1 de produção ou outro app.
3. Aplicar migrations e seed primeiro localmente; verificar contagens, estados ausentes, integridade referencial e repetição do seed. Depois repetir no banco DEV remoto com o arquivo de configuração local e flag `--remote` explícita; verificar o nome e ID antes de confirmar.
   - `npx wrangler d1 migrations apply nutrition-dev-db --config .local/wrangler.dev.jsonc --local`
   - `npx wrangler d1 execute nutrition-dev-db --config .local/wrangler.dev.jsonc --local --file .local/catalog-seed.sql`
   - Após revisão: repetir com `--remote` no lugar de `--local`.
4. Criar ou conectar exclusivamente o Worker ao branch dev, com a configuração revisada sem rotas e previews. Manter `workers_dev:false` e `preview_urls:false`. O Worker rejeita requisições por padrão, inclusive assets, sem JWT validado.
5. Proteger a aplicação inteira com Cloudflare Access (policy restrita, assinaturas RS256); configurar TEAM_DOMAIN (URL https da equipe cloudflareaccess.com, sem barra final) e POLICY_AUD (AUD exclusivo). Não reutilizar AUD dos outros apps. Configurar as variáveis no ambiente real, não no Git. Na configuração final, adicionar o custom domain exclusivamente DEV. Nunca permitir acesso anônimo.
6. Confirmar que o acesso anônimo, JWT inválido, AUD de outro app e hostnames alternativos são recusados; autenticar contas autorizadas e testar a home. A URL /api/status responde somente ao usuário autenticado e informa a contagem de registros do D1. Validar /api/status e testar sessão em janela separada. Verificar logs sem expor tokens. Sem perfis reais, ainda.
7. Depois de validar a implantação manual DEV, configurar CI/CD para branch dev com acesso de menor privilégio e sem deploy de main. Manter credenciais no ambiente seguro ou integração oficial, não no Git.

## Observações
Worker com assets estáticos não recebe necessariamente ctx.access; por isso usa validação de JWT via jose, issuer, AUD e chaves públicas do Access. O protótipo não grava dados e não inclui metas personalizadas. O futuro backend deve verificar autorização por domicílio/perfil e proteger integrações com os demais apps separadamente.

Referências:
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
- https://developers.cloudflare.com/workers/static-assets/binding/


## Registro de implantação DEV — 2027-01-01
- Cloudflare Zero Trust Free: política Nutrition DEV exclusiva, apenas dois e-mails autorizados (não versionados), sessão padrão de 24h e aplicação por hostname.
- D1 exclusivo: as três tabelas foram criadas pelo console SQL, com a coluna de proveniência de micronutrientes já incluída. O histórico Wrangler de migrations não foi inicializado: **não reaplique 0002 remotamente sem conciliar o histórico**.
- Seed executado via Wrangler remoto, 4.645 instruções; consulta independente confirmou 172 alimentos e 4.472 linhas de nutrientes.
- Worker implantado com assets protegidos, binding DB, emissor e AUD de Access definidos no ambiente, rota DEV e workers.dev/preview desativados.
- Teste HTTP sem sessão: `/` e `/api/status` devolveram 302 para Access; hostname alternativo workers.dev devolveu 404.
- Falta teste autenticado real (home e `/api/status`) e configuração de CI/CD exclusiva. Não tratar esta implantação como produção ou como sistema apto a armazenar informações clínicas.
- API token de implantação temporário, de escopo reduzido e fora do Git. Nunca guardar ou usar tokens de outros projetos. Revogar após a configuração inicial.

## CI/CD preparada (v0.3)
O job `deploy-dev` roda **somente** em push para `dev`, depois dos testes, e permanece desabilitado até a configuração explícita de credenciais. Não aplica migrations, não semeia o D1, não muda o Access nem toca produção.

1. No GitHub, crie o ambiente `nutrition-dev` em Settings → Environments e restrinja deployments ao branch `dev`.
2. Em Cloudflare, crie um **novo** token account-owned com escopo Workers especificados → nutrition-dev → Individual Workers Editor, disponível nesta conta. Sem permissão global, Zones Write, D1 Write, KV ou R2. O pipeline usa upload de versão e promoção a 100%, sem reconciliar rotas; as rotas existentes ficam mantidas. Se a API exigir permissão adicional, não aumente o escopo automaticamente.
3. Em Settings → Environments → nutrition-dev → Environment secrets, adicione:
   - `CLOUDFLARE_API_TOKEN`: o novo token (nunca cole em chat, commit, issue ou logs).
   - `CLOUDFLARE_ACCOUNT_ID`: ID da conta.
   - `NUTRITION_D1_ID`: ID do banco nutrition-dev-db.
   - `NUTRITION_TEAM_DOMAIN`: URL https da equipe Access, sem barra final.
   - `NUTRITION_POLICY_AUD`: AUD da aplicação Nutrition DEV.
4. Em Settings → Secrets and variables → Actions → Variables, crie **repository variable** `NUTRITION_DEV_DEPLOY_ENABLED` com valor `true`. Faça novo commit/push em dev; não habilite antes dos secrets.
5. Verifique o job, login autorizado, status do catálogo, recusa de acessos anônimos/host alternativo, manifest e instalação. Revogue o token se não for mais necessário; não reutilize a credencial temporária revogada da primeira implantação.

O script `scripts/configure-deploy.mjs` aceita apenas os dados necessários do ambiente e gera arquivo ignorado pelo Git, com Worker e banco DEV fixos, sem modificar o domínio. Sem configuração válida, falha antes de executar Wrangler. Referências: https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/ e https://developers.cloudflare.com/workers/authorization/workers/.

## Incremento de persistência (v0.4)
- Migração aditiva 0003 executada no console de nutrition-dev-db; conferência: 0 semanas, 172 alimentos, 4472 nutrientes. Não executar 0001/0002 novamente no remoto sem reconciliar o histórico.
- Segredo HOUSEHOLD_MEMBERS configurado diretamente no Worker DEV com os dois e-mails já autorizados pela política Nutrition DEV. O valor não é versionado em Git. A API retorna 403 se o segredo estiver ausente, malformado ou o usuário não for um membro.
- Rotas GET/PUT/DELETE /api/plans/YYYY-MM-DD (segunda-feira), validação de esquema e compare-and-swap por revisão. PUT/DELETE exigem Origin do DEV e JSON. Não salva alergias, dados clínicos, metas ou consumo; o conteúdo compartilhado é o cardápio e as porções planejadas, visíveis a ambos.
- Pipeline de versão exige confirmação de um upload do Worker nutrition-dev no output estruturado do Wrangler. As rotas e Access já existentes não são reconciliadas; o segredo se mantém no ambiente.
- Token de conta granular de 90 dias criado, restrito ao Worker nutrition-dev, transferido diretamente ao segredo do ambiente GitHub sem valor no Git. Ambiente restrito ao branch dev e variável de ativação configurada. Validação do primeiro deploy automático pendente.
- Verificar as duas identidades reais e os erros 409 simultâneos antes de habilitar uso regular. Testes locais usam SQLite e JWT sintéticos, não dados reais.
