import { useQuery } from '@tanstack/react-query'
import { empresas } from '@/api/endpoints'
import { Aviso } from '@/components/comum'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { tempoRelativo } from '@/lib/datas'

function Dado({ rotulo, valor }: { rotulo: string; valor: string | number | null | undefined }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{rotulo}</dt>
      <dd className="text-lg font-semibold">{valor ?? '—'}</dd>
    </div>
  )
}

export function SaudeDaEmpresa({ empresaId }: { empresaId: string }) {
  const consulta = useQuery({ queryKey: ['empresas', 'saude', empresaId], queryFn: () => empresas.saude(empresaId) })
  const s = consulta.data

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Saúde da empresa
          {s?.visivelNoApp && <Badge variant="secondary">Aparece no app</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {consulta.isPending && <Skeleton className="h-16 w-full" aria-label="Carregando" />}
        {consulta.error && <Aviso erro>{consulta.error.message}</Aviso>}
        {s && (
          <div className="space-y-3">
            {s.dadosIndisponiveis && <Aviso erro>Os dados de uso da empresa não responderam agora.</Aviso>}
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <Dado rotulo="Último acesso do dono" valor={tempoRelativo(s.ultimoAcessoDonoEm)} />
              <Dado rotulo="Profissionais ativos" valor={s.profissionaisAtivos} />
              <Dado rotulo="Clientes" valor={s.clientes} />
              <Dado rotulo="Serviços" valor={s.servicos} />
              <Dado rotulo="Agendamentos no mês" valor={s.agendamentosNoMes} />
              <Dado rotulo="Pedidos pendentes" valor={s.pedidosPendentes} />
            </dl>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
