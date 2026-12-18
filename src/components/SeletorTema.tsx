import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { temaStore, type Tema } from '@/lib/tema'
import { useTema } from '@/lib/useTema'

const OPCOES = {
  sistema: { rotulo: 'Sistema', Icone: MonitorIcon, proximo: 'claro' },
  claro: { rotulo: 'Claro', Icone: SunIcon, proximo: 'escuro' },
  escuro: { rotulo: 'Escuro', Icone: MoonIcon, proximo: 'sistema' },
} satisfies Record<Tema, unknown>

export function SeletorTema() {
  const { rotulo, Icone, proximo } = OPCOES[useTema()]
  return (
    <Button variant="outline" size="sm" title="Trocar o tema" onClick={() => temaStore.definir(proximo as Tema)}>
      <Icone aria-hidden />
      Tema: {rotulo}
    </Button>
  )
}
