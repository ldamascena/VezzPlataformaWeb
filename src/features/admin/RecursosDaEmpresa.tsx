import { useQuery } from '@tanstack/react-query'
import { empresas } from '@/api/endpoints'
import type { Recurso } from '@/api/types'
import { Aviso, Marcador } from '@/components/comum'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAcao } from '@/components/useAcao'

export const ROTULO_RECURSO: Record<Recurso, string> = {
  NotaFiscal: 'Nota fiscal',
  ListaDeEspera: 'Lista de espera (encaixe)',
  AgendamentoOnline: 'Agendamento online pelo aplicativo',
}

/** O que a empresa contratou: desligar impede que o dono ligue a função nas configurações dele. */
export function RecursosDaEmpresa({ empresaId }: { empresaId: string }) {
  const consulta = useQuery({ queryKey: ['empresas', 'recursos', empresaId], queryFn: () => empresas.recursos(empresaId) })
  const alterar = useAcao(
    (v: { recurso: Recurso; habilitado: boolean }) => empresas.definirRecursos(empresaId, [v]),
    { sucesso: 'Contrato atualizado.', atualizar: [['empresas', 'recursos', empresaId]] },
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recursos do contrato</CardTitle>
        <CardDescription>
          Desligar um recurso não apaga nada: só impede o dono de ligá-lo. O que ele já ligou continua até ele desligar.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {consulta.isPending && <Skeleton className="h-16 w-full" aria-label="Carregando" />}
        {consulta.error && <Aviso erro>{consulta.error.message}</Aviso>}
        {consulta.data?.map((r) => (
          <Marcador
            key={r.recurso}
            rotulo={ROTULO_RECURSO[r.recurso]}
            checked={r.habilitado}
            disabled={alterar.isPending}
            onChange={(ev) => alterar.mutate({ recurso: r.recurso, habilitado: ev.target.checked })}
          />
        ))}
      </CardContent>
    </Card>
  )
}
