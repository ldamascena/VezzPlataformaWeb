import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { Navigate, Outlet } from 'react-router'
import { avisar } from '@/components/avisar'
import { inicioDoPerfil } from './inicio'
import { sessaoStore, type Perfil } from './session'
import { useSessao } from './useSessao'

/**
 * Encerra a sessão quando o token expira, descarta os dados em cache ao sair
 * e avisa quando se entra ou sai (pelo botão, por expirar ou por a API recusar o acesso).
 */
export function useControleDeSessao() {
  const sessao = useSessao()
  const cache = useQueryClient()
  // Começa com a sessão já guardada: recarregar a página não conta como entrar.
  const anterior = useRef(sessao)

  useEffect(() => {
    const antes = anterior.current
    anterior.current = sessao
    if (!antes && sessao) avisar('entrada', 'Você entrou', sessao.email)
    else if (antes && !sessao) {
      const motivo = sessaoStore.motivoSaida()
      if (motivo) avisar('alerta', 'Sessão encerrada', motivo)
      else avisar('saida', 'Você saiu', 'Até a próxima!')
    }
  }, [sessao])

  useEffect(() => {
    if (!sessao) {
      cache.clear()
      return
    }
    const restante = Date.parse(sessao.expiraEm) - Date.now()
    const relogio = setTimeout(
      // O suporte dura 30 minutos: ao acabar, o admin volta para a própria sessão.
      () => (sessao.suporte ? sessaoStore.sairDoSuporte() : sessaoStore.sair('Sua sessão expirou. Entre novamente.')),
      Math.max(0, restante),
    )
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
