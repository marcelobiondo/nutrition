# Nutrition

Um assistente de planejamento alimentar que transforma preferências e rotina em refeições que cabem na vida real.

**Status:** protótipo DEV v0.2 publicado no Worker `nutrition-dev`, com acesso restrito. Catálogo importado em D1 exclusivo; sem persistência de dados reais de saúde. Login autenticado confirmado pelo usuário. A v0.4 prepara a persistência compartilhada, além da instalação PWA da v0.3; publicação depende de CI/CD dedicada. A tabela e a allowlist do DEV já foram preparadas.

## Executar localmente

Requer Node.js 22+.

```sh
npm ci
npm test
npm run dev
```

Abra http://127.0.0.1:4173. O DEV roda apenas no loopback; no ambiente local, todos os dados de interação são demonstrativos e descartados ao recarregar. No DEV autenticado, a semana pode ser explicitamente salva para os dois membros.

`npm run build` gera `dist/index.html` autocontido, com dados TACO e motor determinístico. A configuração `wrangler.dev.jsonc` prepara um Worker DEV isolado com assets protegidos por JWT, sem domínio, preview público, banco remoto ou ligação a produção. A configuração versionada permanece sem rota ou credenciais; a implantação real usa configuração local ignorada. Consulte o procedimento antes de publicar.

## Organização

- `src/engine.mjs`: cálculo nutricional, planejamento culinário, trocas, prévia de compras.
- `data/taco-extract.json` / `taco-micro-extract.json`: amostra de 172 registros da tabela 1 TACO, 26 campos conhecidos ou faltantes; não é uma importação integral.
- `scripts/import-taco.mjs`: normalização, preservação de proveniência e status.
- `prototype/`: UI demonstrativa e responsiva, em HTML/CSS/JS modularizado; futura migração para React/TypeScript/Carbon.
- `migrations/`: esquema inicial do catálogo para SQLite/D1; aplicado de forma manual e equivalente no D1 DEV. Não reaplicar a alteração de coluna sem conciliar o histórico de migrations.
- `src/worker.mjs`: proteção de acesso, assets e diagnóstico autenticado do D1.
- `npm run seed:catalog`: gera SQL local idempotente de carga do catálogo.
- `docs/DEPLOY-DEV.md`: checklist de configuração e publicação segura.
- `docs/NUTRITION-STRATEGIES.md`: evidências e gates clínicos.
- `PRODUCT.md`, `DESIGN.md`, `docs/ARCHITECTURE.md`: decisões de produto e implementação.
- `tests/`: testes Node, inclusive renderização com DOM simulado.

## Dados e atribuição

NEPA/UNICAMP. Tabela brasileira de composição de alimentos (TACO). 4. ed. revisada e ampliada. Campinas: NEPA-UNICAMP, 2011.
[Publicação oficial](https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf) · [Termos de uso e atribuição](https://nepa.unicamp.br/publicacoes/).

Amostra extraída do texto indexado do PDF oficial. O Excel oficial não foi obtido; validar todos os registros e notas antes de produção. Valores NA, traço e ausentes são distintos de zero. Os grupos culinários são classificação interna preliminar. Não há validação de alergênicos, medidas caseiras ou rendimento de preparo; USDA ainda não importado. As 30 combinações são ideias culinárias, não receitas completas nem planos alimentares validados.

## Limites e segurança

A aplicação não contém perfis reais, dados clínicos, tokens ou IDs privados. Não inserir dados pessoais de saúde no repositório ou protótipo. Sem cálculo de déficit, metas prescritas ou compensação por exercício; declaração de alergia bloqueia sugestões até revisão. Almoço e jantar não correspondem à alimentação diária completa. Não usar o protótipo como recomendação profissional.

Browser check pendente: o executável Chromium local não está disponível. O teste Node com DOM simulado não substitui validação visual ou teste de acessibilidade real. Build e CI não são deploy.
