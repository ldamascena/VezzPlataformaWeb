import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { planos } from '@/api/endpoints'
import type { Plano } from '@/api/types'
import { Aviso, Campo, Estado, InputMascarado, Marcador, Paginacao, Titulo } from '@/components/comum'
import { Janela } from '@/components/Janela'
import { Situacao } from '@/components/Situacao'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { aplicarErros } from '@/lib/erros-formulario'
import { moeda } from '@/lib/formatos'
import * as m from '@/lib/mascaras'

const esquema = z.object({
  nome: z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(60, 'Máximo de 60 caracteres.'),
  valorMensal: z.string().refine((t) => m.paraNumero(t) <= 100_000, 'Informe um valor de até R$ 100.000,00.'),
  ativo: z.boolean(),
})

function Formulario({ plano, aoFechar }: { plano: Plano | null; aoFechar: () => void }) {
  const cache = useQueryClient()
  const [falha, setFalha] = useState<string | null>(null)
  const form = useForm({
    resolver: zodResolver(esquema),
    defaultValues: { nome: plano?.nome ?? '', valorMensal: m.dinheiroDe(plano?.valorMensal), ativo: plano?.ativo ?? true },
  })
  const { errors: e, isSubmitting } = form.formState

  const salvar = form.handleSubmit(async (d) => {
    setFalha(null)
    const dados = { nome: d.nome, valorMensal: m.paraNumero(d.valorMensal) }
    try {
      if (plano) await planos.salvar(plano.planoId, { ...dados, ativo: d.ativo })
      else await planos.criar(dados)
      await cache.invalidateQueries({ queryKey: ['planos'] })
      toast.success('Plano salvo.')
      aoFechar()
    } catch (erro) {
      setFalha(aplicarErros(erro, form))
    }
  })

  return (
    <Janela
      titulo={plano ? 'Editar plano' : 'Novo plano'}
      descricao={plano ? 'Mudar o valor vale só para quem contratar o plano daqui para frente.' : undefined}
      aoFechar={aoFechar}
    >
      <form onSubmit={salvar} className="space-y-4" noValidate>
        <Campo rotulo="Nome" erro={e.nome?.message}><Input {...form.register('nome')} /></Campo>
        <Campo rotulo="Valor mensal (R$)" erro={e.valorMensal?.message}>
          <InputMascarado inputMode="numeric" placeholder="0,00" mascara={m.dinheiro} {...form.register('valorMensal')} />
        </Campo>
        {plano && <Marcador rotulo="Ativo (aparece na escolha de plano das empresas)" {...form.register('ativo')} />}
        <Aviso erro>{falha}</Aviso>
        <Button type="submit" disabled={isSubmitting}>Salvar</Button>
      </form>
    </Janela>
  )
}

export function Planos() {
  const [pagina, setPagina] = useState(1)
  // undefined: fechado; null: novo.
  const [editando, setEditando] = useState<Plano | null | undefined>(undefined)
  const consulta = useQuery({
    queryKey: ['planos', 'lista', pagina],
    queryFn: () => planos.listar(pagina),
    placeholderData: keepPreviousData,
  })
  const dados = consulta.data

  return (
    <>
      <Titulo acoes={<Button onClick={() => setEditando(null)}>Novo plano</Button>}>Planos</Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error} vazio={dados?.total === 0 && 'Nenhum plano cadastrado.'}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Valor mensal</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados?.itens.map((p) => (
              <TableRow key={p.planoId}>
                <TableCell className="font-medium">{p.nome}</TableCell>
                <TableCell>{moeda(p.valorMensal)}</TableCell>
                <TableCell><Situacao de="servico" valor={p.ativo ? 'Ativo' : 'Inativo'} /></TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" onClick={() => setEditando(p)}>Editar</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {dados && <Paginacao pagina={pagina} tamanho={dados.tamanho} total={dados.total} aoMudar={setPagina} />}
      </Estado>
      {editando !== undefined && <Formulario plano={editando} aoFechar={() => setEditando(undefined)} />}
    </>
  )
}
