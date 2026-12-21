# Orbita

Navegador pessoal para Windows feito em Electron, com interface própria em React,
adblock na rede e modo descanso. Plano completo em [`PLANO.md`](PLANO.md);
decisões técnicas em [`DECISIONS.md`](DECISIONS.md); andamento em [`PROGRESS.md`](PROGRESS.md).

**Instalar:** baixe o `Orbita-Setup-<versão>.exe` mais recente em
[Releases](https://github.com/Fidelisss07/orbita-releases/releases) e rode. Sem assinatura digital, o
Windows pode mostrar o SmartScreen: **Mais informações → Executar assim mesmo**. Depois disso o Orbita
se atualiza sozinho.

## Requisitos

- Node.js 22.5 ou mais novo (o app usa `node:sqlite`; testado com o Node do Electron 45)
- Windows 11 para uso real (o desenvolvimento também roda em Linux)

## Como rodar

```bash
npm install
npm run dev        # abre o navegador em modo desenvolvimento
```

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre o app com recarga do código da interface |
| `npm run build` | Compila main, preload e interface para `out/` |
| `npm start` | Abre o app já compilado |
| `npm run typecheck` | Checa os tipos do TypeScript |
| `npm run lint` | Roda o ESLint |
| `npm test` | Roda os testes automáticos (Vitest) |
| `npm run dist` | Gera o instalador do Windows em `dist/` (só no Windows; o Wine desta máquina de testes não funciona) |
| `npm run release` | Gera e publica no `orbita-releases` (usado pelo workflow de lá) |

## Instalador e atualização automática

O código e as versões ficam no repositório público
[Fidelisss07/orbita-releases](https://github.com/Fidelisss07/orbita-releases). Lá, o workflow
**Instalador Windows** roda a cada push no `main`: se a versão do `package.json` ainda não tem
Release, ele gera o `Orbita-Setup-<versão>.exe` numa máquina Windows e publica, usando o próprio
token do GitHub Actions.

O Orbita instalado pelo `.exe` (o zip portátil não se atualiza) procura versão nova ao abrir e a
cada hora nesses Releases. Achando, baixa em segundo plano e instala quando você fecha o navegador.
Configurações → Procurar atualização força a consulta.

Para soltar uma versão nova:

1. Suba a versão no `package.json` (ex.: `0.1.0` → `0.1.1`) e faça commit.
2. Rode `scripts/publicar.sh <pasta do clone do orbita-releases>`. Ele copia o código para lá,
   faz um commit e envia; o workflow de lá publica.

Para gerar o instalador sem publicar, rode `npm run dist` num Windows (o Wine da máquina de testes
não funciona) ou dispare o workflow à mão na aba Actions.

## Recursos estilo Opera GX

- **Menu Orbita**: clique na logo no canto da fileira de abas.
- **Painéis laterais**: WhatsApp, Telegram, Discord e Spotify ao lado da página (escolha outros em Configurações →
  Painéis). Clique direito num painel: recarregar, abrir numa aba, descarregar, largura.
- **Limite de RAM**: menu Orbita → Limite de RAM. Acima do teto, abas antigas vão descansar.
- **Medidor de RAM** na barra; clique para ver os processos em `orbita://uso`.

## Perfis

Configurações → Perfis e sistema cria perfis com dados separados. Também dá para abrir um perfil
direto: `Orbita.exe --perfil=Trabalho`.

## Medição

`orbita://uso` mostra RAM e CPU de todos os processos e guarda medições. Os roteiros
`scripts/measure/` repetem a comparação com o Chromium (ver `DECISIONS.md`).

## Testes de ponta a ponta

`scripts/e2e/run.sh <roteiro> [pasta]` compila o app, abre de verdade sob Xvfb (Linux)
e executa um roteiro de `scripts/e2e/` dentro do processo principal. Com uma pasta,
salva capturas de tela. O gancho só existe fora do app empacotado.
