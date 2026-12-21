# Tela 09 — Downloads

## 1. Objetivo
Apresentar um download em andamento e quatro itens concluídos com ações.

## 2. Layout
Referência: `design/09-downloads.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Marca x 2%, y 3,5%, l 9,5%, a 7%; sidebar x 2,3%, y 13,6%, l 15,2%, a 57,6%.
- Cabeçalho x 19,8%, y 11%, l 60%, a 8%; Limpar lista x 86,7%, y 13%, l 11%, a 5,5%.
- Em andamento: título x 19,8%, y 23%, cartão y 27,2%, l 78%, a 12,4%.
- Concluídos: título y 44%, quatro linhas com x 19,8%, l 78%, a 10,2%, y 48,2/59/69,5/80,2%.
- Ações nos downloads concluídos alinhadas à direita.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Fundo | 0%, 0% | 100% × 100% | #040B12 | 0 | nenhuma | curvas ciano |
| Marca e menu | 2%, 3,5%; 2,3%, 13,6% | 9,5% × 7%; 15,2% × 57,6% | #0A151E | 24 | #143448 1 px | suave |
| Downloads ativo | 2,6%, 42,1% | 14,6% × 6,9% | #0A2532 | 22 | #00E5FF 2 px | forte |
| Cabeçalho | 19,8%, 11% | 60% × 8% | #F1F4F8 | circular no ícone | #194054 1 px | suave |
| Limpar lista | 86,7%, 13% | 11% × 5,5% | #0C1823 | 28 | #284659 1 px | mínimo |
| Download ativo | 19,8%, 27,2% | 78% × 12,4% | #0C1621 | 25 | #1A4054 1 px | suave |
| Barra progresso | 26,9%, 36% | 44% × 1,3% | trilho #3B4C5E; preenchimento #00DDF5 | 8 | nenhuma | moderado |
| Pausar / cancelar | 88,2/92,4%, 30,3% | 3,4% × 6% cada | #0C1823 | 16 | #52768A 1 px | mínimo |
| Linhas concluídas | 19,8%, y 48,2/59/69,5/80,2% | 78% × 10,2% | #0B151F | 24 | #193447 1 px | nenhum |
| Ícones arquivos | x 21,5%; em cada linha | 3,9% × 7% | cinza, magenta, vermelho, ciano | 16 | discreta | mínimo |
| Abrir / Mostrar na pasta | 68,4/78,9%; em cada linha | 8,8/13,8% × 5,5% | #0B1722 | 28 | #284657 1 px | nenhum |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- Orbita
- Geral
- Privacidade
- Desempenho
- Aparência
- Downloads
- Extensões
- Avançado
- Sobre
- Gerencie seus downloads de forma rápida e segura.
- Limpar lista
- Em andamento (1)
- GoatFilter_Setup_v2.4.0.zip
- 487 MB de 1,24 GB
- 39%
- 42,7 MB/s
- Restam 18 s
- Concluídos (4)
- wallpaper_orbita_4k.png
- 8,4 MB · Concluído há 2 minutos
- documento_projeto.pdf
- 3,1 MB · Concluído há 7 minutos
- Valorant_Tools.exe
- 142 MB · Concluído há 14 minutos
- assets_orbita.zip
- 276 MB · Concluído há 26 minutos
- Abrir (4 vezes)
- Mostrar na pasta (4 vezes)

## 5. Ícones (equivalentes Lucide)
- house, shield, zap, palette, download, puzzle, sliders-horizontal, info, trash-2, file-archive, clock, pause, x, image, file-text, app-window (substituto genérico do ícone de Windows visível), external-link, folder, ellipsis-vertical.
- Ícones de PDF e Windows na referência: equivalentes genéricos acima, sem gerar logos.

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png`
- `assets/fundos/bg-paginas-internas.png`

## 7. Estados visíveis
- Downloads selecionado no menu.
- Um download ativo a 39%, com botão de pausa e cancelamento.
- Quatro downloads concluídos, sem seleção individual.
