import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { temaStore, type Tema } from '@/lib/tema'
import { useTema } from '@/lib/useTema'

const OPCOES = {
  sistema: { rotulo: 'Sistema', Icone: MonitorIcon, proximo: 'claro' },
  claro: { rotulo: 'Claro', Icone: SunIcon, proximo: 'escuro' },
  escuro: { rotulo: 'Escuro', Icone: MoonIcon, proximo: 'sistema' },
} satisfies Record<Tema, unknown>

/** Compacto: só o ícone, com o nome do tema para leitores de tela e na dica. */
export function SeletorTema({ compacto = false }: { compacto?: boolean }) {
  const { rotulo, Icone, proximo } = OPCOES[useTema()]
  return (
    <Button
      variant="outline"
      size={compacto ? 'icon-sm' : 'sm'}
      title={`Tema: ${rotulo}. Clique para trocar.`}
      onClick={() => temaStore.definir(proximo as Tema)}
    >
      <Icone aria-hidden />
      {compacto ? <span className="sr-only">Tema: {rotulo}</span> : `Tema: ${rotulo}`}
    </Button>
  )
}
