# Nutrition — estratégias, v0.2 (01/01/2027)
Pesquisa documental inicial para o produto; não é revisão sistemática, prescrição, validação clínica ou parecer jurídico. A aprovação do nutricionista ainda está pendente. A alimentação completa não corresponde apenas a almoço e jantar.

## Referências e implicações
- Guia Alimentar brasileiro: https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_populacao_brasileira_2ed_atualizada.pdf — variedade, comida de verdade, contexto cultural, tempo, refeições em companhia e autonomia. Modelo de preferência culinária, não pontuação moral de comida.
- OMS, Healthy diet (26/01/2026): https://www.who.int/news-room/fact-sheets/detail/healthy-diet — adequação, equilíbrio, moderação e diversidade. Qualidade não se resume a calorias.
- National Academies, DRI for Energy (2023): https://www.nationalacademies.org/read/26818/chapter/2 — estimativas energéticas individuais têm incerteza; não automatizar meta a partir de peso/reloginho e não comparar ingestão parcial com necessidade diária.
- IOC REDs consensus (2023): https://bjsm.bmj.com/content/57/17/1073 — baixa disponibilidade energética pode prejudicar a saúde e desempenho; evitar compensação por exercício, restrição, incentivo a metas corporais extremas. Não usar limiar universal ou diagnóstico pelo app.
- AND/DC/ACSM, Nutrition and Athletic Performance (2016): https://pubmed.ncbi.nlm.nih.gov/26917108/ — organização da alimentação e recuperação, objetivos individuais precisam avaliação especializada. Revisar evidência mais recente antes de quantificar.
- Lei 8.234/1991: https://www.planalto.gov.br/ccivil_03/leis/1989_1994/l8234.htm — revisar escopo de assistência/prescrição antes do lançamento público.
- TACO 4ª ed.: https://nepa.unicamp.br/publicacoes/ — fonte citável com autorização de uso em apps sob atribuição; não confundir a base com receita ou recomendação.

## Políticas por objetivo
| Objetivo | Disponível no modo geral | Gate para modo quantitativo |
|---|---|---|
| Alimentação equilibrada | Explorar receitas, planejar semana, variedade, gosto, tempo, compras; composição informativa por porção fornecida | Metas opcionais e validadas; nunca obrigar números |
| Manutenção | Organizar refeições e rotina | Avaliação individual, necessidades incertas e cobertura adequada do dia |
| Hipertrofia | Organizar preparo ao redor da rotina de treino, sem compensações | Metas individualizadas aprovadas, adequação energética, distribuição nutricional e revisão |
| Recomposição corporal | Planejamento e registro não punitivo | Avaliação profissional; não prometer alteração de composição nem usar dados de exercício como meta alimentar |
| Redução de gordura | Planejamento neutro e sustentável sem gerar déficit ou porções prescritas | Avaliação profissional; metas extremas, restrições e compensações bloqueadas |
Nota: objetivos são preferências de produto; sem meta energética automática, fórmula de déficit, peso alvo ou prescrição até revisão clínica e jurídica. Nem entrada manual de meta é autorizada no protótipo. Qualquer fluxo de aprovação futuro deve verificar escopo, validade, versão, autoria e critérios de segurança; um checkbox não equivale a validação.

## Matriz de regras (sem alvos numéricos)
| ID | Regra | Fonte | Tipo | Status |
|---|---|---|---|---|
| P01 | Separar plano e consumo registrado | Briefing | Obrigatória | implementação de experiência pendente |
| P02 | Almoço+jantar é recorte, não avaliar adequação diária | WHO/DRI | Obrigatória | protótipo |
| P03 | Não gerar dieta/quantidades individualizadas; solicitação quantitative retorna review_required | DRI/IOC | Obrigatória | implementada |
| P04 | Declarou alergia → bloquear sugestões enquanto catálogo não revisado | Segurança | Obrigatória | implementada; revisar alergênicos e contaminação |
| P05 | Preferência/exclusão é respeitada em geração e troca | Briefing | Obrigatória para exclusões | implementada |
| P06 | Não ajustar ingestão de acordo com calorias de relógio/treino | IOC/DRI | Obrigatória | não há integração ainda |
| P07 | Priorizar variedade de ingredientes e categorias, respeitar cultura | WHO/Guia | Preferência | variedade preliminar, sem escore de adequação |
| P08 | Planejamento híbrido, estimativa de tempo e reaproveitamento sem presumir conservação | Guia | Preferência | etiqueta de preparo, sem modelo de validade |
| P09 | Mostrar ausência/trace como lacuna, não zero; distinguir porção crua/cozida | TACO | Obrigatória | implementada |
| P10 | Compartilhar preparação/lista somente; dados/porções privadas por pessoa na produção | Privacidade | Obrigatória | protótipo sem contas; não compartilhar saúde real |
| P11 | Permitir ocultar números; não pontuar/recompensar restrição | IOC | Obrigatória | protótipo |
| P12 | Grupos especiais, suspeita de alimentação desordenada e demais situações clínicas requerem suporte qualificado | IOC/WHO | Obrigatória | gate conservador |
| P13 | Compra estimada precisa conversão confirmada peso comestível→peso de compra | TACO/briefing | Obrigatória | implementada |
| P14 | Não inferir equivalência nutricional em trocas; recalcular após pesos informados | TACO | Obrigatória | implementada |

## Checklist antes de ativar estratégia quantitativa
- Profissional de nutrição verifica população aplicável, evidência atualizada, limites e contraindicações, cobertura de nutrientes, risco de restrição; registra aprovação, data, versão e validade.
- Definir protocolado tratamento de perfis não elegíveis e plano de suporte; teste adversarial com pedidos perigosos; não transformar metas em metas competitivas.
- Conferir dados TACO com Excel oficial, verificar unidades, notas e lacunas; complementar USDA com mapeamento por estado, não mesclar por nome.
- Definir limites com profissionais, não usar faixas universais; metas e algoritmos quantitativos permanecem bloqueados.
- Testar revisão e fluxo de usuário; registrar risco de culpa/pressão. Avaliação clínica e jurídica ainda não realizada.
