import type { SituacaoCobranca, StatusAgendamento, StatusEmpresa, StatusEncaixe, StatusPedido } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { STATUS_AGENDAMENTO, STATUS_ENCAIXE, STATUS_PEDIDO } from '@/lib/formatos'

type Cor = 'success' | 'warning' | 'info' | 'destructive' | 'outline'
type Aparencia = [rotulo: string, cor: Cor]

const SITUACOES = {
  pedido: {
    Pendente: [STATUS_PEDIDO.Pendente, 'warning'],
    Aceito: [STATUS_PEDIDO.Aceito, 'success'],
    Recusado: [STATUS_PEDIDO.Recusado, 'destructive'],
    Cancelado: [STATUS_PEDIDO.Cancelado, 'outline'],
  } satisfies Record<StatusPedido, Aparencia>,
  agendamento: {
    Marcado: [STATUS_AGENDAMENTO.Marcado, 'info'],
    Concluido: [STATUS_AGENDAMENTO.Concluido, 'success'],
    Cancelado: [STATUS_AGENDAMENTO.Cancelado, 'outline'],
    NaoCompareceu: [STATUS_AGENDAMENTO.NaoCompareceu, 'warning'],
  } satisfies Record<StatusAgendamento, Aparencia>,
  encaixe: {
    Aguardando: [STATUS_ENCAIXE.Aguardando, 'warning'],
    Atendido: [STATUS_ENCAIXE.Atendido, 'success'],
    Cancelado: [STATUS_ENCAIXE.Cancelado, 'outline'],
  } satisfies Record<StatusEncaixe, Aparencia>,
  empresa: {
    Ativa: ['Ativa', 'success'],
    Suspensa: ['Suspensa', 'destructive'],
  } satisfies Record<StatusEmpresa, Aparencia>,
  cobranca: {
    SemPlano: ['Sem plano', 'outline'],
    EmDia: ['Em dia', 'success'],
    VenceEmBreve: ['Vence em breve', 'warning'],
    EmAtraso: ['Em atraso', 'destructive'],
  } satisfies Record<SituacaoCobranca, Aparencia>,
  servico: {
    Ativo: ['Ativo', 'success'],
    Inativo: ['Inativo', 'outline'],
  } satisfies Record<string, Aparencia>,
  profissional: {
    Ativo: ['Ativo', 'success'],
    Desativado: ['Desativado', 'outline'],
  } satisfies Record<string, Aparencia>,
}

type Tipo = keyof typeof SITUACOES

export function Situacao<T extends Tipo>({ de, valor }: { de: T; valor: keyof (typeof SITUACOES)[T] }) {
  const [rotulo, cor] = (SITUACOES[de] as Record<keyof (typeof SITUACOES)[T], Aparencia>)[valor]
  return <Badge variant={cor}>{rotulo}</Badge>
}
