import { invoke } from '../shared/api'

export function Onboarding() {
  return (
    <div className="onboarding" onClick={() => invoke('onboarding:done')}>
      <div className="onb-card glass" onClick={(e) => e.stopPropagation()}>
        <h1>Bem-vindo ao Orbita</h1>
        <p className="lead">O site ocupa a janela inteira. A interface aparece só quando você chama.</p>
        <ul>
          <li>
            <span className="onb-kbd">
              <kbd>Ctrl</kbd> <kbd>E</kbd>
            </span>
            <span>
              <b>Roda de abas</b> — ou encoste o mouse na linha do rodapé.
            </span>
          </li>
          <li>
            <span className="onb-kbd">
              <kbd>Ctrl</kbd> <kbd>Tab</kbd>
            </span>
            <span>
              <b>Troca rápida</b> — segure o Ctrl e aperte Tab para escolher pela ordem de uso.
            </span>
          </li>
          <li>
            <span className="onb-kbd">
              <kbd>Ctrl</kbd> <kbd>L</kbd>
            </span>
            <span>
              <b>Endereço e busca</b> — ou encoste o mouse no topo da janela.
            </span>
          </li>
        </ul>
        <button className="btn primary big" autoFocus onClick={() => invoke('onboarding:done')}>
          Entendi
        </button>
      </div>
    </div>
  )
}
