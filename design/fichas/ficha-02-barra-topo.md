# Tela 02 — Barra topo

## 1. Objetivo
Exibir a barra superior flutuante de navegação sem uma barra de abas tradicional.

## 2. Layout
Referência: `design/02-barra-topo.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Barra superior: x 1,7%, y 1,3%, l 96,6%, a 6,1%.
- Navegação: x 3%, y 2,5%, l 10%, a 4%; endereço x 18%, y 1,8%, l 55%, a 5%; proteção x 74%, y 1,8%, l 10%.
- Controles de janela x 87%, y 2%, l 10%, a 4%.
- Cabeçalho do site logo abaixo: x 3%, y 10%, l 94%, a 5%.
- Hero e matérias: x 3/66%, y 17%, até y 60%; título de artigos y 63%; cartões y 68%–91%.
- Dock recolhida em y 97,5%.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Barra flutuante | 1,7%, 1,3% | 96,6% × 6,1% | #0B151F | 32 | #167F95 1 px | ciano suave no lado esquerdo |
| Voltar, avançar, recarregar | 3%, 2,4% | 10% × 4% | #E4EAF2; desabilitado #717C8B | 12 | nenhuma | discreto |
| Campo de endereço | 18%, 1,8% | 55% × 4,9% | #101822, texto monoespaçado #E4EAF2 | 26 | #223747 1 px | ciano discreto à esquerda |
| Proteção | 74%, 1,8% | 10,3% × 4,9% | #0D1620 | 24 | #182632 1 px | ciano mínimo |
| Divisor e controles da janela | 85,4%, 2% | 12% × 4% | #DEE6F2 | 0 | divisor #303E4C 1 px | nenhum |
| Cabeçalho site | 3%, 10% | 94% × 5% | #080D14 | 0 | sublinhado ciano | nenhum |
| Hero, destaques e artigos | 3%, 17% | 94% × 74% | #101722 | 16 | #202A36 1 px | nenhum na moldura |
| Indicador dock | 46,6%, 97,4% | 6,8% × 0,3% | #00E5FF | 2 | nenhuma | suave |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- orbita.dev/blog/leveza
- 37 bloqueados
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
- arrow-left, arrow-right, rotate-cw, lock-keyhole, shield (proteção), minus, square, x.
- search, sun, arrow-right e clock (conteúdo do site).

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png` (marca do site).

## 7. Estados visíveis
- Barra superior aberta; voltar/recarregar claros, avançar esmaecido.
- Endereço seguro indicado pelo cadeado; contador visível.
- Início ativo; dock permanece recolhida.
