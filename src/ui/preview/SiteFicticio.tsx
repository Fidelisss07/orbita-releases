// Site fictício "Orbita Tech" que aparece atrás da interface nas telas 01–04 e 07.
// É material de teste: no app real, no lugar dele fica a página aberta na aba.
import { ArrowRight, Clock, Search, Sun } from 'lucide-react'
import { ASSETS } from '../screens/assets'
import { DEMO } from './demo'
import './site.css'

function Tag({ children }: { children: string }) {
  return <span className="site-tag">{children}</span>
}

function Leitura({ min }: { min: number }) {
  return (
    <span className="site-leitura">
      <Clock /> {min} min de leitura
    </span>
  )
}

export function SiteFicticio({ deslocado = false }: { deslocado?: boolean }) {
  return (
    <div className={`site ${deslocado ? 'site-deslocado' : ''}`}>
      <header className="site-topo">
        <div className="site-marca">
          <img src={ASSETS.logoSimbolo} alt="" />
          <b>Orbita</b> <span>Tech</span>
        </div>
        <nav className="site-nav">
          <a className="ativo">Início</a>
          <a>Artigos</a>
          <a>Tutoriais</a>
          <a>Projetos</a>
          <a>Sobre</a>
        </nav>
        <div className="site-acoes">
          <Search />
          <i />
          <Sun />
        </div>
      </header>
      <section className="site-hero" style={{ backgroundImage: `url(${DEMO[0]})` }}>
        <div className="site-hero-texto">
          <Tag>Tecnologia</Tag>
          <h1>O futuro da web, agora.</h1>
          <p>Novas tecnologias, experiências imersivas e um navegador totalmente diferente.</p>
          <button className="site-botao">
            Ler artigo <ArrowRight />
          </button>
        </div>
      </section>
      <article className="site-lateral um" style={{ backgroundImage: `url(${DEMO[1]})` }}>
        <Tag>Desenvolvimento</Tag>
        <h2>Boas práticas em projetos modernos</h2>
        <p>Organize seu código, escale com segurança e evolua mais rápido.</p>
        <Leitura min={7} />
      </article>
      <article className="site-lateral dois" style={{ backgroundImage: `url(${DEMO[5]})` }}>
        <Tag>Performance</Tag>
        <h2>Como deixar seu PC voando</h2>
        <p>Dicas essenciais para extrair o máximo do seu hardware.</p>
        <Leitura min={5} />
      </article>
      <div className="site-secao">
        <h3>Últimos artigos</h3>
        <a>
          Ver todos <ArrowRight />
        </a>
      </div>
      {[
        ['Produtividade', 'Organização digital de outro nível', 'Ferramentas e hábitos para uma rotina mais focada.', 6, DEMO[4]],
        ['Games', 'Otimização de jogos: guia completo', 'Ajustes simples que fazem uma grande diferença.', 8, DEMO[2]],
        ['Curiosidades', 'Curiosidades sobre a tecnologia', 'Fatos surpreendentes que você precisa conhecer.', 4, DEMO[6]]
      ].map(([tag, titulo, texto, min, img], i) => (
        <article key={i} className={`site-artigo a${i}`} style={{ backgroundImage: `url(${img})` }}>
          <div className="site-artigo-texto">
            <Tag>{tag as string}</Tag>
            <h4>{titulo}</h4>
            <p>{texto}</p>
            <Leitura min={min as number} />
          </div>
        </article>
      ))}
    </div>
  )
}
