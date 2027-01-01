# Design — Nutrition
- Identidade provisória: laranja, neutros quentes, claro/escuro, foco em leitura e hierarquia.
- Mobile-first: calendário compacto de 7 dias, cards de almoço/jantar, ações para substituir, editar porção, fixar ou trocar. Desktop: cardápio + resumo lateral.
- Separar preparação compartilhada das porções individuais. Nunca presumir consumo. Possibilidade de ocultar números.
- Estados: sem plano, bloqueio de segurança, falta de composição/conversões, prévia de compras, integração ausente. Sem mensagens punitivas.
- A versão DEV é HTML/CSS/JS; a implementação final deve reutilizar React, TypeScript, Vite, IBM Carbon e padrões dos outros apps com tokens de tema próprios.
- Revisar antes do MVP: foco de modal, leitor de tela, contraste, alvos de toque, safe areas iOS, navegação por teclado, responsividade em dispositivos reais.

## Incremento PWA v0.3
- Navegação inferior fixa no mobile respeita safe areas; desktop mantém navegação superior.
- Calendário abre na semana atual e permite navegar entre semanas, preservando os rascunhos somente na sessão atual.
- Manifest e ícones originais; service worker network-only, sem armazenamento/caches de páginas autenticadas.
- O próximo incremento deve migrar a UI para React/TypeScript/Carbon e implementar persistência autorizada no D1. A UI atual não é o MVP final.

## Home fotográfica
Hero responsivo com foto original genérica de alimentação, WebP local, gradiente escuro para leitura, topbar transparente e navegação inferior opaca em telas pequenas. Outras telas mantêm o header padrão.

## Identidade e abertura
Símbolo monocromático de tigela com folhas, laranja coral sobre fundo marrom-escuro, no mesmo estilo dos outros aplicativos. PNGs de 180, 192 e 512 px, com margem para máscara de ícone. Splash em HTML antes da inicialização, ícone seguido pelo nome e ponto de cor; duração mínima de 1,4 s, saída de 280 ms e entrada suave da home. Respeita preferência de movimento reduzido e tema claro/escuro salvo localmente. URLs novas evitam cache do ícone N.

Tema escuro por padrão desde o primeiro quadro (HTML, splash, manifest e UI). Controle de aparência exclusivamente em Preferências, com persistência da escolha local.
