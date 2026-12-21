# Navegador próprio (codinome Orbita): plano para o Claude Code

## Visão e decisões

O projeto é um navegador pessoal para Windows, feito em Electron, com interface própria em React, adblock na camada de rede e um modo descanso que congela e descarta abas quando a janela não está em uso. O objetivo do teste é medir se esse conjunto fica de fato mais leve que o Chrome, não competir com ele.

**Instrução para o Claude Code:** leia este arquivo inteiro antes de começar, olhe as imagens da pasta `design/` e os assets de `assets/`, siga as fases na ordem e só avance quando os critérios de aceite da fase atual estiverem cumpridos. Em dúvida de design, siga a seção "Design e interação" e as imagens; em dúvida técnica, escolha a opção mais simples e anote a decisão em `DECISIONS.md`.

- **Alvo:** uso pessoal, Windows 11 (suposição; ajustar se for outro sistema).
- **Motor:** Chromium via Electron, para que qualquer site funcione como no Chrome. Sem fork do Chromium.
- **Interface:** React + Vite + TypeScript, escura, com foco no conteúdo ocupando a janela inteira.
- **Nome provisório:** Orbita (apenas codinome, trocar depois).
- **Fora do escopo agora:** sincronização entre dispositivos, extensões da Chrome Web Store, gerenciador de senhas próprio (usar o Bitwarden já existente), salvar cartões, garantia de DRM (Netflix e similares podem não tocar em HD).
- **Meta inicial de sucesso (ajustar depois de medir):** com as mesmas 10 abas, usar ao menos 30% menos RAM que o Chrome sem extensões, e ficar perto de 0% de CPU enquanto a janela está minimizada.

## Stack e arquitetura

Cada aba é um `WebContentsView` do Chromium e toda a interface vive em views separadas, empilhadas por cima da página, porque no Electron uma view nativa de aba sempre cobre o HTML da janela e a interface não consegue ficar "dentro" dela.

**Tecnologias** (instalar as versões estáveis mais recentes com `npm`):

- Electron, TypeScript, Vite, React
- Zustand para estado da interface
- `better-sqlite3` para histórico, favoritos, downloads e configurações
- `@ghostery/adblocker-electron` para o adblock
- `electron-builder` para gerar o instalador do Windows

**Camadas da janela** (de baixo para cima):

1. **Janela principal:** `BrowserWindow` sem moldura, fundo escuro, botões de janela aparecendo só quando o mouse encosta no topo.
2. **Abas:** um `WebContentsView` por aba, só uma visível por vez, ocupando 100% da janela.
3. **Interface:** cada peça é um `WebContentsView` próprio com React, adicionado depois das abas para ficar por cima: `edge` (faixa fina no rodapé que detecta o mouse), `dock` (a roda de abas), `switcher` (Ctrl+Tab, tela cheia, só existe enquanto ativo), `omnibox` (barra de endereço flutuante), `toast` (avisos).
4. Views de interface raras (`switcher`, configurações, histórico) são criadas sob demanda e destruídas ao fechar, para não gastar RAM à toa.

**Comunicação:** o processo principal é dono de abas, sessões, adblock, modo descanso e banco de dados. A interface só fala com ele por IPC tipado via `contextBridge`, com lista fixa de canais e validação de cada mensagem.

**Sessões:** aba normal usa `persist:main`. Aba anônima usa uma partição sem `persist:` (fica só em memória) e é apagada ao fechar a última aba anônima.

**Estrutura de pastas sugerida:**

```
src/
  main/
    index.ts            // inicia app e janela
    tabs/TabManager.ts  // cria, troca, fecha, descarta abas
    rest/RestMode.ts    // modo descanso
    adblock/            // motor e listas
    db/                 // sqlite: history, bookmarks, downloads, settings
    ipc/                // canais tipados + validação
    shortcuts.ts        // atalhos globais da janela
    permissions.ts      // câmera, microfone, localização, notificações
  preload/              // um preload por tipo de view de interface
  ui/
    edge/  dock/  switcher/  omnibox/  newtab/
    settings/  history/  downloads/  shared/
```

A página de nova aba e as páginas internas (histórico, downloads, configurações) são servidas por um protocolo próprio, `orbita://`, nunca por `file://`.

## Design e interação

A página ocupa a janela inteira e não existe barra de abas no topo: as abas moram numa dock escondida no rodapé, que vira uma roda de abas, e a troca rápida acontece pelo Ctrl+Tab. O visual de referência está nas imagens da pasta `design/` (seção "Referências de design"). Todas as cores, raios e tamanhos ficam em variáveis CSS num único arquivo (`tokens.css`), para trocar o tema sem mexer nos componentes.

### Estado de repouso

Só o site aparece, sem nenhuma barra. Encostar o mouse numa faixa de 6 px no topo, por 200 ms, mostra uma barra compacta com voltar, avançar, recarregar e o endereço, além dos botões de janela. Ela some 800 ms depois que o mouse sai, a menos que o campo de endereço esteja em foco. `Ctrl+L` abre a barra de endereço a qualquer momento.

### Dock do rodapé

Uma view `edge` de 6 px de altura, dentro da janela e acima da barra de tarefas, detecta o mouse. Regras:

- Abre depois de 150 ms de permanência do mouse na faixa; fecha 600 ms depois que o mouse sai da dock.
- Não abre se um botão do mouse estiver apertado (arrastando, rolando uma barra do site).
- O atalho `Ctrl+E` abre a roda em qualquer situação. Nas configurações, a faixa pode ser desligada por completo ou por site.

### Roda de abas

Ao abrir, as abas aparecem em leque (arco) subindo do centro do rodapé. Cada aba é um cartão redondo com favicon e miniatura da página; o título completo aparece ao passar o mouse.

- A aba atual fica destacada com o acento do tema; abas descartadas pelo modo descanso ficam esmaecidas; abas fixadas têm um marcador.
- Clicar escolhe a aba, a rolagem do mouse gira a roda, `Esc` ou clique fora fecha.
- No centro há o botão de nova aba; ao passar o mouse sobre um cartão aparece o `x` para fechar.
- O leque mostra até 9 abas por vez; com mais, a roda gira e um indicador mostra quantas ficaram fora ("+4").
- Animação de 150 a 200 ms, desligada quando o Windows pedir menos movimento (`prefers-reduced-motion`).
- As miniaturas vêm de uma captura (`capturePage`) feita quando a aba deixa de ser a ativa, salva como JPEG de no máximo 320 px de largura e mantida só enquanto a aba existir.

### Ctrl+Tab

Segurar `Ctrl` e apertar `Tab` abre o seletor: uma view em tela cheia, fundo escurecido e desfocado, com todas as abas em grade de cartões com miniatura, na ordem de uso mais recente.

- O primeiro `Tab` já seleciona a aba usada antes da atual, como o Alt+Tab do Windows. Cada novo `Tab` avança, `Shift+Tab` volta.
- Soltar o `Ctrl` confirma a escolha. `Esc` cancela. Clicar num cartão também escolhe.
- Se o `Ctrl` for solto em menos de 200 ms, a troca para a aba anterior acontece sem mostrar o seletor, para não piscar a tela.
- Implementação: capturar `Ctrl+Tab` e a soltura do `Ctrl` com o evento `before-input-event` de todas as views (inclusive as abas, para o site não consumir a tecla), e guardar o estado das teclas no processo principal, nunca dentro da view do seletor, que perde o foco quando aparece.

### Atalhos

| Ação | Atalho |
| --- | --- |
| Nova aba / fechar aba / reabrir aba fechada | `Ctrl+T` / `Ctrl+W` / `Ctrl+Shift+T` |
| Endereço / localizar na página | `Ctrl+L` / `Ctrl+F` |
| Roda de abas | `Ctrl+E` |
| Histórico / downloads | `Ctrl+H` / `Ctrl+J` |
| Favoritar / aba anônima | `Ctrl+D` / `Ctrl+Shift+N` |
| Ir para a aba N / última aba | `Ctrl+1` a `Ctrl+8` / `Ctrl+9` |
| Zoom / tela cheia / DevTools | `Ctrl+` `+` `-` `0` / `F11` / `F12` |

### Estilo visual

Escuro, com um único acento neon ciano elétrico (magenta na aba anônima), painéis de vidro fosco, cantos arredondados de 14 a 20 px e fonte monoespaçada para endereços e títulos pequenos. Nada de barras tradicionais. Os valores exatos vêm das imagens em `design/` e vão para `tokens.css`.

### Riscos do design

- **Barra de tarefas do Windows:** o truque de "jogar o mouse no fundo da tela" só funciona em tela cheia de verdade; em janela maximizada, o mouse sai da janela antes de chegar ao fim. Por isso a faixa fica dentro da janela e existe o `Ctrl+E`.
- **Sites com elementos no rodapé** (WhatsApp Web, Gmail, ChatGPT, chats): a permanência de 150 ms e a opção de desligar por site evitam aberturas acidentais. Se o uso real mostrar que atrapalha, a dock passa a abrir só com atalho.
- **Muitas abas:** a roda perde utilidade passando de uns 9 a 12 abas; nesse caso o Ctrl+Tab e a busca de abas são o caminho principal.
- **Descoberta:** na primeira abertura, mostrar uma dica curta de como abrir a dock e o seletor.

## Fases de construção

São seis fases, e cada uma termina com algo que dá para usar e testar; a fase seguinte só começa quando os critérios de aceite da anterior estiverem cumpridos.

| Fase | O que entra | Critério de aceite |
| --- | --- | --- |
| 0. Esqueleto | Projeto Electron + Vite + React + TypeScript, janela sem moldura, uma aba carregando um site, lint e typecheck, `DECISIONS.md`, `README.md` com como rodar | `npm run dev` abre a janela e carrega um site; `npm run typecheck` passa |
| 1. Navegar | `TabManager`; abas (abrir, fechar, fixar, reabrir a última fechada); barra de endereço que entende URL e busca (motor configurável, padrão DuckDuckGo); voltar, avançar, recarregar; indicador de HTTPS; localizar na página; zoom; tela cheia; links com `target=_blank` e `window.open` (inclusive popups de login OAuth) abrindo do jeito certo; restaurar abas da sessão anterior; atalhos da tabela | Abrir 10 abas, trocar por atalhos, fechar uma e reabrir, fechar o app e ver as abas voltarem; login com Google em um site de teste funciona |
| 2. Interface própria | `edge`, dock com roda de abas, seletor `Ctrl+Tab` por uso recente, barra de topo no hover, página de nova aba `orbita://newtab`, `tokens.css` | Todas as regras da seção "Design e interação" cumpridas; `Ctrl+Tab` funciona mesmo com o foco dentro de um site; nenhuma view de interface fica aberta sem uso |
| 3. Dia a dia | Histórico com busca; favoritos com pastas; downloads (progresso, pausar, abrir pasta, cancelar); configurações; aba anônima; permissões por site (câmera, microfone, localização, notificações); bloqueio de popups; limpar cookies e dados | Baixar um arquivo e achar na lista; aba anônima não deixa nada no histórico nem nos cookies; negar a câmera num site de teste e ver a negativa persistir |
| 4. Leveza | Adblock na rede com listas atualizáveis; modo descanso; bloqueio de autoplay; tela de medição (RAM e CPU) | As metas da seção "Visão e decisões" medidas e anotadas em `DECISIONS.md`, passando ou não |
| 5. Conveniência | Visualizador de PDF (testar o embutido do Chromium), picture-in-picture, perfis separados, atualização automática, definir como navegador padrão, instalador `electron-builder` | Instalar numa conta limpa do Windows e usar |

**Regras de trabalho para o Claude Code:**

- Um commit por entrega relevante, com mensagem clara; criar uma tag ao fim de cada fase.
- Escrever testes automáticos para o que é lógica pura: interpretar URL ou busca, ordem por uso recente das abas, regras de quando o modo descanso congela ou descarta.
- Rodar o app de verdade ao fim de cada fase e conferir os critérios de aceite na tela, não só nos testes.
- Não adicionar dependência nova sem anotar o motivo em `DECISIONS.md`.
- Quando algo da lista não funcionar no Electron (por exemplo, DRM), anotar em `DECISIONS.md` e seguir, em vez de travar a fase.
- Senhas e cartões não entram: o gerenciador de senhas continua sendo o Bitwarden, usado pelo site ou pelo app, e nenhum dado de cartão é salvo.

## Modo descanso e adblock

O modo descanso tem dois níveis: congelar a aba (corta a CPU, a RAM continua ocupada) e descartar a aba (libera a RAM, mas a página recarrega quando você voltar). O adblock bloqueia as requisições na rede antes de elas saírem, o que já economiza CPU e RAM porque os scripts de anúncio nem chegam a rodar.

### Modo descanso

**Como detectar o estado da janela** (processo principal): eventos `minimize`, `restore`, `hide`, `show`, `focus` e `blur` da `BrowserWindow`, e os eventos `lock-screen` e `suspend` do `powerMonitor`. Perder o foco (`blur`) não significa janela escondida, porque o usuário pode estar usando o segundo monitor: só minimizada, oculta ou tela bloqueada contam como "fora de uso". O descanso por falta de foco fica desligado por padrão e é configurável.

**Como congelar:** pelo protocolo de depuração do Chromium (`webContents.debugger`, versão 1.3), enviar `Page.setWebLifecycleState` com `frozen`, e `active` para acordar. Validar na prática se isso corta a CPU de uma aba de teste e, se houver conflito com o DevTools aberto, anotar em `DECISIONS.md` e tratar o caso.

**Como descartar:** guardar URL, título, favicon, miniatura e posição de rolagem, destruir o `WebContents` da aba e mostrar a aba como esmaecida na dock. Texto digitado em formulários é perdido, por isso o descarte nunca vale para as exceções abaixo.

**Baixar a prioridade:** durante o descanso, colocar os processos das abas em prioridade abaixo do normal (`os.setPriority` com o PID de `webContents.getOSProcessId()`) e restaurar ao voltar.

**Valores iniciais** (todos configuráveis, ajustar depois de medir):

| Situação | Ação | Depois de |
| --- | --- | --- |
| Janela minimizada, oculta ou tela bloqueada | Congelar todas as abas | 30 segundos |
| Janela minimizada, oculta ou tela bloqueada | Descartar as abas que não são exceção | 5 minutos |
| Janela em uso, aba em segundo plano | Congelar | 2 minutos |
| Janela em uso, aba em segundo plano | Descartar | 15 minutos |

**Exceções (nunca congelar nem descartar):** aba tocando áudio ou vídeo, aba que recebeu permissão de câmera ou microfone, aba com download em andamento, aba ainda carregando, aba fixada (opção), e sites na lista "nunca dormir" (a lista já vem com o WhatsApp Web e pode ser editada).

**Ao voltar** (`restore`, `show`, `focus` ou desbloqueio): acordar a aba ativa em menos de 300 ms e restaurar a prioridade. As outras abas continuam congeladas ou descartadas até serem escolhidas, e as descartadas recarregam só nesse momento.

### Adblock

- Usar `@ghostery/adblocker-electron` ligado às duas sessões (normal e anônima) com `enableBlockingInSession`, usando as listas prontas de anúncios e rastreadores (EasyList, EasyPrivacy e uBlock filters).
- Guardar as listas em disco e atualizar uma vez por dia.
- A biblioteca usa o `webRequest` do Electron, que aceita um único tratador por evento: nenhum outro código do projeto pode registrar `onBeforeRequest` nessas sessões.
- Mostrar na barra de topo quantas requisições foram bloqueadas na página e permitir desligar o bloqueio por site.
- Anúncios de vídeo do YouTube mudam com frequência e nenhuma biblioteca garante bloquear todos. Testar e anotar o resultado real em `DECISIONS.md`, sem prometer.
- Bloquear autoplay de vídeo com a opção de linha de comando `autoplay-policy=document-user-activation-required`.
- Outras opções de linha de comando do Chromium só entram se a medição mostrar ganho.

## Segurança, medição e testes

Um navegador abre código de qualquer site, então as regras de segurança valem desde a Fase 0, e a medição é o que diz se o projeto deu certo.

### Segurança (obrigatório)

- Em toda view que carrega conteúdo da web: `nodeIntegration` desligado, `contextIsolation` ligado, `sandbox` ligado, `webSecurity` ligado. Nenhum site tem acesso a Node.
- Views de interface (`ui/`) carregam só código local do próprio app, nunca uma URL externa.
- IPC com lista fixa de canais, validação do formato de cada mensagem e checagem de quem enviou (`senderFrame`); nada de `ipcRenderer` exposto por inteiro.
- Validar toda URL antes de navegar: só `http`, `https` e `orbita` (internas). Bloquear `file://`, `javascript:` digitado na barra de endereço e esquemas desconhecidos; links externos de apps (`mailto:`, `tel:`) pedem confirmação.
- Tratar `setWindowOpenHandler` e `will-navigate` em todas as abas: popups normais viram aba, popups de login mantêm a referência da janela de origem para o OAuth funcionar.
- Pedidos de permissão (câmera, microfone, localização, notificações) passam por `setPermissionRequestHandler`; o padrão é negar e perguntar, e a resposta é guardada por site.
- Erros de certificado nunca são ignorados em silêncio: mostrar página de aviso e só abrir com a escolha explícita do usuário.
- Manter o Electron atualizado: o Chromium recebe correções de segurança o tempo todo, e um Electron velho vira um navegador vulnerável. O projeto deve avisar quando houver versão nova e `npm outdated electron` deve ser checado a cada fase.

### Medição

Sem medir, o projeto não prova nada. Na Fase 4, criar uma tela interna `orbita://uso` e um roteiro de teste que o usuário possa repetir:

1. Abrir as mesmas 10 abas típicas (por exemplo, e-mail, YouTube, um site de notícias, GitHub, um chat) no navegador novo e no Chrome sem extensões.
2. Esperar 2 minutos e anotar a RAM total de todos os processos de cada navegador (Gerenciador de Tarefas ou `process.getAppMetrics()`).
3. Minimizar por 5 minutos e anotar RAM e CPU de novo.
4. Restaurar e cronometrar quanto tempo a aba ativa leva para responder.
5. Gravar os resultados em `DECISIONS.md`, com a data e a versão do Electron.

Se o ganho de RAM ficar abaixo da meta, o relatório deve dizer isso com os números, e a próxima decisão (ajustar tempos, trocar de abordagem) fica para o usuário.

### Testes

- Automatizados (Vitest): interpretar URL ou busca, ordem por uso recente, regras do modo descanso (quem congela, quem descarta, exceções), validação de URL e de mensagens IPC.
- Manuais, a cada fase: o roteiro de aceite da tabela de fases, anotado como feito ou não em `DECISIONS.md`.

## Referências de design e assets

Tudo que é visual já está na pasta do projeto. Leia antes das Fases 2 e 3.

```
design/
  01-repouso.png ... 10-aba-anonima.png   as 10 telas de referência
  design-tokens.json                      cores, fontes, raios e espaçamentos (valores aproximados)
  fichas/ficha-01-...md ... ficha-10-...md   uma ficha técnica por tela
assets/
  manifesto.json                          lista dos 15 assets, com tamanho e telas em que cada um aparece
  logo/  fundos/  icones/  placeholders/  assets de produção
  demo/miniaturas/                        8 miniaturas fictícias só para testar; NÃO entram no build final
```

**Como usar:**

- A interface (barras, menus, cartões, campos, botões, textos, estados) é feita em **código**. Os assets só dão a atmosfera: marca, fundos, ícone da aba anônima e miniatura padrão.
- Ícones de interface vêm da biblioteca **Lucide**; cada ficha lista os nomes. Não gerar nem usar ícones em imagem.
- Cada ficha em `design/fichas/` descreve layout (em % de uma janela 1920×1080), componentes, textos exatos, ícones, assets usados e estados. Valores marcados como "aproximado" são estimativas feitas olhando a imagem: usar como ponto de partida e conferir lado a lado com a imagem de referência.
- Copiar os valores de `design/design-tokens.json` para o `tokens.css` e ajustar olhando a tela rodando. Fontes: "não identificada" no arquivo; escolher uma sans geométrica e uma monoespaçada livres e anotar a escolha em `DECISIONS.md`.
- `assets/icones/icone-anonimo.png`, `logo-simbolo.png` e `icone-app.png` têm transparência real. O `icone-app.png` é a fonte para gerar o `.ico` do Windows no empacotamento.
- Os fundos estão em 1920×1080. Usar com `background-size: cover`; se ficarem suaves em monitor grande, trocar por versão maior depois.
- `assets/demo/miniaturas/` serve para popular a roda de abas e o Ctrl+Tab durante os testes. Não incluir no instalador.

**Mapa de telas:**

| Arquivo em `design/` | Tela | Assets que usa |
| --- | --- | --- |
| `01-repouso.png` | Só o site, linha ciano no rodapé | nenhum |
| `02-barra-topo.png` | Barra do topo no hover | `logo-simbolo` (opcional) |
| `03-roda-de-abas.png` | Roda de abas em leque | `miniatura-padrao`, demos para teste |
| `04-ctrl-tab.png` | Seletor do Ctrl+Tab | `miniatura-padrao`, demos para teste |
| `05-nova-aba.png` | Nova aba | `bg-nova-aba`, `logo-simbolo` |
| `06-configuracoes.png` | Configurações | `bg-paginas-internas`, `logo-simbolo` |
| `07-barra-endereco.png` | Barra de endereço (Ctrl+L) | nenhum |
| `08-historico.png` | Histórico | `bg-paginas-internas`, `logo-simbolo` |
| `09-downloads.png` | Downloads | `bg-paginas-internas`, `logo-simbolo` |
| `10-aba-anonima.png` | Aba anônima (acento magenta) | `bg-anonima`, `icone-anonimo` |

Quando a imagem e o texto do plano divergirem, vale o plano para o comportamento e a imagem para o visual.

Detalhes das imagens que **não** são requisito, ou que devem ser ajustados na implementação:

- Textos, números, nomes de usuário e sites das telas são fictícios (alguns usam marcas reais só como exemplo). Favicons de marcas vêm do próprio site, nunca de imagem gerada.
- Há um trecho de texto com erro no cartão de Configurações da tela 04 (Ctrl+Tab).
- O contador "RAM economizada" só entra se der para medir de verdade.
- O motor de busca "Busca do Orbita" (telas 06 e 07) deve ser trocado pelo DuckDuckGo como padrão, configurável.
- O menu lateral muda de uma tela para outra (histórico, downloads e configurações). Implementar um único menu: Histórico, Favoritos, Downloads e Configurações, com Geral, Privacidade, Desempenho, Aparência, Avançado e Sobre dentro de Configurações. O item "Extensões" da tela 09 não entra, pois está fora do escopo.
- O botão de pausar da tela 09 entra: o Electron permite pausar e retomar downloads.
