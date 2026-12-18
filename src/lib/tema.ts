export type Tema = 'sistema' | 'claro' | 'escuro'

// O script do index.html usa a mesma chave e a mesma regra.
const CHAVE = 'vezz.tema:v1'
const consulta = window.matchMedia?.('(prefers-color-scheme: dark)')
const ouvintes = new Set<() => void>()

function ler(): Tema {
  try {
    const salvo = localStorage.getItem(CHAVE)
    return salvo === 'claro' || salvo === 'escuro' ? salvo : 'sistema'
  } catch {
    return 'sistema'
  }
}

let atual = ler()

function aplicar() {
  const escuro = atual === 'escuro' || (atual === 'sistema' && !!consulta?.matches)
  document.documentElement.classList.toggle('dark', escuro)
}

consulta?.addEventListener('change', aplicar)
aplicar()

export const temaStore = {
  obter: () => atual,
  definir(tema: Tema) {
    atual = tema
    try {
      localStorage.setItem(CHAVE, tema)
    } catch {
      // Sem armazenamento (modo privado): o tema vale só até recarregar.
    }
    aplicar()
    ouvintes.forEach((avisar) => avisar())
  },
  assinar(ouvinte: () => void) {
    ouvintes.add(ouvinte)
    return () => {
      ouvintes.delete(ouvinte)
    }
  },
}
