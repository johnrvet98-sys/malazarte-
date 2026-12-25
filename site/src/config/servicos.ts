// Cópia dos serviços cadastrados no sistema em 24/12/2026.
// O site busca a lista atualizada no sistema; esta cópia só aparece se a busca falhar.
export const SERVICOS_RESERVA = [
  { nome: 'Corte + Barba', min: 80, max: 80, durMin: 70, durMax: 70 },
  { nome: 'Corte + Cavanhaque', min: 65, max: 65, durMin: 55, durMax: 55 },
  { nome: 'Corte', min: 45, max: 45, durMin: 15, durMax: 40 },
  { nome: 'Barba', min: 40, max: 40, durMin: 15, durMax: 40 },
  { nome: 'Pigmentação', min: 30, max: 30, durMin: 30, durMax: 40 },
  { nome: 'Pezinho', min: 15, max: 15, durMin: 15, durMax: 25 },
  { nome: 'Sobrancelha', min: 5, max: 5, durMin: 15, durMax: 20 },
]
export const COMBOS_RESERVA = [
  { nome: 'Corte + Sobrancelha', min: 160, max: 160 },
  { nome: 'Corte + Sobrancelha + Cavanhaque', min: 200, max: 200 },
  { nome: 'Corte + Sobrancelha + Barba', min: 280, max: 280 },
]
// Detalhes dos combos semanais, como funcionam no sistema da barbearia.
export const COMBO_REGRA = { atendimentos: 4, frequencia: 'um por semana', pagamento: 'pago no início' }
