# Tela 01 — Repouso

## 1. Objetivo
Exibir o site em tela cheia deixando somente a indicação da dock do navegador.

## 2. Layout
Referência: `design/01-repouso.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Cabeçalho do site: x 3%, y 3%, l 94%, a 6%; marca à esquerda, navegação horizontal e dois ícones à direita.
- Hero: x 3%, y 12%, l 62%, a 45%; imagem abstrata à direita e chamada à esquerda.
- Duas matérias menores: x 66%, y 12% e 36%, l 31%, a 22% cada.
- Título da seção de artigos: x 3%, y 61%, l 94%, a 5%.
- Três matérias: x 3%, 35%, 66%, y 67%, l 31%, a 24%.
- Dock recolhida: linha horizontal em y 97,5%, segmento luminoso de x 47% a 53%.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Página do site | 0%, 0% | 100% × 100% | #080D14 | 0 | não visível | nenhum |
| Cabeçalho e navegação do site | 3%, 3% | 94% × 6% | texto #E9EDF4 / #929BAB | 0 | sublinhado ciano ativo 3 px | mínimo |
| Hero de matéria | 3%, 12% | 62% × 45% | #101722 | 16 | #202A36 1 px | nenhum na moldura |
| Categoria e chamada | 6,5%, 17% | 32% × 36% | #F4F6F9 / #00DCF4 | 24 nos pills | ciano 1 px, só pills | mínimo |
| Matérias laterais | 66%, 12%; 66%, 36% | 31% × 22% | #101722 | 16 | #202A36 1 px | nenhum |
| Seção e link de artigos | 3%, 61% | 94% × 5% | #F4F6F9 / #00DDF5 | 0 | nenhuma | mínimo |
| Cartões de artigos | 3%, 67%; 35%, 67%; 66%, 67% | 31% × 24% | #111722 | 16 | #202A36 1 px | nenhum |
| Indicador dock | 46,6%, 97,4% | 6,8% × 0,3% | #00E5FF | 2 | nenhuma | ciano suave |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- Orbita Tech
- Início
- Artigos
- Tutoriais
- Projetos
- Sobre
- Tecnologia
- O futuro da web, agora.
- Novas tecnologias, experiências imersivas e um navegador totalmente diferente.
- Ler artigo
- Desenvolvimento
- Boas práticas em projetos modernos
- Organize seu código, escale com segurança e evolua mais rápido.
- 7 min de leitura
- Performance
- Como deixar seu PC voando
- Dicas essenciais para extrair o máximo do seu hardware.
- 5 min de leitura
- Últimos artigos
- Ver todos
- Produtividade
- Organização digital de outro nível
- Ferramentas e hábitos para uma rotina mais focada.
- 6 min de leitura
- Games
- Otimização de jogos: guia completo
- Ajustes simples que fazem uma grande diferença.
- 8 min de leitura
- Curiosidades
- Curiosidades sobre a tecnologia
- Fatos surpreendentes que você precisa conhecer.
- 4 min de leitura

## 5. Ícones (equivalentes Lucide)
- search, sun (cabeçalho do site).
- arrow-right (Ler artigo e Ver todos).
- clock (tempo de leitura).
- Símbolo orbital: asset de marca, não é ícone Lucide.

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png` (marca Orbita Tech visível).
- Imagens editoriais pertencem à página fictícia da referência, não são assets adicionais da Parte A.

## 7. Estados visíveis
- Início com sublinhado ciano, estado ativo.
- Dock recolhida; barras nativas e abas não visíveis.
- Site nítido, sem overlay.
