import { useSyncExternalStore } from 'react'
import { temaStore } from './tema'

export const useTema = () => useSyncExternalStore(temaStore.assinar, temaStore.obter)
