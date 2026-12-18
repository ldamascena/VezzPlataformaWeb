import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { ApiError } from '@/api/client'

/** "Dono.Email" (como a API envia) vira "dono.email" (nome do campo no formulário). */
export const nomeDoCampo = (chave: string) =>
  chave
    .split('.')
    .map((parte) => parte.charAt(0).toLowerCase() + parte.slice(1))
    .join('.')

/**
 * Marca nos campos os erros vindos da API e devolve o que não pertence a nenhum campo,
 * para ser mostrado no topo do formulário.
 */
export function aplicarErros<T extends FieldValues>(erro: unknown, form: UseFormReturn<T>): string | null {
  if (!(erro instanceof ApiError)) return 'Não foi possível concluir a operação.'
  if (Object.keys(erro.erros).length === 0) return erro.message

  const valores = form.getValues()
  const gerais: string[] = []
  for (const [chave, mensagens] of Object.entries(erro.erros)) {
    const campo = nomeDoCampo(chave)
    const valor = campo
      .split('.')
      .reduce<unknown>((atual, parte) => (atual as Record<string, unknown> | undefined)?.[parte], valores)
    // Chaves agregadas ("DadosPessoais", "corpo") não correspondem a um campo simples.
    if (valor !== undefined && (typeof valor !== 'object' || Array.isArray(valor)))
      form.setError(campo as Path<T>, { message: mensagens.join(' ') })
    else gerais.push(...mensagens)
  }
  return gerais.length ? gerais.join(' ') : null
}
