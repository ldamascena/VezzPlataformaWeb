import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { toast } from 'sonner'

/** Ação de um botão (sem formulário): avisa o resultado e atualiza as listas. */
export function useAcao<V>(
  executar: (variaveis: V) => Promise<unknown>,
  { sucesso, atualizar }: { sucesso: string; atualizar: QueryKey[] },
) {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: executar,
    onSuccess: () => toast.success(sucesso),
    onError: (erro) => toast.error(erro.message),
    // Também depois de um erro: um 409 costuma significar que a lista está desatualizada.
    onSettled: () => Promise.all(atualizar.map((queryKey) => cache.invalidateQueries({ queryKey }))),
  })
}
