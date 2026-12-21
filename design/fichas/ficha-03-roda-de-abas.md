# Tela 03 — Roda de abas

## 1. Objetivo
Exibir as abas abertas em leque na dock inferior e destacar a aba sob o cursor.

## 2. Layout
Referência: `design/03-roda-de-abas.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Barra do topo ainda visível: x 1,7%, y 1,5%, l 96,6%, a 6%.
- Site ao fundo escurecido e levemente desfocado, ocupando o quadro.
- Etiqueta de hover central: x 46%, y 54%, l 8%, a 5%.
- Sete abas em arco: centros x 9, 21, 35, 50, 65, 79, 90%; y 80, 75, 71, 70, 71, 75, 80%. Rotação aproximada em graus: −17, −12, −6, 0, +6, +12, +17.
- Base em arco: x 1%, y 59%–91%; botão central x 48%, y 81%, l 4,2%, a 7,5%; contador +4 em x 96%, y 83%.
- Faixa escura inferior ocupa y 91%–100%.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Barra do topo | 1,7%, 1,5% | 96,6% × 6% | #0B151F | 32 | #167F95 1 px | suave |
| Overlay de fundo | 0%, 8% | 100% × 92% | preto azulado semitransparente | 0 | nenhuma | nenhum |
| Base curva de vidro | 1%, 59% | 98% × 32% | #071522 | curvo | #12364A 1 px | ciano central |
| Cartões laterais | centros x 9/21/35/65/79/90% | 11–13% × 18% | #0D1824 | 24 | #36596E 1 px | leve |
| Cartão atual | 42%, 60% | 16% × 20% | #0D1926 | 28 | #00E5FF 3 px | ciano forte |
| Etiqueta hover | 46%, 54% | 8% × 5% | #0A1724 | 26 | #00A7D2 1 px | suave |
| Fechar no cartão | 55,5%, 62% | 1,9% × 3,4% | #152939 | circular | #36596E 1 px | nenhum |
| Botão nova aba | 48%, 81% | 4,2% × 7,5% | #092235 | circular | #00A8DA 1 px | moderado |
| Contador extra | 95,7%, 83% | 2,9% × 5% | #0D1A26 | circular | #24667E 1 px | leve |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- orbita.dev/blog/leveza
- 37 bloqueados
- Orbita Tech (etiqueta e cartão)
- YouTube
- GitHub
- Projetos
- Tutoriais
- Design
- Downloads
- +4
- O futuro da web, agora.
- Ler artigo
- Início
- Artigos
- Tutoriais
- Projetos
- Sobre
- Tecnologia
- Novas tecnologias, experiências imersivas e um navegador totalmente diferente.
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
- Outros microtextos do fundo desfocado e das miniaturas: não identificado.

## 5. Ícones (equivalentes Lucide)
- arrow-left, arrow-right, rotate-cw, lock-keyhole, shield, minus, square, x.
- moon-star (Projetos); book-open (Tutoriais); pin (Design); download; plus; mouse-pointer-2.
- YouTube e GitHub são favicons de marcas visíveis na referência: sem equivalentes exatos em Lucide; usar favicon de site, não gerar PNG de marca.

## 6. Assets da Parte A
- `assets/logo/logo-simbolo.png`
- `assets/placeholders/miniatura-padrao.png` (fallback de aba; não identificado visivelmente no mockup).
- `assets/demo/miniaturas/demo-01.png` a `assets/demo/miniaturas/demo-08.png` (substitutos fictícios de teste para as prévias; não reprodução das marcas).

## 7. Estados visíveis
- Orbita Tech ativo, ampliado, com borda neon; cursor e x visíveis.
- Projetos com lua; condição de aba descartada sugerida pelo ícone e aparência escura; estado exato não identificado.
- Design com marcador de fixação rosa e ícone de fechar.
- +4 indica abas além das sete mostradas. A barra superior permanece aberta no mockup.
