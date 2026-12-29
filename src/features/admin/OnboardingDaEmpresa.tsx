import { useQuery } from '@tanstack/react-query'
import { CheckCircle2Icon, CircleDashedIcon, CircleHelpIcon } from 'lucide-react'
import { empresas } from '@/api/endpoints'
import { Aviso } from '@/components/comum'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

/** O que a empresa já fez para começar a usar o Vezz. */
export function OnboardingDaEmpresa({ empresaId }: { empresaId: string }) {
  const consulta = useQuery({ queryKey: ['empresas', 'onboarding', empresaId], queryFn: () => empresas.onboarding(empresaId) })
  const o = consulta.data

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Primeiros passos{o && <span className="text-muted-foreground ml-2 text-sm font-normal">{o.concluidos} de {o.total}</span>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {consulta.isPending && <Skeleton className="h-24 w-full" aria-label="Carregando" />}
        {consulta.error && <Aviso erro>{consulta.error.message}</Aviso>}
        {o && (
          <div className="space-y-3">
            {o.dadosIndisponiveis && <Aviso erro>Alguns passos não puderam ser conferidos agora.</Aviso>}
            <progress className="h-2 w-full" value={o.concluidos} max={o.total} aria-label="Progresso dos primeiros passos" />
            <ul className="space-y-2 text-sm">
              {o.passos.map((p) => (
                <li key={p.chave} className="flex items-center gap-2" data-feito={p.feito ?? 'desconhecido'}>
                  {p.feito == null ? (
                    <CircleHelpIcon className="text-muted-foreground size-4" aria-label="Não conferido" />
                  ) : p.feito ? (
                    <CheckCircle2Icon className="size-4 text-green-600" aria-label="Feito" />
                  ) : (
                    <CircleDashedIcon className="text-muted-foreground size-4" aria-label="Pendente" />
                  )}
                  <span className={p.feito ? '' : 'text-muted-foreground'}>{p.titulo}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
