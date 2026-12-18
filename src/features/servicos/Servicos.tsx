import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { servicos } from '@/api/endpoints'
import type { Segmento, Servico } from '@/api/types'
import { useEhDono } from '@/auth/useSessao'
import { Aviso, Campo, Estado, Marcador, Paginacao, Selecao, Titulo } from '@/components/comum'
import { Confirmar } from '@/components/Confirmar'
import { Janela } from '@/components/Janela'
import { Situacao } from '@/components/Situacao'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { useAcao } from '@/components/useAcao'
import { useMinhaEmpresa } from '@/features/empresa/useMinhaEmpresa'
import { aplicarErros } from '@/lib/erros-formulario'
import { moeda, SEGMENTOS } from '@/lib/formatos'
import * as v from '@/lib/validacao'

const esquema = z.object({
  nome: v.nome,
  segmento: z.enum(Object.keys(SEGMENTOS) as [Segmento, ...Segmento[]]),
  preco: z
    .string()
    .refine(
      (t) => /^\d+([.,]\d{1,2})?$/.test(t.trim()) && Number(t.replace(',', '.')) <= 100_000,
      'De 0 a 100000, com até 2 casas.',
    ),
  duracaoMinutos: z.string().refine((t) => {
    const minutos = Number(t)
    return minutos >= 5 && minutos <= 720 && minutos % 5 === 0
  }, 'De 5 a 720 minutos, em múltiplos de 5.'),
  descricao: z.string().max(500, 'Máximo de 500 caracteres.'),
  ativo: z.boolean(),
})

function Formulario({
  servico, segmentos, aoFechar,
}: { servico: Servico | null; segmentos: Segmento[]; aoFechar: () => void }) {
  // Os ramos da empresa, mais o que o serviço já usa.
  const opcoes = servico && !segmentos.includes(servico.segmento) ? [...segmentos, servico.segmento] : segmentos
  const cache = useQueryClient()
  const [falha, setFalha] = useState<string | null>(null)
  const form = useForm({
    resolver: zodResolver(esquema),
    defaultValues: {
      nome: servico?.nome ?? '',
      segmento: servico?.segmento ?? opcoes[0],
      preco: servico ? String(servico.preco).replace('.', ',') : '',
      duracaoMinutos: String(servico?.duracaoMinutos ?? 30),
      descricao: servico?.descricao ?? '',
      ativo: servico?.ativo ?? true,
    },
  })
  const { errors: e, isSubmitting } = form.formState

  const salvar = form.handleSubmit(async (d) => {
    setFalha(null)
    const dados = {
      nome: d.nome,
      segmento: d.segmento,
      preco: Number(d.preco.replace(',', '.')),
      duracaoMinutos: Number(d.duracaoMinutos),
      descricao: v.vazioParaNulo(d.descricao),
    }
    try {
      if (servico) await servicos.salvar(servico.servicoId, { ...dados, ativo: d.ativo })
      else await servicos.criar(dados)
      await cache.invalidateQueries({ queryKey: ['servicos'] })
      toast.success('Serviço salvo.')
      aoFechar()
    } catch (erro) {
      setFalha(aplicarErros(erro, form))
    }
  })

  return (
    <Janela titulo={servico ? 'Editar serviço' : 'Novo serviço'} aoFechar={aoFechar}>
      <form onSubmit={salvar} className="space-y-4" noValidate>
        <Campo rotulo="Nome" erro={e.nome?.message}><Input {...form.register('nome')} /></Campo>
        <Campo rotulo="Segmento" erro={e.segmento?.message}>
          <Selecao {...form.register('segmento')}>
            {opcoes.map((valor) => <option key={valor} value={valor}>{SEGMENTOS[valor]}</option>)}
          </Selecao>
        </Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo rotulo="Preço (R$)" erro={e.preco?.message}>
            <Input inputMode="decimal" {...form.register('preco')} />
          </Campo>
          <Campo rotulo="Duração (minutos)" erro={e.duracaoMinutos?.message}>
            <Input type="number" min={5} max={720} step={5} {...form.register('duracaoMinutos')} />
          </Campo>
        </div>
        <Campo rotulo="Descrição (opcional)" erro={e.descricao?.message}>
          <Textarea {...form.register('descricao')} />
        </Campo>
        {servico && <Marcador rotulo="Ativo" {...form.register('ativo')} />}
        <Aviso erro>{falha}</Aviso>
        <Button type="submit" disabled={isSubmitting}>Salvar</Button>
      </form>
    </Janela>
  )
}

export function Servicos() {
  const dono = useEhDono()
  const empresa = useMinhaEmpresa()
  // Se a empresa não puder ser lida, oferece todos os ramos.
  const segmentos = empresa.data?.segmentos ?? (Object.keys(SEGMENTOS) as Segmento[])
  const [pagina, setPagina] = useState(1)
  // undefined: fechado; null: novo.
  const [editando, setEditando] = useState<Servico | null | undefined>(undefined)
  const consulta = useQuery({
    queryKey: ['servicos', 'lista', pagina],
    queryFn: () => servicos.listar(pagina),
    placeholderData: keepPreviousData,
  })
  const excluir = useAcao((id: string) => servicos.excluir(id), {
    sucesso: 'Serviço excluído.',
    atualizar: [['servicos']],
  })
  const dados = consulta.data

  return (
    <>
      <Titulo acoes={dono && <Button onClick={() => setEditando(null)}>Novo serviço</Button>}>Serviços</Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error} vazio={dados?.total === 0 && 'Nenhum serviço cadastrado.'}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Segmento</TableHead>
              <TableHead>Preço</TableHead>
              <TableHead>Duração</TableHead>
              <TableHead>Situação</TableHead>
              {dono && <TableHead className="text-right">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados?.itens.map((s) => (
              <TableRow key={s.servicoId}>
                <TableCell className="font-medium">{s.nome}</TableCell>
                <TableCell>{SEGMENTOS[s.segmento]}</TableCell>
                <TableCell>{moeda(s.preco)}</TableCell>
                <TableCell>{s.duracaoMinutos} min</TableCell>
                <TableCell>
                  <Situacao de="servico" valor={s.ativo ? 'Ativo' : 'Inativo'} />
                </TableCell>
                {dono && (
                  <TableCell className="space-x-2 text-right">
                    <Button variant="outline" size="sm" onClick={() => setEditando(s)}>Editar</Button>
                    <Confirmar
                      rotulo="Excluir"
                      variante="ghost"
                      titulo="Excluir o serviço?"
                      descricao={`"${s.nome}" deixa de aparecer nas listas.`}
                      aoConfirmar={() => excluir.mutate(s.servicoId)}
                    />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {dados && <Paginacao pagina={pagina} tamanho={dados.tamanho} total={dados.total} aoMudar={setPagina} />}
      </Estado>
      {editando !== undefined && !empresa.isPending && (
        <Formulario servico={editando} segmentos={segmentos} aoFechar={() => setEditando(undefined)} />
      )}
    </>
  )
}
