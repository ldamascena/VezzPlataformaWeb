export type PosicaoMenu = 'lateral' | 'topo'

export interface PreferenciaMenu {
  posicao: PosicaoMenu
  recolhido: boolean
}

const CHAVE = 'vezz.menu:v1'
const PADRAO: PreferenciaMenu = { posicao: 'lateral', recolhido: false }
const ouvintes = new Set<() => void>()

export function lerMenu(): PreferenciaMenu {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Partial<PreferenciaMenu> | null
    return {
      posicao: salvo?.posicao === 'topo' ? 'topo' : 'lateral',
      recolhido: salvo?.recolhido === true,
    }
  } catch {
    return PADRAO
  }
}

// Objeto estável entre mudanças: o useSyncExternalStore compara por referência.
let atual = lerMenu()

export const menuStore = {
  obter: () => atual,
  alterar(mudanca: Partial<PreferenciaMenu>) {
    atual = { ...atual, ...mudanca }
    try {
      localStorage.setItem(CHAVE, JSON.stringify(atual))
    } catch {
      // Sem armazenamento (modo privado): a escolha vale só até recarregar.
    }
    ouvintes.forEach((avisar) => avisar())
  },
  assinar(ouvinte: () => void) {
    ouvintes.add(ouvinte)
    return () => {
      ouvintes.delete(ouvinte)
    }
  },
}
