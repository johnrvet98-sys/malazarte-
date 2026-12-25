import { useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { SITE, waUrl } from '../config/site'
import { useReveal } from '../lib/useReveal'

// Sem produtos cadastrados, a seção mostra os instrumentos da bancada (sem marcas e sem preços).
const BANCADA = [
  { nome: 'Finalização', texto: 'O acabamento que segura o corte do jeito que saiu da cadeira.', img: '/3d/pomade.webp' },
  { nome: 'Cuidado da barba', texto: 'Para fechar a barba alinhada e macia.', img: '/3d/bottle.webp' },
  { nome: 'Máquina', texto: 'Degradê, pezinho e contorno no detalhe.', img: '/3d/clipper.webp' },
  { nome: 'Tesoura', texto: 'Para o volume e a textura que a máquina não faz.', img: '/3d/scissors.webp' },
  { nome: 'Pente', texto: 'Divide, alinha e mostra o caminho do corte.', img: '/3d/comb.webp' },
  { nome: 'Espanador', texto: 'Tira o cabelo cortado antes de você ver o espelho.', img: '/3d/brush.webp' },
]

export default function Products() {
  const raiz = useRef<HTMLElement>(null)
  useReveal(raiz)
  const reais = SITE.produtos
  const itens = reais.length ? reais.map(p => ({ nome: p.nome, texto: p.descricao, img: p.img || '/3d/pomade.webp' })) : BANCADA

  return (
    <section id="produtos" ref={raiz} className="relative bg-noir text-paper py-24 md:py-36 overflow-hidden grain">
      <div className="wrap relative">
        <div className="grid12 gap-y-6" data-rv-group>
          <div className="col-span-12 md:col-span-8">
            <p data-rv className="eyebrow text-mute mb-6 flex items-center gap-3"><span className="w-8 metal-line" />{reais.length ? 'Produtos' : 'Na bancada'}</p>
            <h2 className="h-big">
              <span className="reveal-line"><span className="thin">O que seu barbeiro</span></span>
              <span className="reveal-line"><span className="bold">usa em você.</span></span>
            </h2>
          </div>
          <p data-rv className="col-span-12 md:col-span-4 self-end text-[15px] leading-[1.55] text-paper/60 max-w-[34ch]">
            Gostou de algo que usamos no seu atendimento? Pergunte ao seu barbeiro qual é e como usar em casa.
          </p>
        </div>

        <ul className="mt-14 md:mt-20 -mx-[var(--gutter)] px-[var(--gutter)] flex md:grid md:grid-cols-3 gap-3 md:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-2 [scrollbar-width:none]" data-rv-group>
          {itens.map((p, i) => (
            <li data-rv key={p.nome} className="group snap-start shrink-0 w-[74vw] sm:w-[46vw] md:w-auto rounded-[24px] bg-carbon border border-white/[.07] p-6 md:p-7 flex flex-col overflow-hidden relative">
              <div className="absolute inset-x-0 top-0 h-2/3 bg-[radial-gradient(circle_at_50%_45%,rgba(212,160,23,.16),transparent_62%)] opacity-60 group-hover:opacity-100 transition-opacity duration-700" aria-hidden />
              <span className="relative text-[12px] font-semibold tabular-nums text-gold">{String(i + 1).padStart(2, '0')}</span>
              <div className="relative h-[190px] md:h-[230px] flex items-center justify-center my-4">
                <img src={p.img} alt="" aria-hidden loading="lazy" className="h-[82%] w-auto max-w-[72%] object-contain transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-110 group-hover:-rotate-6" />
              </div>
              <h3 className="relative text-[24px] md:text-[28px] font-semibold tracking-[-0.04em] leading-none">{p.nome}</h3>
              <p className="relative mt-3 text-[14px] leading-[1.5] text-paper/55">{p.texto}</p>
            </li>
          ))}
        </ul>

        <a href={waUrl('Olá! Queria saber sobre os produtos que vocês usam no atendimento.')} target="_blank" rel="noreferrer" className="btn-cap btn-light mt-10">
          Perguntar pelo WhatsApp <span className="ball"><ArrowUpRight size={18} /></span>
        </a>
      </div>
    </section>
  )
}
