# CLAUDE.md — Orbita (navegador pessoal em Electron)

Responda sempre em português do Brasil, com linguagem simples e direta.

## Antes de tudo
- Leia `PLANO.md` inteiro. Ele é a fonte da verdade: fases, critérios de aceite, segurança, modo descanso, adblock e medição.
- O visual vem de `design/` (10 telas, 10 fichas e `design-tokens.json`) e `assets/` (marca, fundos, ícones, `manifesto.json`).

## Regras fixas
1. **Uma fase por vez.** Só comece a fase seguinte quando os critérios de aceite da atual estiverem cumpridos e eu tiver confirmado. Ao fim de cada fase: rodar o app de verdade, conferir os critérios na tela, rodar `typecheck`, lint e testes, e criar uma tag no git.
2. **Interface em código.** Barras, menus, cartões, campos, botões, textos e estados são React + CSS. Assets só dão atmosfera (fundos, logo, ícone anônimo, miniatura padrão). Ícones de interface vêm da biblioteca Lucide. Nunca usar imagem no lugar de componente.
3. **Tudo visual passa por `tokens.css`.** Cores, raios, espaçamentos, desfoques e brilhos ficam em variáveis CSS num arquivo só, começando pelos valores de `design/design-tokens.json`. Conferir lado a lado com as imagens de `design/` e ajustar.
4. **Segurança desde a Fase 0** (detalhes no `PLANO.md`): `nodeIntegration` desligado, `contextIsolation` e `sandbox` ligados em toda view com conteúdo da web, IPC com lista fixa de canais e validação, URLs validadas antes de navegar, permissões negadas por padrão, nenhum erro de certificado ignorado em silêncio.
5. **Registrar decisões.** Tudo que fugir do plano, não funcionar no Electron (DRM, congelar aba etc.) ou exigir escolha entra em `DECISIONS.md`, com data. Não adicionar dependência sem anotar o motivo.
6. **Senhas e cartões não entram.** O gerenciador de senhas continua sendo o Bitwarden; nenhum dado de cartão é salvo.
7. **Nada de `assets/demo/` no build final.** Aquelas miniaturas são só para testar a roda de abas e o Ctrl+Tab.
8. **Não prometer o que não mediu.** Números de RAM, CPU e bloqueio de anúncios só valem depois de medidos, com o roteiro da seção "Medição" do plano.
9. **Plataforma:** Windows 11. Usar caminhos portáveis no código (`path`), mas testar no Windows.

## Comandos esperados (criar na Fase 0)
- `npm run dev` abre o app em desenvolvimento.
- `npm run typecheck`, `npm run lint`, `npm test`.
- `npm run build` gera o instalador (Fase 5).
