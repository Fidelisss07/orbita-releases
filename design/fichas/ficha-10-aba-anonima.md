# Tela 10 — Aba anonima

## 1. Objetivo
Informar o modo anônimo e oferecer busca com identidade magenta.

## 2. Layout
Referência: `design/10-aba-anonima.png`. Coordenadas x/y a partir do canto superior esquerdo, largura/altura (l/a) em % da janela de 1920 × 1080. Todas as medidas, cores e efeitos abaixo são aproximados, estimados visualmente; a referência PNG foi preservada sem reamostragem.

- Fundo escuro em toda a janela, curvas magenta nos cantos alto esquerdo e baixo direito.
- Ilustração central x 40,9%, y 17,8%, l 18,4%, a 24,7%.
- Título central x 27%, y 45%, l 46%, a 5%.
- Texto descritivo x 32,8%, y 52%, l 34,4%, a 6%.
- Campo busca x 22,8%, y 64%, l 54,4%, a 7,6%.
- Dock recolhida: linha magenta em y 97%, segmento intenso de x 46%–54%.

## 3. Componentes
Todas as posições, dimensões, cores, raios, bordas e brilhos são aproximados. Raios e bordas em px para a janela-base.

| Componente | Posição (x, y) | Tamanho (l × a) | Cor | Raio | Borda | Brilho |
|---|---|---|---|---|---|---|
| Fundo | 0%, 0% | 100% × 100% | #08040B | 0 | nenhuma | ondas magenta |
| Ilustração máscara e três cartões | 40,9%, 17,8% | 18,4% × 24,7% | #1A0B1B / #FF42C8 | 42 no frontal | #E72BAB 1–2 px | magenta moderado |
| Título | 27%, 45% | 46% × 5% | #F6F4F7 | 0 | nenhuma | mínimo |
| Descrição | 32,8%, 52% | 34,4% × 6% | #BAB4C0 | 0 | nenhuma | nenhum |
| Campo de busca | 22,8%, 64% | 54,4% × 7,6% | #1A0C1B | 46 | #FF42C8 2 px | moderado |
| Indicador dock | 46%, 96,8% | 8% × 0,3% | #FF41C5 | 2 | nenhuma | magenta forte no centro |

## 4. Textos exatos visíveis
Transcrição do mockup; quebras visuais de linha foram reunidas. Legendas microscópicas ou desfocadas ilegíveis: não identificado.

- Você está navegando de forma anônima
- Seu histórico de navegação, cookies e dados de sites não são salvos neste dispositivo.
- Pesquisar ou digitar endereço

## 5. Ícones (equivalentes Lucide)
- search.
- A máscara é ilustração decorativa fornecida como asset específico, não ícone Lucide; drama é equivalente apenas aproximado, não deve substituir a ilustração.

## 6. Assets da Parte A
- `assets/fundos/bg-anonima.png`
- `assets/icones/icone-anonimo.png`
- `assets/logo/logo-simbolo.png` está disponível globalmente, mas não aparece nesse mockup.

## 7. Estados visíveis
- Modo anônimo visualmente ativo pelo magenta.
- Campo de busca vazio; sem cursor de texto.
- Dock recolhida; nenhuma barra do navegador visível.
