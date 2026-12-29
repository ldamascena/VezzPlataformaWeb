export type Perfil = 'AdminPlataforma' | 'Dono' | 'Profissional'

export interface Sessao {
  token: string
  expiraEm: string
  usuarioId: string
  email: string
  perfil: Perfil
  /** Presente quando o administrador abriu uma empresa como suporte: guarda a sessão dele para voltar. */
  suporte?: { empresaId: string; empresaNome: string; admin: Sessao }
}

const CHAVE = 'vezz.sessao:v1'
const PERFIS: Perfil[] = ['AdminPlataforma', 'Dono', 'Profissional']

/** Lê as informações do JWT. Quem valida a assinatura é a API. */
export function criarSessao(token: string, expiraEm: string): Sessao | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, string>
    const perfil = claims.role as Perfil
    if (!claims.sub || !PERFIS.includes(perfil)) return null
    return { token, expiraEm, usuarioId: claims.sub, email: claims.email ?? '', perfil }
  } catch {
    return null
  }
}

export const expirada = (sessao: Sessao, agora = Date.now()) => Date.parse(sessao.expiraEm) <= agora

function carregar(): Sessao | null {
  try {
    const texto = sessionStorage.getItem(CHAVE)
    if (!texto) return null
    const sessao = JSON.parse(texto) as Sessao
    return expirada(sessao) ? null : sessao
  } catch {
    return null
  }
}

let atual = carregar()
let motivo: string | null = null
const ouvintes = new Set<() => void>()

function definir(sessao: Sessao | null) {
  atual = sessao
  try {
    if (sessao) sessionStorage.setItem(CHAVE, JSON.stringify(sessao))
    else sessionStorage.removeItem(CHAVE)
  } catch {
    // Sem armazenamento: a sessão vale só até recarregar.
  }
  ouvintes.forEach((avisar) => avisar())
}

export const sessaoStore = {
  obter: () => atual,
  /** Por que a última sessão terminou, para mostrar na tela de login. */
  motivoSaida: () => motivo,
  entrar(sessao: Sessao) {
    motivo = null
    definir(sessao)
  },
  /** O admin passa a ver o painel da empresa (somente leitura) sem perder a própria sessão. */
  entrarComoSuporte(sessaoDeSuporte: Sessao, empresaId: string, empresaNome: string) {
    const admin = atual
    if (!admin || admin.suporte) return
    motivo = null
    definir({ ...sessaoDeSuporte, suporte: { empresaId, empresaNome, admin } })
  },
  /** Devolve a sessão do admin. Quem chama decide para onde navegar. */
  sairDoSuporte() {
    const admin = atual?.suporte?.admin
    if (!admin || expirada(admin)) return this.sair('Sua sessão expirou. Entre novamente.')
    definir(admin)
  },
  sair(porque: string | null = null) {
    motivo = porque
    definir(null)
  },
  assinar(ouvinte: () => void) {
    ouvintes.add(ouvinte)
    return () => {
      ouvintes.delete(ouvinte)
    }
  },
}
