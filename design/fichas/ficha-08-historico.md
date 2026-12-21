# Tela 08 — Historico

## 1. Objetivo
Mostrar visitas agrupadas por dia e permitir localizar ou limpar dados de navegação.

## 2. Layout
Referência: `design/08-historico.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Marca x 2%, y 3%, l 10%, a 7%; sidebar x 2%, y 13%, l 14,7%, a 79%.
- Título x 19,2%, y 3%, l 42%, a 7%; limpar dados à direita x 78,3%, y 3,5%, l 20%, a 5,5%.
- Busca x 18,8%, y 12%, l 79,4%, a 5,7%.
- Grupo Hoje x 18,8%, y 21%, tabela y 25–46,6%; Ontem y 50%, tabela y 53,5–69,4%; Terça y 72%, tabela y 76,4–92,4%.
- Colunas da tabela: horário x 20,7%; favicon x 26%; título x 29%; URL x 53%; ações x 92/96%.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Fundo | 0%, 0% | 100% × 100% | #030A12 | 0 | nenhuma | ondas ciano suaves |
| Marca e sidebar | 2%, 3%; 2%, 13% | 10% × 7%; 14,7% × 79% | #0A1521 | 24 | #123A50 1 px | mínimo |
| Histórico selecionado | 2,1%, 13% | 14,6% × 7,2% | #0B2332 | 24 | #00E7FF 2 px | forte |
| Ícone e título Histórico | 19,2%, 3% | 42% × 7% | #F4F6FA / #00DFF6 | circular no ícone | #15566D 1 px | leve |
| Limpar dados | 78,3%, 3,5% | 20% × 5,5% | #0B1823 | 29 | #254456 1 px | mínimo |
| Busca | 18,8%, 12% | 79,4% × 5,7% | #0C2230 | 28 | #00DDF5 2 px | moderado |
| Cabeçalhos de dia | 18,9%, 21/50/72% | 79% × 3% | #F4F6FA / #00DEE9 | 4 no filete | nenhuma | discreto |
| Tabelas agrupadas | 18,8%, 25/53,5/76,4% | 79,4% × 21,8/16/16% | #091521 | 22 | #18516A 1 px | leve |
| Linhas e ações | dentro de tabelas | 97% × 5,3% da janela | #F1F3F6 / #BAC6D4, URLs monoespaçadas | 0 | divisórias #203D4F 1 px | nenhum |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- Orbita
- Histórico
- Favoritos
- Downloads
- Configurações
- Encontre e gerencie os sites que você visitou.
- Limpar dados de navegação
- Pesquisar no histórico
- Hoje (4 itens)
- 16:21 | Goat Filter – Trailer Oficial | https://www.youtube.com/watch?v=GoatFilter
- 15:47 | GitHub – FidelisDev | https://github.com/FidelisDev
- 14:33 | VALORANT | https://playvalorant.com/pt-br/
- 13:58 | digital vibrance valorant – Pesquisa Google | https://www.google.com/search?q=digital+vibrance+valorant
- Ontem (3 itens)
- 23:11 | Planejamento – Notion | https://www.notion.so/planejamento
- 21:08 | X – @fidelisdev | https://x.com/fidelisdev
- 20:35 | Discord | Goat Filter | https://discord.com/invite/goatfilter
- Terça, 16 de dezembro (6 itens)
- 19:42 | Figma – UI Orbita | https://www.figma.com/file/orbita-ui
- 18:17 | Drive – Assets do Projeto | https://drive.google.com/drive/folders/orbita
- 16:02 | Visual Studio Code | https://code.visualstudio.com/
- Os demais 3 itens anunciados no grupo de terça não aparecem no quadro.

## 5. Ícones (equivalentes Lucide)
- clock, star, download, settings, trash-2, search, external-link, ellipsis-vertical.
- Favicons reais visíveis de YouTube, GitHub, VALORANT, Google, Notion, X, Discord, Figma, Drive e Visual Studio Code: não são ícones Lucide; não gerar arquivos de marca.

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png`
- `assets/fundos/bg-paginas-internas.png`

## 7. Estados visíveis
- Histórico selecionado.
- Campo de busca contornado, sem texto digitado.
- Nenhuma visita selecionada; ações de abrir e mais opções visíveis em cada linha.
- Grupo de terça indica seis itens, mas somente três são visíveis.
