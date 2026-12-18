import type { ComponentProps, ReactNode } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function Titulo({ children, acoes }: { children: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">{children}</h1>
      <div className="flex flex-wrap gap-2">{acoes}</div>
    </div>
  )
}

export function Campo({
  rotulo, erro, ajuda, children, className,
}: { rotulo: string; erro?: string; ajuda?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('space-y-1', className)}>
      {/* O controle fica dentro do rótulo, o que associa os dois sem precisar de ids. */}
      <Label className="flex flex-col items-stretch gap-1.5">
        <span>{rotulo}</span>
        {children}
      </Label>
      {ajuda && <p className="text-muted-foreground text-xs">{ajuda}</p>}
      {erro && <p className="text-destructive text-xs" role="alert">{erro}</p>}
    </div>
  )
}

export function Selecao({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full rounded-lg border px-2 text-sm outline-none focus-visible:ring-3',
        className,
      )}
      {...props}
    />
  )
}

export function Marcador({ rotulo, ...props }: ComponentProps<'input'> & { rotulo: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="accent-primary size-4" {...props} />
      {rotulo}
    </label>
  )
}

export function Aviso({ children, erro = false }: { children: ReactNode; erro?: boolean }) {
  if (!children) return null
  return (
    <Alert variant={erro ? 'destructive' : 'default'} className="mb-4">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

export function Estado({
  carregando, erro, vazio, children,
}: { carregando: boolean; erro: Error | null; vazio?: string | false; children: ReactNode }) {
  if (carregando)
    return (
      <div className="space-y-2" aria-label="Carregando">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-2/3" />
      </div>
    )
  if (erro) return <Aviso erro>{erro.message}</Aviso>
  if (vazio) return <p className="text-muted-foreground py-8 text-center text-sm">{vazio}</p>
  return children
}

export function Paginacao({
  pagina, tamanho, total, aoMudar,
}: { pagina: number; tamanho: number; total: number; aoMudar: (pagina: number) => void }) {
  const paginas = Math.max(1, Math.ceil(total / tamanho))
  if (paginas === 1 && pagina === 1) return null
  return (
    <div className="mt-4 flex items-center justify-end gap-3 text-sm">
      <span className="text-muted-foreground">Página {pagina} de {paginas}</span>
      <Button variant="outline" size="sm" disabled={pagina <= 1} onClick={() => aoMudar(pagina - 1)}>
        Anterior
      </Button>
      <Button variant="outline" size="sm" disabled={pagina >= paginas} onClick={() => aoMudar(pagina + 1)}>
        Próxima
      </Button>
    </div>
  )
}

export function Confirmar({
  rotulo, titulo, descricao, aoConfirmar, variante = 'outline', desabilitado,
}: {
  rotulo: string
  titulo: string
  descricao: string
  aoConfirmar: () => void
  variante?: 'outline' | 'destructive' | 'ghost' | 'default'
  desabilitado?: boolean
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={variante} size="sm" disabled={desabilitado}>{rotulo}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descricao}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction onClick={aoConfirmar}>Confirmar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
