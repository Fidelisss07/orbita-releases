# Tela 07 — Barra endereco

## 1. Objetivo
Exibir a busca de endereço com sugestões agrupadas sobre o site desfocado.

## 2. Layout
Referência: `design/07-barra-endereco.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Barra do topo e site ao fundo em tela cheia, desfocados; indicador da dock ao fundo no rodapé.
- Painel flutuante x 19,9%, y 1,5%, l 60,1%, a 68,7%.
- Campo ativo x 19,8%, y 1,5%, l 60,2%, a 5,9%.
- Grupo Pesquisar y 10–25%; Histórico y 27–45%; Favoritos y 46–57%; Abas abertas y 58–69%.
- Grupos separados por divisórias horizontais internas.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Fundo/overlay | 0%, 0% | 100% × 100% | #040A12 | 0 | nenhuma | nenhum |
| Painel | 19,9%, 1,5% | 60,1% × 68,7% | #0C1823 | 29 | #00B8D7 1 px | suave |
| Campo digitado | 19,8%, 1,5% | 60,2% × 5,9% | #102532, texto monoespaçado #F2F5FA | 27 | #52D7F5 1 px | moderado |
| Rótulos dos grupos | 22%, 10/27/47/59% | 50% × 3% | #CFDFED | 0 | nenhuma | nenhum |
| Primeira sugestão | 21,2%, 14,3% | 57,7% × 5,1% | #0B3443 | 22 | #00DFFF 2 px | forte |
| Segunda sugestão | 22%, 20% | 56% × 4,8% | #0C1823 | 0 | nenhuma | nenhum |
| Linhas histórico | 22%, 31–44% | 56% × 6,7% cada | #0C1823 | 0 | divisor #354B5B 1 px | nenhum |
| Linha favorito | 22%, 50% | 56% × 6% | #0C1823 | 0 | nenhuma | estrela ciano |
| Linha aba aberta | 22%, 62% | 56% × 6% | #0C1823 | 0 | nenhuma | nenhum |
| Indicador dock | 46,6%, 97,3% | 6,8% × 0,3% | #00E5FF | 2 | nenhuma | suave |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- como funciona congelar abas
- Pesquisar
- como funciona congelar abas — Pesquisar no Orbita
- como funciona congelar abas no Orbita
- Histórico
- Modo descanso: como congelar abas e economizar memória
- orbita.dev/blog/modo-descanso-congelar-abas
- há 2 dias
- Entenda o modo descanso do Orbita (congelar abas)
- youtube.com/watch?v=8kXqTz9eMwA
- há 5 dias
- Favoritos
- GitHub — Projetos
- github.com
- Abas abertas
- Orbita Tech — O futuro da web, agora.
- orbita.dev
- Trocar para esta aba
- Demais textos do fundo desfocado: não identificado.

## 5. Ícones (equivalentes Lucide)
- search, corner-down-left, clock, star, copy, panel-top, arrow-right-left (troca de aba; representação aproximada).
- Favicons YouTube e GitHub reais na referência; não gerar assets de marca.
- Barra superior de fundo: arrow-left, arrow-right, rotate-cw, minus, square, x.

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png` (favicon Orbita).
- Nenhum fundo da Parte A é visível de forma identificável; o fundo é o site desfocado.

## 7. Estados visíveis
- Campo de endereço em foco, cursor ciano após o texto.
- Primeira sugestão selecionada com contorno neon.
- Estrela de favorito preenchida; outros itens sem destaque.
- Site e barra de topo desfocados.
