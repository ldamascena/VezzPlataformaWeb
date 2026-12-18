import { LogInIcon, LogOutIcon, TriangleAlertIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const TIPOS = {
  entrada: { Icone: LogInIcon, cor: 'text-success', barra: 'bg-success' },
  saida: { Icone: LogOutIcon, cor: 'text-primary', barra: 'bg-primary' },
  alerta: { Icone: TriangleAlertIcon, cor: 'text-warning', barra: 'bg-warning' },
}

export type TipoAviso = keyof typeof TIPOS

interface Props {
  id: string | number
  tipo: TipoAviso
  titulo: string
  descricao?: string
  duracao: number
}

/** Aviso do sonner com uma barra que mostra quanto falta para ele sumir. */
export function AvisoProgresso({ id, tipo, titulo, descricao, duracao }: Props) {
  const { Icone, cor, barra } = TIPOS[tipo]
  return (
    <div className="bg-popover text-popover-foreground relative w-[356px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border p-4 pr-10 shadow-lg">
      <div className="flex gap-3">
        <Icone className={cn('mt-0.5 size-4 shrink-0', cor)} aria-hidden />
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium">{titulo}</p>
          {descricao && <p className="text-muted-foreground truncate text-sm">{descricao}</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={() => toast.dismiss(id)}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute top-2 right-2 rounded-md p-1 outline-none focus-visible:ring-3"
      >
        <XIcon className="size-4" aria-hidden />
        <span className="sr-only">Fechar aviso</span>
      </button>
      <div
        aria-hidden
        className={cn('aviso-barra absolute bottom-0 left-0 h-1 w-full origin-left', barra)}
        style={{ animationDuration: `${duracao}ms` }}
      />
    </div>
  )
}
