// Página da aba anônima: a tela 10 do design, com a busca funcionando.
import { open } from '../shared/nav'
import { mount } from '../shared/mount'
import { Tela10Anonima } from '../screens/Tela10Anonima'

mount(
  <Tela10Anonima
    focar
    onBuscar={(q) => open(q)}
    nota="Tudo é apagado ao fechar a última aba anônima. Downloads e favoritos que você salvar continuam guardados, e o provedor de internet e os sites ainda podem ver sua atividade."
  />,
  '#ff42c8'
)
