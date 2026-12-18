import { useQuery } from '@tanstack/react-query'
import { minhaEmpresa } from '@/api/endpoints'
import { Estado, Titulo } from '@/components/comum'
import { DadosDaEmpresa } from './DadosDaEmpresa'

export function MinhaEmpresa() {
  const consulta = useQuery({ queryKey: ['minha-empresa'], queryFn: minhaEmpresa.obter })
  return (
    <>
      <Titulo>Minha empresa</Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error}>
        {consulta.data && <DadosDaEmpresa empresa={consulta.data} />}
      </Estado>
    </>
  )
}
