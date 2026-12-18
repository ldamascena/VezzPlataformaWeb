import { Estado, Titulo } from '@/components/comum'
import { DadosDaEmpresa } from './DadosDaEmpresa'
import { useMinhaEmpresa } from './useMinhaEmpresa'

export function MinhaEmpresa() {
  const consulta = useMinhaEmpresa()
  return (
    <>
      <Titulo>Minha empresa</Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error}>
        {consulta.data && <DadosDaEmpresa empresa={consulta.data} />}
      </Estado>
    </>
  )
}
