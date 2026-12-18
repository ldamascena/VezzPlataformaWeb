import { cn } from '@/lib/utils'

/** Um V cujo braço direito sobe como um "check": pedido confirmado. Mesmo desenho de public/favicon.svg. */
export function Logo({ className, soSimbolo = false }: { className?: string; soSimbolo?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-xl font-bold tracking-tight', className)}>
      <svg viewBox="0 0 32 32" className="size-[1.6em] shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path
          d="M7.5 11 L13.5 23 L25 8"
          fill="none"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-primary-foreground"
        />
      </svg>
      <span className={cn(soSimbolo && 'sr-only')}>Vezz</span>
    </span>
  )
}
