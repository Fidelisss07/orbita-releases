# Tela 05 — Nova aba

## 1. Objetivo
Oferecer busca, atalhos e indicadores de economia em uma página de nova aba.

## 2. Layout
Referência: `design/05-nova-aba.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Fundo de ponta a ponta, ondas luminosas no alto esquerdo e baixo direito.
- Marca central x 45%, y 6,5%, l 10,5%, a 5%.
- Relógio x 40%, y 16%, l 20%, a 12%; data central y 30,5%.
- Busca x 19%, y 37%, l 62%, a 8,5%.
- Atalhos 4 × 2: x 19%, y 50%, l 62%, a 30%; espaçamento aproximado 1,2% horizontal e 2,2% vertical.
- Indicadores x 2,5% e 22,6%, y 90,5%, l 18,5% e 16,5%, a 5%.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Fundo | 0%, 0% | 100% × 100% | #050D18 | 0 | nenhuma | ondas ciano |
| Marca | 45%, 6,5% | 10,5% × 5% | #F4F6FA / #00E5FF | 0 | nenhuma | suave |
| Relógio | 40%, 16% | 20% × 12% | #F5F6FA | 0 | nenhuma | mínimo |
| Data e filetes | 36%, 29,5% | 28% × 3,5% | #EFF1F5 / #00DDF5 | 0 | nenhuma | suave nos filetes |
| Busca | 19%, 37% | 62% × 8,5% | #0D2131 | 48 | #4DE8FF 1 px | ciano leve |
| Atalhos | x 19/35/51/66,5%; y 50/66% | 14,8% × 13,8% | #0D1C28 | 28 | #294D60 1 px | leve nas curvas |
| Atalho Projetos | 19%, 50% | 14,8% × 13,8% | #092333 | 28 | #00E8FF 3 px | forte |
| Indicadores | 2,5%, 90,5%; 22,6%, 90,5% | 18,5/16,5% × 5% | #0C1723 | 23 | #1D4054 1 px | discreto |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- Orbita
- 14:37
- terça-feira, 21 de janeiro
- Pesquisar ou digitar endereço
- Projetos
- Tutoriais
- Jogos
- Vídeos
- Nuvem
- Agenda
- Produtividade
- Favoritos
- 1.248 anúncios bloqueados hoje
- RAM economizada: 1,2 GB

## 5. Ícones (equivalentes Lucide)
- search, layers, book-open, gamepad-2, square-play, cloud, calendar-days, chart-no-axes-column-increasing, star, shield, cpu.

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png`
- `assets/fundos/bg-nova-aba.png`

## 7. Estados visíveis
- Projetos com destaque ciano intenso; não é possível distinguir seleção de hover.
- Busca contornada; sem cursor de texto visível.
- Sem barra superior ou dock visível nessa referência.
