# Orbita — instaladores

Aqui ficam só as versões publicadas do Orbita, um navegador pessoal para Windows. O código fica em
outro repositório, privado.

## Instalar

1. Abra a aba **Releases** e baixe o `Orbita-Setup-<versão>.exe` da versão mais recente.
2. Rode o instalador. Como ele não tem assinatura digital, o Windows pode mostrar o aviso do
   SmartScreen: clique em **Mais informações → Executar assim mesmo**.

## Atualização automática

O Orbita instalado procura versão nova ao abrir e a cada hora, lendo os Releases deste repositório.
Quando acha, baixa em segundo plano e instala quando você fecha o navegador. Também dá para procurar
na hora em **Configurações → Procurar atualização**.

Cada Release precisa ter os três arquivos: `Orbita-Setup-<versão>.exe`, `Orbita-Setup-<versão>.exe.blockmap`
e `latest.yml`. Sem o `latest.yml`, o app não enxerga a versão nova.
