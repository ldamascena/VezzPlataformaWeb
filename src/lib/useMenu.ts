import { useSyncExternalStore } from 'react'
import { menuStore } from './menu'

export const useMenu = () => useSyncExternalStore(menuStore.assinar, menuStore.obter)
