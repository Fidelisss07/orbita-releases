# Tela 06 — Configuracoes

## 1. Objetivo
Exibir ajustes de descanso, proteção, busca, dock e aparência.

## 2. Layout
Referência: `design/06-configuracoes.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Marca x 2,5%, y 4%, l 9%, a 7%; navegação à esquerda x 2,7%, y 15%, l 15%, a 51%.
- Cartão Modo descanso x 19,6%, y 13,6%, l 36,3%, a 43,6%; Bloqueio x 57,5%, y 13,6%, l 40%, a 43,6%.
- Três linhas de ajustes: x 19,6%, l 77,8%, y 61%, 70,3%, 79,3%; a 8,6% cada.
- Indicadores x 1,9% e 19,8%, y 91,7%, a 4,8%.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Fundo | 0%, 0% | 100% × 100% | #050B13 | 0 | nenhuma | curvas suaves |
| Marca e menu | 2,5%, 4%; 2,7%, 15% | 9% × 7%; 15% × 51% | #0C1520 | 22 | #1A3546 1 px | leve |
| Configurações ativa | 2,8%, 15,2% | 14,7% × 7,4% | #0A2231 | 22 | #00E0F8 2 px | forte |
| Modo descanso / Bloqueio de anúncios | 19,6%, 13,6%; 57,5%, 13,6% | 36,3/40% × 43,6% | #0D1723 | 22 | #21475E 1 px | discreto |
| Controles de tempo | 21,3%, 27% | 33% × 13% | #0B1420 | 28 nos selects | #223C4D 1 px | nenhum |
| Nunca dormir e chips | 21,3%, 44% | 33% × 10% | #101A27 | 28 nos chips | #29485D 1 px | mínimo |
| Toggles ligados | 50%, 16,7%; 91,4%, 16,7/40/73% | 4,2% × 4,2% | #00B9E3 / branco | 24 | ciano 1 px | moderado |
| Status listas e aviso | 59,2%, 25,6/47% | 36,5% × 7,6–8% | #101C2A | 18 | #203B4D 1 px | ponto verde |
| Linhas menores | 19,6%, 61/70,3/79,3% | 77,8% × 8,6% | #0D1723 | 20 | #213A4B 1 px | mínimo |
| Amostras de cor | 83,2%, 81% | 13% × 5% | ciano, roxo, magenta, prata | circular | ativa #00E5FF 3 px | forte na ativa |
| Indicadores de rodapé | 1,9/19,8%, 91,7% | 16,4/15,2% × 4,8% | #0D1621 | 24 | #223D4F 1 px | mínimo |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- Orbita
- Configurações
- Geral
- Privacidade
- Desempenho
- Aparência
- Avançado
- Sobre
- Modo descanso
- Economize memória e mantenha o navegador leve.
- Congelar abas após
- 30 s
- Descartar abas após
- 5 min
- Nunca dormir
- WhatsApp Web
- Meet
- Bloqueio de anúncios
- Navegue sem anúncios e com mais foco.
- Listas atualizadas há 3 horas
- Bloquear vídeos automáticos
- Vídeos só serão reproduzidos quando você clicar neles.
- Motor de busca
- Escolha seu buscador padrão.
- Busca do Orbita
- Dock do rodapé
- Ative ou desative a dock de abas.
- Tema e cor de destaque
- Personalize a aparência do navegador.
- 1.248 anúncios bloqueados hoje
- RAM economizada: 1,2 GB

## 5. Ícones (equivalentes Lucide)
- settings, house, shield, zap, palette, sliders-horizontal, info, moon-star, clock, trash-2, chevron-down, x, plus, shield-check (forma aproximada), refresh-cw, play, search, dock (aproximado), memory-stick.
- WhatsApp e Meet são favicons de marca visíveis na referência; sem equivalente Lucide exato.

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png`
- `assets/fundos/bg-paginas-internas.png`

## 7. Estados visíveis
- Configurações selecionado.
- Modo descanso, bloqueio de anúncios, bloqueio de vídeos automáticos e dock ligados.
- 30 s; 5 min; Busca do Orbita selecionados.
- Listas atualizadas com indicador verde.
- Cor ciano selecionada. Não há toggle desligado visível.
