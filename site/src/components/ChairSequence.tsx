import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

export type ChairHandle = { set: (p: number) => void }
const N = 40

/** Cadeira 3D: 40 quadros pré-renderizados desenhados num canvas conforme o progresso (0..1). */
const ChairSequence = forwardRef<ChairHandle, { className?: string; inicial?: number }>(function ChairSequence({ className, inicial = 0.5 }, ref) {
  const cv = useRef<HTMLCanvasElement>(null)
  const imgs = useRef<HTMLImageElement[]>([])
  const atual = useRef(-1)
  const alvo = useRef(Math.round(inicial * (N - 1)))

  const desenhar = (i: number) => {
    const c = cv.current
    if (!c) return
    // usa o quadro carregado mais próximo
    let k = i
    for (let d = 0; d < N; d++) {
      const a = imgs.current[i - d], b = imgs.current[i + d]
      if (a?.complete && a.naturalWidth) { k = i - d; break }
      if (b?.complete && b.naturalWidth) { k = i + d; break }
      if (d === N - 1) return
    }
    if (k === atual.current) return
    const im = imgs.current[k]
    const ctx = c.getContext('2d')!
    if (c.width !== im.naturalWidth) { c.width = im.naturalWidth; c.height = im.naturalHeight }
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.drawImage(im, 0, 0)
    atual.current = k
  }

  useImperativeHandle(ref, () => ({
    set: (p: number) => { alvo.current = Math.max(0, Math.min(N - 1, Math.round(p * (N - 1)))); desenhar(alvo.current) },
  }))

  useEffect(() => {
    const pasta = window.innerWidth < 768 ? 'chair-m' : 'chair'
    const ordem = [...Array(N).keys()].sort((a, b) => Math.abs(a - alvo.current) - Math.abs(b - alvo.current))
    imgs.current = []
    let cancel = false
    const carregar = (i: number) => {
      const im = new Image()
      im.decoding = 'async'
      im.src = `/3d/${pasta}/${String(i).padStart(2, '0')}.webp`
      im.onload = () => { if (!cancel) { atual.current = -1; desenhar(alvo.current) } }
      imgs.current[i] = im
    }
    carregar(ordem[0])
    const resto = () => ordem.slice(1).forEach(carregar)
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { resto(); io.disconnect() } }, { rootMargin: '150% 0px' })
    if (cv.current) io.observe(cv.current)
    return () => { cancel = true; io.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <canvas ref={cv} className={className} role="img" aria-label="Cadeira de barbeiro preta com detalhes dourados" />
})
export default ChairSequence
