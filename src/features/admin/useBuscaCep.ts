import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { buscarCep, type EnderecoDoCep } from '@/api/viacep'
import { soDigitos } from '@/lib/formatos'
import type { FormularioEmpresa } from './empresa-formulario'

const CAMPOS = ['logradouro', 'bairro', 'cidade', 'uf'] as const

const MENSAGENS = {
  buscando: 'Buscando o endereço…',
  achou: 'Endereço preenchido. Confira e informe o número.',
  naoAchou: 'CEP não encontrado. Preencha o endereço à mão.',
  falhou: 'Não foi possível consultar o CEP. Preencha o endereço à mão.',
}

/** Preenche o endereço quando o CEP fica completo. Tudo continua editável. */
export function useBuscaCep(form: UseFormReturn<FormularioEmpresa>) {
  const cache = useQueryClient()
  const [situacao, setSituacao] = useState<keyof typeof MENSAGENS | null>(null)
  const ultimo = useRef('')
  const preenchido = useRef<Partial<EnderecoDoCep>>({})

  async function aoMudarCep(texto: string) {
    const cep = soDigitos(texto)
    if (cep === ultimo.current) return
    ultimo.current = cep
    if (cep.length !== 8) return setSituacao(null)

    setSituacao('buscando')
    try {
      const endereco = await cache.fetchQuery({
        queryKey: ['cep', cep],
        queryFn: () => buscarCep(cep),
        staleTime: Infinity,
        retry: false,
      })
      // O CEP mudou enquanto a consulta andava: esta resposta já não vale.
      if (ultimo.current !== cep) return
      if (!endereco) return setSituacao('naoAchou')

      for (const nome of CAMPOS) {
        const campo = `endereco.${nome}` as const
        // CEP geral de cidade vem sem rua e bairro: apaga só o que a busca anterior preencheu,
        // nunca o que foi digitado.
        if (endereco[nome] || form.getValues(campo) === preenchido.current[nome])
          form.setValue(campo, endereco[nome], { shouldValidate: form.formState.isSubmitted })
      }
      preenchido.current = endereco
      setSituacao('achou')
      if (endereco.logradouro) form.setFocus('endereco.numero')
    } catch {
      if (ultimo.current !== cep) return
      // Permite tentar de novo o mesmo CEP.
      ultimo.current = ''
      setSituacao('falhou')
    }
  }

  return { aoMudarCep, mensagemCep: situacao ? MENSAGENS[situacao] : undefined }
}
