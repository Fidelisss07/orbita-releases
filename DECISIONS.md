# Decisões técnicas

Registro das escolhas feitas durante a construção, com o motivo. Mais recente embaixo.

## Fase 0 — Esqueleto (20/12/2026)

- **Electron 45.8.2** (Chromium 156, Node 24.24). Versões estáveis mais recentes no `npm` em 20/12/2026.
- **electron-vite** para compilar main, preload e interface com um comando só. Motivo: é o caminho
  mais simples para Vite + Electron com várias páginas de interface; evita configurar três builds na mão.
- **TypeScript 6** (o `npm` instalou a 6.0.3 por compatibilidade com o typescript-eslint).
- **ESLint 10 + typescript-eslint** para o lint.
- **Preloads em CommonJS (`.cjs`)**: preload com `sandbox: true` não aceita ES modules.
- **`node:sqlite` no lugar de `better-sqlite3`**: o Electron 45 já traz o SQLite embutido do Node 24
  (testado: funciona no processo principal). Assim não há módulo nativo para recompilar para o Electron
  nem para o Windows, o que simplifica muito o instalador. Se faltar algo, trocar por `better-sqlite3`.
- **Gancho de testes e2e** (`src/main/testHook.ts`): fora do app empacotado, a variável
  `ORBITA_TEST_SCRIPT` carrega um roteiro que roda dentro do processo principal. Escolhido porque o
  Playwright não conseguiu se conectar a este Electron (travava no `launch`).
- **Ambiente de desenvolvimento** desta construção: Linux em nuvem com Xvfb. O app roda de verdade
  lá, mas o uso real no Windows 11 só pode ser conferido pelo usuário.
- **Imagens de design**: a pasta `design/` não veio com as imagens (o documento só tinha as legendas).
  O visual provisório segue o texto do plano; quando as imagens forem colocadas em `design/`,
  ajustar `tokens.css`.

### Aceite da Fase 0

- [x] `npm run dev` abre a janela sem moldura e carrega um site (DuckDuckGo) — conferido sob Xvfb.
- [x] `npm run typecheck` passa.
- [x] `npm run lint` passa.

## Fase 1 — Navegar (20/12/2026)

- **Uma view de interface só (`overlay`) no lugar de uma por peça.** O plano pedia `edge`, `dock`,
  `switcher`, `omnibox` e `toast` como views separadas. Cada `WebContentsView` costuma ganhar um processo
  de renderização próprio (dezenas de MB cada), o que vai contra a meta de leveza. A view única é
  transparente, muda de tamanho conforme o que está aberto (barra do topo, localizar, aviso e pedido
  de permissão empilhados no topo; roda, seletor, barra de endereço e boas-vindas em tela cheia) e fica
  invisível quando nada está aberto. As páginas raras (histórico, downloads, configurações) são abas
  `orbita://`, criadas e fechadas sob demanda.
- **Faixas do topo e do rodapé sem view:** o processo principal lê a posição do mouse a cada 50 ms
  (`screen.getCursorScreenPoint`) só enquanto a janela está visível; minimizada, o timer para (0% de CPU).
  O estado dos botões do mouse vem dos eventos de entrada das abas, para não abrir a dock ao arrastar.
  Nenhum pixel do site fica coberto por uma faixa invisível.
- **Ctrl+Tab e a soltura do Ctrl:** testado com teclado real (xdotool no Xvfb): quando o `Ctrl+Tab` é
  bloqueado no `before-input-event` de uma aba, o Chromium descarta os próximos eventos de soltura de
  tecla daquela view, então a soltura do `Ctrl` nunca chegava. Solução: no primeiro `Ctrl+Tab` o foco
  do teclado vai para a view de interface (1 px no canto, invisível); a soltura do `Ctrl` chega lá.
  Nessa view o `Tab` não é bloqueado no processo principal (a página bloqueia no DOM). O estado do
  seletor continua todo no processo principal (`SwitcherMachine`).
- **Popups:** `window.open` com tamanho (popups de login/OAuth) vira uma janela de verdade com o
  `opener` preservado; links `target=_blank` e `window.open` sem tamanho viram abas usando
  `createWindow`, que adota o `WebContents` criado pelo Chromium e também mantém o `opener`.
  Testado com um provedor falso local (popup manda `postMessage` para a página de origem e se fecha).
  O login real com Google não pôde ser testado aqui (sem conta no ambiente de nuvem): conferir no Windows.
- **Bloqueio de popups:** o Electron não traz o bloqueador do Chrome. Regra simples: popup só abre até
  1,5 s depois de um clique ou tecla do usuário naquela aba; os outros são bloqueados com um aviso.
- **Restaurar sessão:** a aba ativa carrega na hora; as outras voltam descartadas e só carregam quando
  escolhidas (economiza RAM e deixa a abertura rápida). O histórico de voltar/avançar de cada aba é
  guardado com `navigationHistory.getAllEntries()` e restaurado com `navigationHistory.restore()`.
- **Fechar a última aba** abre uma nova aba em vez de fechar a janela.
- **Sites não abrem páginas `orbita://`**: navegação para `orbita://` só vale vinda de outra página
  interna ou digitada na barra. `file://`, `javascript:`, `data:` e esquemas desconhecidos são bloqueados;
  `mailto:` e `tel:` pedem confirmação.
- **Preloads sem imports do projeto**: preload com `sandbox: true` precisa ser um arquivo só (o build
  dividia código comum em pedaços que o sandbox não carrega). Os preloads só repassam para um canal IPC
  fixo; a lista de canais e a validação ficam no processo principal (`src/shared/ipc.ts`).
- **Erro de certificado**: página `orbita://certerror` com "Voltar para a segurança"; continuar só pelo
  botão em "Avançado", e a exceção vale para aquele host e aquele certificado até fechar o app.
- **xdotool** instalado no ambiente de teste (não é dependência do projeto) para mandar teclas reais.

### Aceite da Fase 1 (roteiro `scripts/e2e/phase1.cjs`, app real sob Xvfb, teclas reais)

- [x] Abrir 10 abas.
- [x] Trocar por atalhos: `Ctrl+1`, `Ctrl+9`, `Ctrl+3`; `Ctrl+Tab` rápido volta para a anterior sem
      mostrar o seletor; segurando, o seletor aparece e a soltura do `Ctrl` confirma — com o foco dentro
      de um campo de texto do site.
- [x] Fechar uma aba (`Ctrl+W`) e reabrir (`Ctrl+Shift+T`) na mesma posição.
- [x] Fechar o app e ver as 10 abas voltarem.
- [x] `target=_blank` vira aba; popup de login com `window.opener` funciona (provedor de teste local).
- [ ] Login com Google de verdade: não testável neste ambiente; conferir no Windows.
- [x] Zoom, localizar na página, bloqueio de `javascript:` e `file://` digitados.
- `npm outdated electron`: 45.8.2 é a mais recente.

## Fase 2 — Interface própria (20/12/2026)

- **Linha luminosa do rodapé (Tela 1)**: uma `View` nativa do Electron não desenha por cima das páginas
  (as páginas ficam em camadas próprias do compositor). A linha é a própria view de interface, que já
  está carregada, encolhida para 120×3 px no centro do rodapé quando nada mais está aberto. Some em tela
  cheia, com a dock desligada ou desligada para o site.
- **Estado dos botões do mouse**: os eventos de movimento do Chromium não trazem o estado dos botões,
  então só "apertou" e "soltou" dentro do site contam; ao ganhar foco a janela zera o estado.
- **Esc com Ctrl apertado** também cancela o seletor (antes só valia sem modificadores).
- **Campo de endereço da barra do topo** abre a barra de endereço flutuante (Ctrl+L). Assim a regra
  "a barra não some com o campo em foco" fica coberta: com o campo aberto, a barra flutuante só fecha
  com Esc, Enter ou clique fora.
- **Cores e tamanhos** de toda a interface em `src/ui/shared/tokens.css`. As imagens de referência não
  vieram no documento; quando forem colocadas em `design/`, ajustar só esse arquivo.

### Aceite da Fase 2 (roteiro `scripts/e2e/phase2.cjs`, mouse e teclado reais via xdotool) — 16/16

- [x] Repouso: só o site e a linha do rodapé.
- [x] Topo: aparece só depois de 200 ms na faixa de 6 px; passar rápido não abre; some 800 ms depois
      que o mouse sai; continua aberta com o mouse em cima.
- [x] Dock: abre depois de 150 ms na faixa do rodapé; fecha 600 ms depois que o mouse sai do leque;
      não abre com botão do mouse apertado; `Ctrl+E` abre em qualquer situação; `Esc` e clique fora fecham.
- [x] Roda: 9 cartões no leque com indicador "+N", rolagem gira, clique escolhe a aba, `x` e fixar no
      hover, aba atual destacada, descartada esmaecida com lua, fixada com marcador.
- [x] `Ctrl+Tab` funciona com o foco dentro de um campo de texto do site, e o foco volta para o campo.
- [x] `Ctrl+T` abre `orbita://newtab`.
- [x] Nenhuma interface aberta sem uso (a view de interface fica escondida ou só como a linha).
- [x] Faixa do rodapé desligada por site.

## Fase 3 — Dia a dia (20/12/2026)

- **Banco**: `node:sqlite` (embutido no Node do Electron), sem módulo nativo para compilar. Histórico,
  favoritos (com pastas), downloads e permissões ficam em `orbita.db` na pasta de dados.
- **Downloads** vão direto para a pasta Downloads do Windows, sem perguntar; nome repetido ganha
  " (1)", " (2)". Nomes são limpos de caracteres proibidos no Windows. Abas com download em andamento
  não dormem.
- **Aba anônima**: sessão separada em memória (`orbita-incognito`), não grava histórico, downloads ficam
  só na lista da sessão, permissões dadas nela não são guardadas. Ao fechar a última aba anônima, os
  dados dela (cookies, cache, armazenamento) são apagados.
- **Permissões**: notificações, câmera, microfone, localização, MIDI, área de transferência e afins
  perguntam; câmera e microfone viram uma só ("media"). A resposta pode ser lembrada por site e é
  revogável em Configurações. O resto do que é sensível é negado sem perguntar.
- **Configurações**: só caminhos de uma lista fixa podem ser alterados pela página `orbita://settings`;
  a cor de destaque precisa ser hexadecimal.
- **Páginas internas** só podem chamar os canais que precisam (ex.: limpar dados só de Configurações e
  Histórico). Sites comuns não veem a ponte `window.orbita`.
- Nos testes automáticos a câmera é falsa (`use-fake-device-for-media-stream`), ligada só quando há
  roteiro de teste e o app não está empacotado.

### Aceite da Fase 3 (roteiro `scripts/e2e/phase3.cjs`) — 12/12

- [x] Baixar um arquivo e achá-lo na lista de downloads (e no disco).
- [x] Histórico com busca; favoritar com Ctrl+D e mover para uma pasta.
- [x] Aba anônima não deixa nada no histórico nem nos cookies normais; fechar a última apaga os dados dela.
- [x] Negar a câmera num site de teste: a negativa chega ao site e continua valendo depois de reabrir
      o navegador, sem perguntar de novo.
- [x] Popup aberto sem clique do usuário é bloqueado.
- [x] Limpar cookies; Configurações mudam o motor de busca e recusam valor inválido.
- `npm outdated electron`: 45.8.2 é a mais recente.

## Fase 4 — Leveza (20/12/2026)

- **Adblock**: `@ghostery/adblocker-electron` (dependência nova: é a biblioteca indicada no plano). Listas
  prontas de anúncios e rastreadores (EasyList, EasyPrivacy, uBlock e Peter Lowe), motor salvo em
  `adblock/engine.bin` na pasta de dados e baixado de novo uma vez por dia (confere de hora em hora).
  Sem internet, usa o motor salvo.
- **Por que não `enableBlockingInSession`**: essa função registra os canais IPC globais da biblioteca a cada
  sessão, e ligar a segunda sessão (anônima) dava erro de canal repetido. O módulo `src/main/adblock/Adblock.ts`
  faz o mesmo que ela (preload cosmético, `onBeforeRequest`, `onHeadersReceived`) uma vez só, e é ali que entram
  o desligamento por site e o contador por aba. É o único lugar do projeto que registra `onBeforeRequest`.
- Os dois canais IPC da biblioteca (`@ghostery/adblocker/...`) ficam abertos para os sites, porque o preload
  cosmético roda em toda página; eles só aplicam CSS e scriptlets da própria lista na página que pediu.
  A biblioteca também liga `ELECTRON_DISABLE_SECURITY_WARNINGS` ao ser carregada (só some com avisos do console
  de desenvolvimento; as regras de segurança do projeto continuam valendo).
- **Contador**: por aba (zera a cada página nova) na barra do topo, e "bloqueados hoje" na nova aba e em
  `orbita://uso` (guardado no banco, zera à meia-noite).
- **Autoplay**: a chave `autoplay-policy=document-user-activation-required` é aplicada antes do app abrir
  (o banco agora abre antes do `ready` para ler a configuração), além da opção por aba. Mudar a opção vale
  a partir da próxima abertura.
- **Idioma**: `--lang=pt-BR`, para a interface embutida do Chromium (PDF, picture-in-picture, erros) e o
  idioma pedido aos sites ficarem em português.
- **Modo descanso** (`src/main/rest/RestMode.ts`, regras puras em `src/shared/rest.ts` com 15 testes):
  - Congela com `Page.setWebLifecycleState` (protocolo de depuração 1.3). Validado na prática: uma aba com laço
    ocupado caiu de ~22% de CPU para 0%. Se o DevTools estiver aberto e o `attach` falhar, a aba só fica acordada.
  - A aba ativa nunca é descartada, só congelada quando a janela sai de uso: assim volta em menos de 300 ms
    (medido: 20–35 ms). As outras continuam congeladas/descartadas até serem escolhidas.
  - Prioridade abaixo do normal para processos de abas congeladas, só quando nenhuma aba acordada divide o mesmo
    processo. No Linux voltar à prioridade normal exige permissão (ignorado); no Windows funciona.
  - O relógio do descanso roda a cada 10 s (e nos eventos de janela/tela); custo desprezível.
  - O Chromium já reduz os timers de abas em segundo plano; congelar corta o resto (inclusive rede e workers).

### Medição (roteiro `scripts/measure/`, 20/12/2026, Electron 45.8.2 / Chromium 156)

Feita nesta máquina de desenvolvimento (Linux, Xvfb), **não no Windows**, e comparando com o **Chromium 158 sem
extensões** (o Chrome não está disponível aqui). Memória = PSS somada de todos os processos (divide a memória
compartilhada de forma justa); CPU = tempo de CPU da árvore de processos no intervalo. Mesmas 10 abas
(Wikipédia, GitHub, G1, YouTube, Stack Overflow, MDN, BBC, UOL, Hacker News, The Verge), uma medição de cada.

| | Orbita | Chromium sem extensões | Diferença |
| --- | --- | --- | --- |
| 10 abas abertas, depois de 2 min | 1.041 MB · 5,3% CPU | 2.375 MB · 6,8% CPU | **−56% de RAM** |
| Janela oculta 5 min | 501 MB · 0,1% CPU (9 descartadas, 1 congelada) | 2.388 MB · 5,5% CPU | **−79% de RAM** |
| Voltar: aba ativa responde | 34 ms | — | meta < 300 ms |

Segunda rodada do Orbita (mesmo roteiro): 1.074 MB / 4,9% aberto, 507 MB / 0,1% oculto, volta em 36 ms.

- Meta "≥30% menos RAM com 10 abas": **passou** nesta medição. Meta "~0% de CPU minimizado": **passou** (0,1%).
- Cuidados ao ler: (1) boa parte do ganho com a janela aberta vem do adblock (122 requisições bloqueadas nessas
  abas) e do congelamento das abas em segundo plano depois de 2 min (que corta CPU, não RAM); (2) sob Xvfb sem
  gerenciador de janelas não existe "minimizar": o Orbita foi ocultado com `hide()` e a janela do Chromium foi
  tirada da tela, mas a aba da frente do Chromium continuou "visible", o que explica parte da CPU dele;
  (3) uma medição do Chromium e duas do Orbita, numa rede com proxy que derrubou algumas conexões de anúncios dos dois lados.
  **Falta repetir no Windows com o Chrome de verdade**, pelo roteiro da tela `orbita://uso`.
- Uma primeira tentativa de medir o Chromium pelo Playwright foi descartada: ele emula foco e deixa todas as
  abas "visíveis" (deu 3,5 GB e 18% de CPU, números inflados).

### Aceite da Fase 4 (roteiro `scripts/e2e/phase4.cjs`) — 15/15

- [x] Adblock bloqueia script e rastreador na rede e esconde elemento de anúncio (lista local de teste).
- [x] Desligar e religar o bloqueio por site (botão do escudo na barra do topo).
- [x] Som/vídeo não toca sem interação.
- [x] Congelar corta a CPU; aba escolhida acorda em < 300 ms e volta a rodar.
- [x] Prazos de congelar/descartar em segundo plano; abas fixadas e "nunca dormir" continuam acordadas.
- [x] Janela oculta: todas congelam (menos exceções) e a CPU total fica perto de zero; ao voltar, < 300 ms.
- [x] `orbita://uso` mostra memória, CPU, processos e registra medições.
- Listas reais: baixadas e funcionando nos 10 sites da medição (ex.: 44 bloqueios no G1, 7 no YouTube).
- **Anúncios de vídeo do YouTube: resultado inconclusivo.** Na medição a página de vídeo do YouTube carregou com
  7 requisições bloqueadas, mas o teste dedicado (`scripts/measure/youtube.cjs`, que olha `adPlacements` e o
  player em 3 vídeos) não conseguiu carregar as páginas de vídeo neste ambiente. Nenhuma promessa: testar no
  Windows assistindo a alguns vídeos.
- `npm outdated electron`: 45.8.2 é a mais recente.

## Fase 5 — Conveniência (20/12/2026)

- **PDF**: o visualizador embutido do Chromium funciona (`plugins: true`); PDFs abrem na aba, sem baixar.
  Abrir PDF/HTML do disco não entra: o plano bloqueia `file://`, por isso o instalador não associa arquivos.
- **Picture-in-picture**: o do Chromium funciona. Entrada no menu de clique direito em vídeos
  ("Picture-in-picture", além de tocar/pausar e som).
- **Perfis**: cada perfil tem a própria pasta de dados (`profiles/<nome>` dentro da pasta do app; o perfil
  "Pessoal" usa a raiz), então cookies, histórico, favoritos, abas, permissões e listas ficam separados sem
  mudar o resto do código. A lista fica em `profiles.json`. Trocar reinicia o navegador; `--perfil=Nome` abre
  um perfil direto. Como a trava de instância única do Electron é por pasta de dados, dois perfis podem ficar
  abertos ao mesmo tempo.
- **Atualização automática**: `electron-updater` (dependência nova; é o par do `electron-builder`), lendo os
  Releases do GitHub. Só roda no app instalado; confere ao abrir e a cada 6 horas, baixa sozinho e instala ao
  fechar. Se o repositório for privado, ele precisa de token para ler os Releases (ver README).
  Override de `semver` para 7.8.6 no `package.json`: a versão puxada pelo `electron-updater` tinha um aviso de
  segurança (ReDoS); `npm audit --omit=dev` fica limpo.
- **Aviso de Electron novo**: uma vez por dia o app consulta `registry.npmjs.org/electron/latest` e mostra um aviso
  (uma vez por versão) se houver Electron mais novo; também há o botão em Configurações. Nesta máquina de testes o
  proxy troca o certificado do npm, então essa consulta não pôde ser verificada aqui.
- **Navegador padrão**: o Windows não deixa um app se definir como padrão sozinho. O instalador registra o Orbita
  como navegador (`build/installer.nsh`: `StartMenuInternet`, `Capabilities`, `RegisteredApplications`, em HKCU) e
  o botão abre Configurações → Aplicativos padrão já na página do Orbita.
- **Instalador**: `electron-builder` (dependência nova, indicada no plano), NSIS por usuário, com escolha de pasta e
  atalhos (`electron-builder.yml`). Ícone provisório em `build/`. O workflow `.github/workflows/windows.yml` gera o
  instalador no Windows do GitHub Actions (artefato), e publica no Release quando há tag `v*`.
  `electron-builder` tem avisos de segurança em dependências de build (tar, glob); não vão para o app instalado.
  Nesta máquina (Linux) o pacote empacotado foi gerado e aberto (`--linux dir`: abre, cria o banco, serve as páginas
  internas de dentro do pacote). O `.exe` do instalador não sai daqui porque o NSIS do electron-builder precisa do
  Wine no Linux; por isso o workflow do Windows.

### Aceite da Fase 5 (roteiro `scripts/e2e/phase5.cjs`) — 5/5 aqui

- [x] PDF abre no visualizador embutido, sem baixar.
- [x] Picture-in-picture abre a janela flutuante do vídeo.
- [x] Criar perfil (recusa nome repetido) e, ao reabrir no perfil novo, pasta própria sem cookies nem histórico
      do perfil anterior.
- [x] "Procurar atualização" responde (fora do app instalado, avisa que só funciona instalado).
- [ ] Aviso de Electron novo: não verificável nesta máquina (certificado do proxy).
- [ ] **"Instalar numa conta limpa do Windows e usar": não testado** — não há Windows aqui. O instalador sai do
      workflow do GitHub Actions; falta rodar no Windows e conferir instalação, atalho, "definir como padrão" e
      atualização.
- `npm outdated electron`: 45.8.2 é a mais recente.

## Design (imagens 07–10 e plano revisado)

- As 10 imagens estão em `design/` (01 repouso, 02 barra do topo, 03 roda de abas, 04 Ctrl+Tab, 05 nova aba,
  06 configurações, 07 barra de endereço, 08 histórico, 09 downloads, 10 aba anônima). As 01–06 chegaram depois
  das outras 4.
- Regra do plano aplicada: imagem manda no visual, plano manda no comportamento. Por isso:
  - Menu lateral único com Histórico, Favoritos, Downloads e Configurações; as subseções Geral, Privacidade,
    Desempenho, Aparência, Avançado e Sobre aparecem embaixo de Configurações (a imagem de downloads mostra outro
    menu, com "Extensões"; o plano não tem extensões, então não entrou).
  - "Pesquisar no Orbita" da imagem vira "Pesquisar no DuckDuckGo" (ou o motor escolhido), porque não há busca própria.
  - Sugestões de busca vindas da internet (2ª linha da imagem 07) não entram: mandariam o que se digita para fora.
- Cores ajustadas pelas imagens: fundo `#01060e`, ciano `#00e5ff`, magenta `#ff4fd8`; ondas de luz no fundo
  (SVG fixo, sem animação, custo zero de CPU).
- Downloads ganhou a hora de término (`ended_at`, migração no banco) para "Concluído há N minutos", e o arquivo
  ganha ícone pelo tipo (imagem, PDF, exe, zip).
- Corrigido: "Nova pasta" nos favoritos usava `prompt()`, que não existe no Electron (não fazia nada). Agora é um
  campo no próprio cabeçalho.
- Capturas para comparar com as imagens: `scripts/e2e/run.sh design <pasta>` (roteiro `scripts/e2e/design.cjs`).
- Roda de abas (03): os cartões viraram retângulos com título e miniatura, inclinados num arco largo cujo centro
  fica abaixo da tela (`fanLayout` em `dockGeometry.ts`); a aba atual fica maior, com o nome em cima e o botão de
  fechar. Continuam valendo as regras do plano (até 9 por vez, rolagem gira, "+N", Esc ou clique fora fecha).
- Ctrl+Tab (04): cabeçalho "Alternar abas · N abas abertas", cartões com título em cima e miniatura embaixo, teclas
  desenhadas no rodapé. A largura dos cartões se ajusta para caber 4 por linha.
- Barra do topo (02): mais alta (58 px), em formato de pílula com borda ciano; o favicon saiu do endereço para ficar
  como na imagem (cadeado + endereço). A estrela de favoritos e o botão da roda continuam (comportamento do plano).
- Nova aba (05): logo, relógio, data entre linhas, busca grande, atalhos em cartões de vidro 4×2 e indicadores no
  rodapé. Os atalhos continuam sendo sites (a imagem mostra categorias como "Jogos" e "Agenda", que não existem no
  plano).
- Configurações (06): `orbita://settings/` sem seção abre uma visão geral igual à imagem (modo descanso, bloqueio,
  busca, dock, tema). As seções Geral…Sobre seguem com as opções completas. "Busca do Orbita" virou o motor escolhido.
- "RAM economizada": o plano só permite se der para medir. Agora é medida: ao descartar uma aba, soma-se a memória
  (working set) do processo dela, só quando nenhuma outra aba usa o mesmo processo; o total do dia fica no banco.
  Teste aqui: descartar uma aba de teste devolveu ~93 MB. Enquanto o total do dia for zero, o indicador mostra
  "abas dormindo" no lugar.
- Limite conhecido: favicons escuros (ex.: GitHub) ficam pouco visíveis no fundo escuro; a imagem mostra versões
  claras, que os sites não fornecem.

## 2026-12-20 — As 10 telas em código (pacote orbita-projeto)

- Onde ficam: `src/ui/screens/` (uma tela por arquivo, `Tela01Repouso` … `Tela10Anonima`, mais `common.tsx` e
  `PaginaInterna.tsx`). São componentes de apresentação: recebem os dados por props e não dependem do navegador.
  Ainda **não substituem** as páginas reais do app (`src/ui/pages/*`); ligar cada tela aos dados reais é o próximo passo.
- Pré-visualização: `npm run preview:telas` abre `http://localhost:5199/preview/`; teclas 1–9 e 0 trocam de tela,
  `#01`…`#10` na URL abre direto, `?limpo` esconde a etiqueta de ajuda. Roda num Vite separado
  (`vite.preview.config.ts`), fora do build do Electron. Assim `assets/demo/` só entra na pré-visualização
  (`src/ui/preview/demo.ts`); conferido: `out/` não tem nenhum arquivo demo depois de `electron-vite build`.
- Comparação: `node scripts/compara-telas.cjs 01 02 …` tira screenshot 1920×1080 com Playwright e monta a imagem
  lado a lado (referência à esquerda) em `design/comparacao/`.
- `src/styles/tokens.css`: cores, raios, espaçamentos, bordas, desfoques, brilhos e tempos de animação, começando
  pelo `design-tokens.json` e ajustados na comparação (ex.: `--d-roda` 5 → 2 px, porque o site atrás da roda aparece
  quase nítido na imagem). Tamanhos de ícone e medidas de posição (% da janela, das fichas) ficam no CSS de cada tela.
  Transparências do ciano/magenta usam `rgba(var(--c-acento-rgb), …)`, derivadas do token.
- Dependências novas (devDependencies, empacotadas no renderer):
  - `lucide-react`: ícones de interface com os nomes das fichas (pedido do projeto).
  - `framer-motion`: entrada/saída da roda (abre ~150 ms, fecha ~600 ms, leque escalonado), barra do topo e Ctrl+Tab;
    os tempos vêm dos tokens (`--a-*`) lidos em `screens/motion.ts`.
  - `@fontsource-variable/figtree` e `@fontsource/fira-mono`: as fichas não identificam a fonte; escolhi Figtree
    (sem serifa geométrica parecida com a das imagens) e Fira Mono para endereços. Ficam embutidas (sem rede).
- Textos: os das fichas, com estas trocas pedidas:
  - "Busca do Orbita" → "DuckDuckGo" (06); "Pesquisar no Orbita" → "Pesquisar no DuckDuckGo" (07).
  - Ficha 04, cartão Configurações: o texto ilegível "Tema e…" virou "Tema escuro".
  - Menu lateral único nas páginas internas: Histórico, Favoritos, Downloads, Configurações (sem "Extensões").
    Isso muda o menu das imagens 06 (Geral…Sobre) e 09 (Geral…Extensões…Sobre).
  - A segunda sugestão da 07 ("como funciona congelar abas no Orbita") foi mantida como texto de exemplo. No app real
    ela só pode vir de dados locais (histórico/favoritos): o plano não permite sugestões remotas.
- Números da 05 e da 06 ("1.248 anúncios bloqueados hoje", "RAM economizada: 1,2 GB") são placeholders das fichas,
  passados só pela pré-visualização. As telas escondem o indicador quando o valor não vem (não há número inventado).
- Favicons de marcas (YouTube, GitHub, Google, WhatsApp…) vêm do próprio site (`/favicon.ico`); sem rede aparece a
  inicial do nome. Nenhum PNG de marca foi gerado.

### Diferenças que ficaram (comparação lado a lado)
- Geral: o relógio e títulos ficam um pouco mais "cheios" que na imagem (a Figtree só vai até o peso 300 no variável
  usado; a imagem parece usar peso mais fino). As miniaturas e imagens do site fictício são `assets/demo/`, então o
  conteúdo das prévias não é igual ao das imagens (só a moldura é).
- 01/02/03/04/07: o site de fundo é uma página fictícia montada em código; posições batem, arte das imagens não.
- 03: o cursor do mouse desenhado na imagem não foi reproduzido (é o cursor do sistema). Os cartões das pontas se
  sobrepõem um pouco mais que na imagem.
- 04: a engrenagem decorativa grande no cartão Configurações não foi desenhada.
- 08/09/06: todas usam a mesma moldura (marca, menu e cabeçalho no alto). Na imagem 09 o cabeçalho fica mais baixo
  (y 11%) e o menu é outro; aqui seguem o padrão da 08 para as páginas internas serem iguais entre si.
  O fundo `bg-paginas-internas.png` tem curvas mais claras que as das imagens.
- 06: ícones da lua e do escudo são contorno (Lucide), na imagem são preenchidos.
- 10: o PNG da máscara tem margem transparente; foi posicionado para a parte visível cair na área da ficha.

## 2026-12-20 — Ajustes nas telas (pedido após aprovação)
- 04: engrenagem decorativa grande (Lucide `settings` ampliado, opacidade baixa, cor ciano com brilho) na prévia do
  cartão Configurações, cortada pela borda do cartão como na imagem.
- Favicons: todo favicon de imagem ganha um fundo claro sutil e arredondado (`--c-fav-fundo`), para os escuros
  (GitHub, X, Notion) aparecerem no tema escuro. A inicial usada quando não há favicon continua no fundo escuro.
- 06: lua preenchida e escudo preenchido com ciano translúcido (`--c-icone-escudo`).
- Peso das fontes: testei 500 nos títulos e no relógio (screenshots comparados). Ficou mais longe da imagem nos dois
  casos: o relógio da imagem é bem fino e os títulos são mais fortes que 500. Mantive 600 nos títulos e o mais fino
  disponível no relógio; os pesos agora são tokens próprios (`--fw-titulo`, `--fw-relogio`) para trocar num lugar só.

## 2026-12-20 — Fase A (telas novas ligadas às abas reais)
- As abas, a navegação, os atalhos (Ctrl+T, Ctrl+W, Ctrl+Shift+T, Ctrl+L, Ctrl+Tab, Ctrl+E) e as miniaturas
  capturadas já existiam desde as fases 1–2. Nesta fase a interface do app passou a usar as telas de `src/ui/screens`:
  - Barra do topo (`overlay/Topbar.tsx` → `BarraTopo`): voltar/avançar/recarregar (vira "parar" carregando),
    endereço abre a barra de endereço, estrela de favorito dentro do campo (só em páginas da web), pílula de bloqueio
    (clique liga/desliga no site), botão da roda, minimizar/maximizar/fechar, área de arrastar a janela.
    Estados novos: aviso "Não seguro", certificado inválido, zoom e chip "anônima".
  - A barra deixou de usar posições absolutas em %: em janelas menores (ex.: 1440 px) a pílula quebrava a linha.
    Agora é flexível, com as mesmas proporções da ficha em 1920 px. A faixa da barra na view de interface subiu de
    78 para 92 px (cabe o brilho).
  - Roda (`overlay/Dock.tsx` → `RodaAbas`): até 9 cartões no leque da ficha (`screens/leque.ts`, testado), "+N" dos
    dois lados, rolagem gira, cartão sob o mouse em destaque com nome, fechar e fixar; som/mudo; lua nas descartadas;
    alfinete magenta nas fixadas; miniatura real ou `miniatura-padrao.png`. Fecha ~600 ms depois que o mouse sai
    (lido do token `--a-roda-fecha`).
  - Ctrl+Tab (`overlay/Switcher.tsx` → `GradeCtrlTab`): abas na ordem de uso, miniaturas reais; com mais de 8 a grade
    rola e acompanha a seleção.
  - Barra de endereço (`overlay/Omnibox.tsx` → `PainelEndereco`): campo de verdade, setas, Enter, Alt+Enter (nova aba),
    clique; grupos Pesquisar/Histórico/Favoritos/Abas abertas; magenta em aba anônima.
  - Nova aba (`newtab/main.tsx` → `Tela05NovaAba`): hora real, atalhos do usuário com favicon do site.
- Fundo das camadas de tela cheia: continua sendo a captura da aba atual; o desfoque/escurecimento agora vem de
  cada tela (tokens `--d-roda`, `--d-ctrl-tab`, `--d-endereco`), não mais do CSS antigo.
- Indicadores da nova aba: só aparecem com valor medido (anúncios bloqueados hoje > 0; RAM devolvida ao descartar
  abas > 0). O "N abas dormindo" que aparecia no lugar foi retirado.
- Cor de destaque escolhida nas configurações também muda `--c-acento` das telas novas.
- Correção: o fundo claro dos favicons usava padding em %, que o navegador calcula pela largura do elemento pai;
  em linhas largas o ícone sumia ou crescia. Agora é em px.
- Removido: `overlay/dockGeometry.ts` e o CSS antigo da barra, roda, Ctrl+Tab e barra de endereço.
  `newtab/newtab.css` ainda fica porque a página anônima antiga usa (sai na Fase C).

## 2026-12-20 — Fase B (dados reais nas páginas internas)
- **Banco continua em `node:sqlite`, não em `better-sqlite3`.** O pedido da fase falava em better-sqlite3, mas ele
  não tem binário pronto para o Electron 45: o `prebuild-install` recebeu 404 para
  `better-sqlite3-v13.2.0-electron-v150`. Usá-lo obrigaria a compilar um módulo nativo (Visual Studio no runner
  do Windows) a cada instalador. O `node:sqlite` embutido no Electron usa o mesmo SQLite e já guarda histórico,
  favoritos, downloads, configurações e permissões desde a Fase 3. Se um dia o better-sqlite3 publicar binário para
  esta versão do Electron, a troca fica restrita a `src/main/db/Database.ts`.
- **Endereços em português**: `orbita://historico`, `orbita://favoritos`, `orbita://downloads` e
  `orbita://configuracoes`. Os antigos (`orbita://history`, `bookmarks`, `settings`) continuam abrindo a mesma página
  (sessões salvas e links antigos não quebram). Ctrl+H, Ctrl+J e o menu abrem os novos. As pastas do código
  continuam com os nomes em inglês (`src/ui/history` etc.): o protocolo traduz (`PAGE_ALIASES` em `protocol.ts`).
- **Páginas nas telas novas**: Histórico (tela 08), Downloads (tela 09) e Configurações (tela 06) agora são as telas
  de `src/ui/screens` ligadas ao banco. Favoritos não tem ficha no design: segue a tela 08 (busca e tabela), com
  pastas, caminho, edição na própria linha e exclusão (pasta com conteúdo pede confirmação).
- **Moldura que rola**: a marca e o menu lateral ficam parados; o resto da página rola. Em janelas menores que
  1920 px o menu lateral reduz letra e ícone (senão os ícones sumiam espremidos).
- **Configurações**: a primeira tela é a da ficha 06 (agora em fluxo, para não sobrepor em janelas menores).
  Rolando, ficam as opções que já existiam e não cabem na ficha: Navegação, Perfis, Privacidade e bloqueio,
  Modo descanso detalhado, Sistema e Sobre, com atalhos para Geral, Privacidade, Desempenho, Aparência, Avançado e
  Sobre (o PLANO pede essas seções dentro de Configurações). `orbita://configuracoes/#privacidade` leva direto à
  seção. O submenu antigo saiu (a ficha tem um menu lateral único).
- **Cores de destaque** passam a ser as quatro da ficha: ciano `#00e5ff`, roxo `#7b3cff`, magenta `#ff42c8` e prata
  `#c9d2dc`. Uma cor antiga salva continua valendo, só não aparece marcada.
- **Indicadores** "anúncios bloqueados hoje" e "RAM economizada" só aparecem com valor medido maior que zero
  (o "abas dormindo" que ocupava o lugar saiu).
- **Downloads**: pausar, continuar, cancelar, abrir, mostrar na pasta, baixar de novo, abrir a página de origem e
  remover da lista (canal novo `downloads:remove`). Interrompido antes de terminar aparece em andamento com
  "Continuar"; cancelado ou com erro vai para "Cancelados ou com erro".
- **Correções encontradas no teste**:
  - "Limpar dados de navegação" com período (última hora, 24 horas…) era recusado pela validação do IPC: o
    horário em milissegundos passa de 2^31. Validador novo `ts` para `history:clear`.
  - Os downloads da aba anônima têm id negativo (ficam só na memória) e os canais de download recusavam esse id.
    Agora aceitam inteiros negativos só nesses canais.
  - Favoritos só aceitam endereço `http(s)://` ou `orbita://` (um `javascript:` é recusado no processo principal).
- **Sugestões da barra de endereço**: continuam só locais (histórico, favoritos e abas abertas), sem servidor de busca.
- **Pendente**: `orbita://uso` (medição) ainda usa a moldura antiga; os links dela levam às páginas novas.
- Roteiro de aceite novo: `scripts/e2e/phaseB.cjs` (passo `b` confere as configurações depois de reabrir).

## 2026-12-21 — Barra fixa estilo navegador comum (pedido depois do teste da Fase B)

- **Por quê**: no teste, a barra que só aparecia ao encostar o mouse no topo foi reprovada ("a barra tá sumindo",
  "tenho que pegar lá na ponta"). O Orbita é um navegador comum com design próprio. Isso **muda o PLANO**: o "modo
  repouso" sem interface deixa de ser o padrão.
- **Padrão agora**: fileira de abas no topo (como Chrome/Edge) + barra de endereço logo abaixo, sempre à vista
  (86 px no total, `--topbar-h` e `TOP_HEIGHTS.topbar`). A página começa abaixo da barra (a view da aba é
  posicionada em `y = 86`), então a barra nunca cobre o site. Em tela cheia (F11 ou vídeo) a barra some.
- **Opção nas configurações**: "Esconder a barra do topo" (`topbar.autoHide`, desligada por padrão) volta ao modo
  antigo (página na janela toda, barra ao encostar o mouse). O roteiro da Fase 2 testa esse modo ligando a opção.
- **Componente novo** `src/ui/screens/BarraNavegador.tsx` no lugar da `BarraTopo` da ficha 02 dentro do app (a
  ficha continua no `/preview`). Botões: voltar, avançar, recarregar/parar, endereço com cadeado, zoom, estrela,
  contador de bloqueio, roda, favoritos, histórico, downloads, aba anônima e configurações; minimizar, maximizar e
  fechar desenhados em código (Lucide). O "snap layout" do Windows 11 ao passar o mouse no maximizar não existe
  nesses botões; `titleBarOverlay` (botões nativos) fica como alternativa a testar no Windows.
- **Canal novo** `ui:page` (só para a view de interface, valida o nome entre history/bookmarks/downloads/settings)
  para os botões da barra abrirem as páginas internas.
- **Barra de endereço**: com a barra fixa, o campo abre em cima do próprio endereço e as sugestões caem logo abaixo
  (sem fundo cobrindo a tela e sem foto da aba). Com a barra escondida continua o painel da tela 07.
- **Proporção**: as páginas `orbita://` e as telas cheias (roda, Ctrl+Tab, painel 07) foram desenhadas em
  1920×1080 sem barra. Na janela real ficavam gigantes ou estouradas. Agora:
  - páginas `orbita://` recebem um zoom de base = área da página ÷ 1920×1000 (entre 50% e 100%); o Ctrl+/− do
    usuário multiplica por cima; sites comuns não mudam (`TabManager.applyZoom`);
  - roda e Ctrl+Tab são desenhadas no tamanho de referência e reduzidas por igual (`overlay/Escala.tsx`), e com a
    barra fixa ocupam só a área da página (a barra continua à vista). As unidades `vh/vw` da tela 04 passaram a
    usar a altura da escala (`--vh/--vw`).
  - Dentro da escala o `backdrop-filter` espelhava as bordas no Chromium; o desfoque passou para a foto do fundo.
  - Colunas do Ctrl+Tab com a mesma largura (na ficha elas variavam 21,8/20/20/21,6 e pareciam tortas).
- **Animação ao trocar de aba**: pela roda ou pelo Ctrl+Tab, a aba nova é ativada por baixo e a camada se apaga em
  200 ms (`Overlay.fadeOut`), então a página nova aparece através dela em vez de um corte seco. Na fileira, aba
  nova entra deslizando e o filete de luz da aba ativa se abre. Respeita "reduzir movimento" do sistema.
- **Abas estreitas** (muitas abas ou janela pequena): só o ícone; a ativa mantém o X.
- **Endereços legíveis**: barra, histórico e favoritos mostram `São_Paulo` em vez de `S%C3%A3o_Paulo`. Só para
  exibir; separadores e caracteres invisíveis ou que invertem o texto continuam codificados (anti-engano).
- Roteiros novos: `scripts/e2e/barra.cjs` e `scripts/e2e/roda.cjs` (três tamanhos de janela).

## 2026-12-21 — Fase C (aba anônima)

- Seguindo direto da Fase B por pedido do usuário ("termina todas as fases e depois a gente vai arrumando").
- **Partição só na memória**: `orbita-incognito` (sem o prefixo `persist:`), então o Chromium não cria pasta no disco
  (`storagePath === null`). Cookies, localStorage, cache e permissões dadas na aba anônima vivem só na memória e são
  apagados ao fechar a última aba anônima (`clearIncognito`).
- **Tela 10 no app**: `orbita://incognito` agora é o componente `Tela10Anonima` (antes era a página antiga). A busca já
  vem com o cursor e navega na própria aba anônima. Abaixo dela, uma nota curta que não está na ficha: o que continua
  guardado (downloads e favoritos que a pessoa salvar) e que o provedor e os sites ainda veem a atividade.
- **Nada gravado**: histórico, sessão salva e lista de downloads não recebem nada da aba anônima (o arquivo baixado
  vai para a pasta de downloads, como em qualquer navegador). Conferido no roteiro `scripts/e2e/phaseC.cjs`, que
  procura uma marca em todos os arquivos da pasta do perfil depois de forçar a gravação; o controle (mesma marca numa
  aba normal) é encontrado no cache, nos cookies e no banco, então a procura funciona.
- Cor de destaque da aba anônima igual ao token magenta (`#ff42c8`; antes `#ff4fd8`).

## 2026-12-21 — Acabamento depois da Fase C

- `orbita://uso` passou para a moldura das páginas internas (marca, menu lateral, cartões e tabelas no visual das
  fichas). Não aparece no menu lateral (não tem ficha); o menu aceita página sem item marcado.
- O zoom de base das páginas do Orbita vale só para as que vêm das fichas (nova aba, anônima, histórico, favoritos,
  downloads, configurações, uso). As páginas de erro ficam no tamanho normal.
- Na página de erro, a barra mostra o endereço que falhou (e o campo de endereço começa com ele), como nos outros
  navegadores, em vez de `orbita://error/?url=…`.
- Saiu o `src/ui/shared/Layout.tsx` (moldura antiga, sem uso); a função `open` foi para `src/ui/shared/nav.ts`.
- Roteiros de ponta a ponta: todos passam (phase0 depende da internet; numa rodada estourou o tempo e passou na
  seguinte).

## 2026-12-21 — Animações revisadas e fileira de abas completa

- **Saídas suaves**: o processo principal escondia a camada de interface na hora, então nenhuma animação de saída
  aparecia. Agora roda, barra de endereço e (no modo escondido) a barra do topo somem esmaecendo em 140 ms
  (`Overlay.fadeOut`); a troca de aba pela roda/Ctrl+Tab esmaece em 200 ms sobre a aba nova. O foco volta para a
  página no início do esmaecer, para não perder teclas.
- **Fileira**: aba nova entra abrindo a largura e aba fechada sai encolhendo (as outras deslizam para o lugar);
  o filete de luz da aba ativa é um elemento só que desliza até a aba escolhida (Framer `layoutId`).
- **Roda**: o cartão sob o mouse cresce e acende com transição; a borda grossa virou sombra (não muda o tamanho
  interno, sem tranco); etiqueta e botões do cartão surgem com fade. Saiu uma regra de `transform` que brigava com
  a animação de abertura do Framer.
- **Ctrl+Tab**: cartões entram em sequência curta; o realce passa de um cartão para o outro com transição (borda
  grossa por sombra, mesmo motivo). Não usei `layoutId` aqui porque a tela está dentro da escala (`transform`) e o
  Framer mediria errado.
- **Páginas internas e nova aba**: o conteúdo surge de leve ao abrir (marca e menu lateral parados).
- **Reduzir movimento** do Windows desliga tudo isso (tokens `--a-*` e `MotionConfig reducedMotion="user"`).
- **Faltava na fileira** (todo navegador tem): arrastar a aba para mudar de lugar (Framer `Reorder`, canal novo
  `tabs:move`; fixadas e não fixadas não se misturam) e menu do clique direito na aba (canal `tabs:menu`, menu
  nativo: nova aba à direita, recarregar, duplicar, fixar, silenciar, fechar, fechar outras, fechar à direita,
  reabrir fechada).
- Roteiros novos: `scripts/e2e/anim.cjs` (mede as animações no meio) e `scripts/e2e/abas.cjs` (arrastar e menu).

## 2026-12-21 — Atualização automática pelo repositório público `orbita-releases`

- O repositório do código é privado, e o `electron-updater` não lê Releases de repositório privado sem
  token (e um token dentro do app instalado vazaria). Por isso as versões são publicadas num repositório
  público separado, `fidelisss07/orbita-releases`. (Atualizado abaixo: o código também passou a ficar lá.)
- O app confere ao abrir (20 s depois) e a cada hora, baixa sozinho e instala ao fechar. Depois de baixar,
  não confere nem avisa de novo até fechar (evita um aviso por hora).
- O instalador NSIS precisa do Wine para ser gerado fora do Windows, e o Wine desta máquina de testes
  quebra até no `wineboot`. Então quem gera o instalador é o workflow no Windows do GitHub Actions. Ele
  roda a cada push, mas só trabalha quando a versão do `package.json` ainda não foi publicada.
- Publicar em outro repositório exige um token (o `GITHUB_TOKEN` do Actions só vale para o próprio
  repositório): segredo `RELEASES_TOKEN`. Sem ele, o workflow guarda os arquivos num Release
  `instalador-v<versão>` deste repositório (a cota de artefatos da conta estourou na primeira execução;
  anexo de Release não conta nela) e eles são copiados à mão para o `orbita-releases`.
- Versão sobe para 0.1.0, a primeira publicada. Só o app instalado pelo `.exe` se atualiza; o zip portátil não.
- Não testado: a atualização de ponta a ponta no Windows (instalar 0.1.0 e ver chegar a 0.1.1).

## 2026-12-21 — Código público no `orbita-releases`, publicação sem token

- Esta sessão não tem permissão para criar Releases, e publicar de um repositório em outro exige token.
  Escolha do usuário: o código fica público no `orbita-releases`, e o workflow de lá publica com o próprio
  `GITHUB_TOKEN`. Substitui a ideia do segredo `RELEASES_TOKEN` e do Release `instalador-v<versão>`.
- O código vai para lá como cópia do commit atual (`scripts/publicar.sh`), sem o histórico do repositório
  privado. O desenvolvimento continua no privado.
- No repositório privado o workflow só roda à mão e não publica.
- O Release `instalador-v0.1.0` que ficou no repositório privado (da tentativa anterior) pode ser apagado.
- Ficam públicos também `design/` e `assets/`, incluindo os exemplos de histórico das fichas.

## 2026-12-21 — Versão 0.2.0: logo, menu Orbita, painéis laterais e limite de RAM

- **Logo**: o ícone do app (`build/icon.ico` e `icon.png`) agora vem de `assets/logo/icone-app.png` (antes era um
  ícone provisório desenhado à mão). Na barra, a logo (`logo-simbolo.png`) fica no canto esquerdo da fileira de abas e
  abre o **menu Orbita** (menu nativo): abas, páginas, painéis, limite de RAM, localizar, imprimir, tela cheia,
  configurações, procurar atualização, sobre e sair. A imagem tem ~30% de margem, então é mostrada em 36 px para o
  símbolo ficar com ~25 px.
- **Painéis laterais** (como os mensageiros do Opera GX): WhatsApp, Telegram, Discord e Spotify por padrão; Instagram,
  Messenger, X e ChatGPT opcionais. Catálogo fixo em `src/shared/panels.ts`: só esses endereços viram painel.
  - Os botões ficam na fileira de abas, ao lado da logo, e não numa coluna própria: uma coluna exigiria mais uma view
    de interface (mais um processo, ~30 MB) só para desenhar ícones.
  - O painel é uma view à esquerda que empurra a página (não fica por cima). Mesma sessão das abas (login
    compartilhado), sandbox, sem Node, navegação vigiada; `window.open` vira aba nova.
  - Fechar só esconde: o site continua vivo para receber mensagens. "Descarregar" no clique direito libera a memória.
  - Ícones: Lucide até o site mandar o favicon, que fica guardado no banco.
  - Pedidos de permissão do painel (ex.: notificações do WhatsApp) passam pelo mesmo aviso das abas.
- **Limite de RAM** (como o GX Control): desligado por padrão; teto de 2 a 16 GB no menu Orbita ou nas
  configurações. A cada 5 s (30 s com a janela escondida) soma a RAM de todos os processos (`getAppMetrics`); passando
  do teto, descarta até 2 abas por vez, das usadas há mais tempo, nunca a ativa nem as exceções do modo descanso. Avisa
  uma vez por episódio. É um teto "macio": o GX também tem um modo rígido, que aqui não existe (o Electron não limita a
  memória de um processo).
- **Medidor de RAM** na barra (abre `orbita://uso`); com o limite ligado mostra uma barrinha de quanto do teto foi usado
  e muda de cor a partir de 80%.
- **User-agent** igual ao do Chrome da mesma versão (sem "Electron/…" e "orbita/…"): sem isso o WhatsApp Web recusa o
  navegador.
- **Tema escuro do sistema** (`nativeTheme.themeSource = 'dark'`) para menus nativos, diálogos e barras de rolagem
  combinarem com o app. Efeito colateral: sites que seguem o tema do sistema abrem no modo escuro. No Linux de testes o
  menu continua claro (tema do GTK); no Windows não foi conferido.
- Não testado com os sites de verdade nos painéis (os testes usam páginas locais): login no WhatsApp/Discord dentro do
  painel precisa ser conferido no Windows.
