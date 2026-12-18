import { useSyncExternalStore } from 'react'
import { sessaoStore } from './session'

export const useSessao = () => useSyncExternalStore(sessaoStore.assinar, sessaoStore.obter)

export const useEhDono = () => useSessao()?.perfil === 'Dono'
