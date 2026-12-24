import type { DiaSemana, Segmento, StatusAgendamento, StatusEncaixe, StatusPedido } from '@/api/types'

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export const moeda = (valor: number) => reais.format(valor)

export const soDigitos = (texto: string) => texto.replace(/\D/g, '')

export function telefone(valor: string) {
  const d = soDigitos(valor)
  if (d.length < 10) return valor
  return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`
}

export function documento(valor: string) {
  if (valor.length === 11) return valor.replace(/(.{3})(.{3})(.{3})(.{2})/, '$1.$2.$3-$4')
  if (valor.length === 14) return valor.replace(/(.{2})(.{3})(.{3})(.{4})(.{2})/, '$1.$2.$3/$4-$5')
  return valor
}

export const cep = (valor: string) => valor.replace(/^(\d{5})(\d{3})$/, '$1-$2')

export const SEGMENTOS: Record<Segmento, string> = {
  Barbearia: 'Barbearia',
  ManicurePedicure: 'Manicure e pedicure',
  Estetica: 'Estética',
  Saude: 'Saúde',
  Alimentacao: 'Alimentação',
  Automotivo: 'Automotivo',
  Pet: 'Pet',
  Educacao: 'Educação',
  Outros: 'Outros',
}

/** Ramos em que faz sentido registrar alergias do cliente. */
export const SEGMENTOS_COM_ALERGIAS: ReadonlySet<Segmento> = new Set<Segmento>([
  'Barbearia', 'ManicurePedicure', 'Estetica', 'Saude', 'Alimentacao',
])

export const STATUS_AGENDAMENTO: Record<StatusAgendamento, string> = {
  Marcado: 'Marcado',
  Concluido: 'Concluído',
  Cancelado: 'Cancelado',
  NaoCompareceu: 'Não compareceu',
}

export const STATUS_ENCAIXE: Record<StatusEncaixe, string> = {
  Aguardando: 'Aguardando',
  Atendido: 'Atendido',
  Cancelado: 'Cancelado',
}

export const STATUS_PEDIDO: Record<StatusPedido, string> = {
  Pendente: 'Pendente',
  Aceito: 'Aceito',
  Recusado: 'Recusado',
  Cancelado: 'Cancelado',
}

export const DIAS: [DiaSemana, string][] = [
  ['Monday', 'Segunda'],
  ['Tuesday', 'Terça'],
  ['Wednesday', 'Quarta'],
  ['Thursday', 'Quinta'],
  ['Friday', 'Sexta'],
  ['Saturday', 'Sábado'],
  ['Sunday', 'Domingo'],
]
