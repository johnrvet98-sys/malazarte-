// Dados da barbearia. Tudo que está aqui é real ou foi informado pelo dono.
// Campos com null ainda não foram informados: a página esconde ou troca o bloco.

export const SITE = {
  nome: 'Malazarte',
  nomeCompleto: 'Barbearia Malazarte',
  slogan: 'Seu estilo, sua coroa.',
  endereco: {
    linha1: 'Rua Santo Antônio, 574',
    linha2: 'Centro · Ouro Branco, MG',
  },
  whatsapp: '5531983707367',
  whatsappTexto: '(31) 98370-7367',
  instagram: 'malazarte_barber',
  // Horário de funcionamento ainda não informado. Enquanto for null,
  // o site manda o cliente ver os horários livres na agenda.
  horarios: null as null | { dias: string; horas: string }[],
  // Perfil da barbearia no Google (avaliações reais).
  googleUrl: 'https://share.google/zcTIUyTMtCp0gUAZO',
  // Avaliações reais copiadas do Google, com o primeiro nome do cliente. Vazio = bloco não aparece.
  depoimentos: [
    { nome: 'Rubi B.', estrelas: 5, texto: 'Barbearia diferenciada! Além do serviço ser muito bem feito, o atendimento é daqueles que fazem a diferença.' },
    { nome: 'Josué G.', estrelas: 5, texto: 'Lugar sensacional! Os caras são gente boa demais, atendem super bem e o corte fica do jeito que a gente pede.' },
    { nome: 'Ronan A.', estrelas: 5, texto: 'Experiência muito boa! A Malazarte tem um ambiente super agradável, atendimento de qualidade e uma equipe que realmente…' },
  ] as { nome: string; texto: string; estrelas: number; quando?: string }[],
  // Nota real do Google. Enquanto for null, o bloco não mostra número nenhum.
  avaliacao: { nota: '5,0', total: 5 } as null | { nota: string; total: number },
  // Barbeiros que aparecem no site, na ordem. Quem já tem conta no sistema (mesmo primeiro nome)
  // usa a agenda real; quem ainda não tem recebe o pedido pelo WhatsApp com o período preferido.
  barbeiros: [
    { nome: 'Gladson', foto: null as string | null },
    { nome: 'Gabriel', foto: null as string | null },
  ],
  // Fotos reais de cortes para a galeria.
  galeria: [] as { src: string; alt: string }[],
  // Produtos reais usados ou vendidos na barbearia.
  produtos: [] as { nome: string; descricao: string; img?: string }[],
}

export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Barbearia Malazarte, ${SITE.endereco.linha1}, Ouro Branco MG`,
)}`
export const instaUrl = `https://instagram.com/${SITE.instagram}`
export const waUrl = (texto: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(texto)}`

export const NAV = [
  { id: 'inicio', label: 'Início' },
  { id: 'servicos', label: 'Serviços' },
  { id: 'barbeiros', label: 'Barbeiros' },
  { id: 'produtos', label: 'Produtos' },
  { id: 'planos', label: 'Planos' },
  { id: 'duvidas', label: 'Dúvidas' },
]
