import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router'
import { inicioDoPerfil } from './inicio'
import { sessaoStore, type Perfil } from './session'
import { useSessao } from './useSessao'

/** Encerra a sessão quando o token expira e descarta os dados em cache ao sair. */
export function useControleDeSessao() {
  const sessao = useSessao()
  const cache = useQueryClient()

  useEffect(() => {
    if (!sessao) {
      cache.clear()
      return
    }
    const restante = Date.parse(sessao.expiraEm) - Date.now()
    const relogio = setTimeout(() => sessaoStore.sair('Sua sessão expirou. Entre novamente.'), Math.max(0, restante))
    return () => clearTimeout(relogio)
  }, [sessao, cache])
}

/** Só controla a navegação: quem protege os dados é a API. */
export function Protegida({ perfis }: { perfis: Perfil[] }) {
  const sessao = useSessao()
  if (!sessao) return <Navigate to="/entrar" replace />
  if (!perfis.includes(sessao.perfil)) return <Navigate to={inicioDoPerfil(sessao.perfil)} replace />
  return <Outlet />
}
