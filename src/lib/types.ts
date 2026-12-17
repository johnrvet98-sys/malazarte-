export type Role = 'admin' | 'barbeiro'
export type StatusPerfil = 'pendente' | 'aprovado' | 'recusado'
export type StatusAg = 'agendado' | 'confirmado' | 'aguardando' | 'atendendo' | 'concluido' | 'cancelado' | 'faltou'

export interface Profile {
  id: string
  nome: string
  telefone: string | null
  role: Role
  status: StatusPerfil
  cor: string
  hora_inicio: string
  hora_fim: string
  dias_folga?: number[] | null
  wa_lembrete_ativo: boolean
  wa_lembrete_min: number
  wa_msg_lembrete: string | null
  created_at: string
}

export interface Cliente {
  id: string
  barbeiro_id: string
  nome: string
  telefone: string | null
  aniversario: string | null
  observacoes: string | null
  created_at: string
}

export interface Servico {
  id: string
  barbeiro_id: string
  nome: string
  preco: number
  duracao_min: number
  ativo: boolean
  combo_itens: ServicoItem[] | null
}

export interface ServicoItem {
  id: string
  nome: string
  preco: number
  duracao_min: number
}

export interface Produto {
  id: string
  nome: string
  categoria: string | null
  preco: number
  quantidade: number
  estoque_minimo: number
  ativo: boolean
}

export interface Agendamento {
  id: string
  barbeiro_id: string
  cliente_id: string | null
  cliente_nome: string
  servicos: ServicoItem[]
  servico_nome: string
  valor_servico: number
  desconto: number
  inicio: string
  fim: string
  status: StatusAg
  forma_pagamento: string | null
  observacoes: string | null
  concluido_em: string | null
  lembrete_enviado_em: string | null
  ordem_chegada: boolean
  pacote_id?: string | null
  numero_chegada: number | null
  iniciado_em: string | null
  confirmado_whatsapp_em: string | null
}

export interface VendaProduto {
  id: string
  agendamento_id: string | null
  cliente_id: string | null
  cliente_nome: string | null
  produto_nome: string
  quantidade: number
  preco_unit: number
  forma_pagamento: string | null
  created_at: string
}

export interface AgendaItem {
  id: string
  barbeiro_id: string
  cliente_nome: string
  servico_nome: string
  inicio: string
  fim: string
  status: StatusAg | 'bloqueio'
}

export interface Bloqueio {
  id: string
  barbeiro_id: string
  inicio: string
  fim: string
  motivo: string
}

export interface Pacote {
  id: string
  barbeiro_id: string
  cliente_id: string | null
  cliente_nome: string
  servico_id: string | null
  combo_nome: string
  valor: number
  forma_pagamento: string | null
  total: number
  cortes: { data: string; hora: string | null }[]
  usos: { em: string; agendamento_id: string | null; pago?: boolean; valor?: number; forma?: string | null }[]
  status: 'ativo' | 'completo' | 'encerrado' | 'renovado'
  pago_em: string | null
  pago_forma: string | null
  created_at: string
}
