import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { clientes } from '@/api/endpoints'
import type { Cliente } from '@/api/types'
import { Aviso, Campo, InputMascarado, Marcador } from '@/components/comum'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useMinhaEmpresa } from '@/features/empresa/useMinhaEmpresa'
import { aplicarErros } from '@/lib/erros-formulario'
import { SEGMENTOS_COM_ALERGIAS } from '@/lib/formatos'
import * as m from '@/lib/mascaras'
import * as v from '@/lib/validacao'

const texto = z.string().max(500, 'Máximo de 500 caracteres.')

const esquema = z.object({
  nome: v.nome,
  telefone: v.telefoneCliente,
  email: v.emailOpcional,
  dataNascimento: z.string(),
  observacoes: texto,
  alergias: texto,
  consentimentoDadosSaude: z.boolean(),
})

export function FormularioCliente({ cliente, aoSalvar }: { cliente: Cliente | null; aoSalvar: () => void }) {
  const cache = useQueryClient()
  const [falha, setFalha] = useState<string | null>(null)
  const form = useForm({
    resolver: zodResolver(esquema),
    defaultValues: {
      nome: cliente?.nome ?? '',
      telefone: m.telefone(cliente?.telefone ?? ''),
      email: cliente?.email ?? '',
      dataNascimento: cliente?.dataNascimento ?? '',
      observacoes: cliente?.observacoes ?? '',
      alergias: cliente?.alergias ?? '',
      consentimentoDadosSaude: !!cliente?.consentimentoSaudeEm,
    },
  })
  const { errors: e, isSubmitting } = form.formState
  const empresa = useMinhaEmpresa()
  // Escondidos, os campos continuam no formulário: o PUT não apaga o que já está gravado.
  const pedeAlergias =
    !!cliente?.alergias || !!empresa.data?.segmentos.some((s) => SEGMENTOS_COM_ALERGIAS.has(s))

  const salvar = form.handleSubmit(async (d) => {
    setFalha(null)
    const dados = {
      nome: d.nome,
      telefone: v.normalizarTelefone(d.telefone),
      email: v.vazioParaNulo(d.email),
      dataNascimento: d.dataNascimento || null,
      observacoes: v.vazioParaNulo(d.observacoes),
      alergias: v.vazioParaNulo(d.alergias),
      consentimentoDadosSaude: d.consentimentoDadosSaude,
    }
    try {
      if (cliente) await clientes.salvar(cliente.clienteId, dados)
      else await clientes.criar(dados)
      await cache.invalidateQueries({ queryKey: ['clientes'] })
      toast.success('Cliente salvo.')
      aoSalvar()
    } catch (erro) {
      setFalha(aplicarErros(erro, form))
    }
  })

  return (
    <form onSubmit={salvar} className="space-y-4" noValidate>
      <Campo rotulo="Nome" erro={e.nome?.message}><Input {...form.register('nome')} /></Campo>
      <Campo rotulo="Telefone com DDD" erro={e.telefone?.message}>
        <InputMascarado type="tel" mascara={m.telefone} {...form.register('telefone')} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="E-mail (opcional)" erro={e.email?.message}>
          <Input type="email" {...form.register('email')} />
        </Campo>
        <Campo rotulo="Nascimento (opcional)" erro={e.dataNascimento?.message}>
          <Input type="date" {...form.register('dataNascimento')} />
        </Campo>
      </div>
      <Campo rotulo="Observações" erro={e.observacoes?.message}><Textarea {...form.register('observacoes')} /></Campo>
      {pedeAlergias && (
        <>
          <Campo
            rotulo="Alergias"
            ajuda="Dado de saúde: só pode ser gravado com o consentimento do cliente."
            erro={e.alergias?.message}
          >
            <Textarea {...form.register('alergias')} />
          </Campo>
          <Marcador
            rotulo="Cliente consentiu com o registro de dados de saúde"
            {...form.register('consentimentoDadosSaude')}
          />
        </>
      )}
      <Aviso erro>{falha}</Aviso>
      <Button type="submit" disabled={isSubmitting}>Salvar</Button>
    </form>
  )
}
