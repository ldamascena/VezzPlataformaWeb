import { useQueries, useQuery } from '@tanstack/react-query'
import { clientes, minhaEmpresa, profissionais } from '@/api/endpoints'
import { FUSO_PADRAO } from '@/lib/datas'

export const useConfiguracao = () =>
  useQuery({ queryKey: ['configuracao'], queryFn: minhaEmpresa.configuracao })

/** Fuso do salão. `undefined` enquanto carrega, para não mostrar horários errados. */
export function useFuso() {
  const consulta = useConfiguracao()
  if (consulta.data) return consulta.data.agendamento.fusoHorario ?? FUSO_PADRAO
  return consulta.isError ? FUSO_PADRAO : undefined
}

export function useProfissionais() {
  const consulta = useQuery({ queryKey: ['profissionais'], queryFn: profissionais.listar })
  const lista = consulta.data ?? []
  return {
    lista,
    ativos: lista.filter((p) => p.ativo),
    // Quem não é dono não recebe os desativados.
    nome: (id: string) => lista.find((p) => p.profissionalId === id)?.nome ?? 'Profissional desativado',
  }
}

/** Pedidos e agendamentos só trazem o id: busca cada cliente uma vez e guarda em cache. */
export function useNomesDeClientes(ids: string[]) {
  const unicos = [...new Set(ids)]
  const consultas = useQueries({
    queries: unicos.map((id) => ({
      queryKey: ['clientes', 'detalhe', id],
      queryFn: () => clientes.obter(id),
      staleTime: 10 * 60_000,
      retry: false,
    })),
  })
  const nomes = new Map(
    unicos.map((id, i) => [id, consultas[i].data?.nome ?? (consultas[i].isError ? 'Cliente indisponível' : '…')]),
  )
  return (id: string) => nomes.get(id) ?? '…'
}
