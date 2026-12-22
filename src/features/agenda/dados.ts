import { useQuery } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { minhaEmpresa, profissionais } from '@/api/endpoints'
import { FUSO_PADRAO, noFuso } from '@/lib/datas'

export const useConfiguracao = () =>
  useQuery({ queryKey: ['configuracao'], queryFn: minhaEmpresa.configuracao })

/** Fuso do estabelecimento. `undefined` enquanto carrega, para não mostrar horários errados. */
export function useFuso() {
  const consulta = useConfiguracao()
  if (consulta.data) return consulta.data.agendamento.fusoHorario ?? FUSO_PADRAO
  return consulta.isError ? FUSO_PADRAO : undefined
}

export function useProfissionais() {
  const consulta = useQuery({ queryKey: ['profissionais'], queryFn: profissionais.listar })
  const lista = consulta.data ?? []
  const porId = new Map(lista.map((p) => [p.profissionalId, p.nome]))
  return {
    lista,
    ativos: lista.filter((p) => p.ativo),
    // Quem não é dono não recebe os desativados.
    nome: (id: string) => porId.get(id) ?? 'Profissional desativado',
  }
}

/** Dia atual no fuso do estabelecimento, atualizado se a tela ficar aberta na virada do dia. */
export const useHoje = (fuso: string) => useSyncExternalStore(acompanharRelogio, () => noFuso(new Date(), fuso).dia)

function acompanharRelogio(avisar: () => void) {
  const relogio = setInterval(avisar, 60_000)
  return () => clearInterval(relogio)
}
