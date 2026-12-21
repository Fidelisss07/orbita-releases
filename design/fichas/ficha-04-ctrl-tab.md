# Tela 04 — Ctrl tab

## 1. Objetivo
Permitir alternar rapidamente entre oito abas numa grade sobre o site desfocado.

## 2. Layout
Referência: `design/04-ctrl-tab.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Overlay em tela cheia.
- Ícone central x 49%, y 11%, l 2,6%, a 4,6%; título e contador x 40%, y 17%, l 20%, a 6%.
- Grade: x 5,5%, y 27%, l 89%, a 53%; quatro colunas, duas linhas; largura de cada cartão 20–22%.
- Segundo cartão realçado: x 29%, y 26,6%, l 20,5%, a 26%.
- Linha de dica x 34%, y 86%, l 32%, a 4,6%.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Overlay | 0%, 0% | 100% × 100% | #040B13 semitransparente | 0 | nenhuma | nenhum |
| Ícone alternador | 48,7%, 11% | 2,6% × 4,2% | #00DDF5 | 6 | traço ciano 2 px | suave |
| Título e contador | 40%, 16,7% | 20% × 6% | #F4F6F9 / #A9B6C8 | 0 | filetes ciano | leve |
| Cartões padrão | x 5,6/29/51/73%; y 27,5/56,5% | 20–22% × 24,5% | #0F1823 | 24 | #285368 1 px | mínimo |
| Cartão selecionado Projetos | 29%, 26,7% | 20,5% × 26,1% | #0D2235 | 26 | #00E5FF 4 px | forte |
| Cabeçalhos e favicons | topo de cada cartão | 100% × 24% do cartão | #111C29 / #F4F6F9 | 18 | nenhuma | nenhum |
| Prévias internas | abaixo do cabeçalho | 95% × 72% do cartão | variado | 12 | discreta | nenhum |
| Teclas Ctrl/Tab | 34%, 86%; 39,7%, 86% | 3,5% × 4,4% | #091923 | 10 | #008FB0 1 px | mínimo |
| Dica | 44,2%, 87% | 24% × 2% | #B8C6D7 | 0 | nenhuma | nenhum |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- Alternar abas
- 8 abas abertas
- Orbita Tech
- Projetos
- Tutoriais
- Desenvolvimento
- Sobre
- Artigos
- Downloads
- Configurações
- O futuro da web, agora.
- Ler artigo
- Sobre o Orbita
- Um navegador feito para quem busca mais.
- projeto-final.zip
- 2.4 MB · Concluído
- wallpaper-4k.png
- 1.8 MB · Concluído
- setup-orbita.exe
- 12.3 MB · Concluído
- Aparência
- Desempenho
- Ativar aceleração
- Privacidade
- Bloquear rastreadores
- Ctrl
- +
- Tab
- Solte Ctrl para abrir · Tab avança · Esc cancela
- Demais microtextos das miniaturas e do fundo: não identificado.

## 5. Ícones (equivalentes Lucide)
- copy (retângulos sobrepostos no título), box, book-open, code-xml, info, file-text, download, settings; marca orbital em asset.

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png`
- `assets/placeholders/miniatura-padrao.png` (fallback; não identificado na imagem).
- `assets/demo/miniaturas/demo-01.png` a `assets/demo/miniaturas/demo-08.png` (prévias fictícias de teste).

## 7. Estados visíveis
- Projetos (segundo cartão) selecionado, com halo e ampliação.
- Os demais cartões permanecem sem destaque intenso.
- Ctrl e Tab são representados como teclas; ordenação temporal não é verificável apenas pela imagem.
