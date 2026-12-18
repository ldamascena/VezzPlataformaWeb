import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { clientes } from '@/api/endpoints'
import { useEhDono } from '@/auth/useSessao'
import { Estado, Paginacao, Titulo } from '@/components/comum'
import { Confirmar } from '@/components/Confirmar'
import { Janela } from '@/components/Janela'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAcao } from '@/components/useAcao'
import { telefone } from '@/lib/formatos'
import { normalizarTelefone } from '@/lib/validacao'
import { FormularioCliente } from './FormularioCliente'

/** A lista não traz alergias nem observações: busca o cadastro completo antes de editar. */
function Edicao({ clienteId, aoFechar }: { clienteId: string; aoFechar: () => void }) {
  const consulta = useQuery({
    queryKey: ['clientes', 'edicao', clienteId],
    queryFn: () => clientes.obter(clienteId),
    // O PUT apaga o que for omitido, então o formulário parte sempre do dado atual.
    gcTime: 0,
    staleTime: 0,
  })
  return (
    <Janela titulo="Editar cliente" aoFechar={aoFechar}>
      <Estado carregando={consulta.isPending} erro={consulta.error}>
        {consulta.data && <FormularioCliente cliente={consulta.data} aoSalvar={aoFechar} />}
      </Estado>
    </Janela>
  )
}

export function Clientes() {
  const dono = useEhDono()
  const [pagina, setPagina] = useState(1)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('')
  // undefined: fechado; null: novo.
  const [editando, setEditando] = useState<string | null | undefined>(undefined)
  const consulta = useQuery({
    queryKey: ['clientes', 'lista', pagina, filtro],
    queryFn: () => clientes.listar(pagina, filtro),
    placeholderData: keepPreviousData,
  })
  const excluir = useAcao((id: string) => clientes.excluir(id), {
    sucesso: 'Cliente excluído.',
    atualizar: [['clientes']],
  })
  const dados = consulta.data

  function buscar(evento: FormEvent) {
    evento.preventDefault()
    setPagina(1)
    setFiltro(normalizarTelefone(busca))
  }

  return (
    <>
      <Titulo acoes={<Button onClick={() => setEditando(null)}>Novo cliente</Button>}>Clientes</Titulo>
      <form onSubmit={buscar} className="mb-4 flex max-w-md gap-2">
        <Input
          type="tel"
          aria-label="Telefone"
          placeholder="Telefone completo com DDD"
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value)
            if (!e.target.value) {
              setFiltro('')
              setPagina(1)
            }
          }}
        />
        <Button type="submit" variant="outline">Buscar</Button>
      </form>
      <Estado carregando={consulta.isPending} erro={consulta.error} vazio={dados?.total === 0 && 'Nenhum cliente encontrado.'}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados?.itens.map((c) => (
              <TableRow key={c.clienteId}>
                <TableCell className="font-medium">{c.nome}</TableCell>
                <TableCell>{telefone(c.telefone)}</TableCell>
                <TableCell><Badge variant="outline">{c.veioDoApp ? 'Aplicativo' : 'Balcão'}</Badge></TableCell>
                <TableCell className="space-x-2 text-right">
                  <Button variant="outline" size="sm" onClick={() => setEditando(c.clienteId)}>Editar</Button>
                  {dono && (
                    <Confirmar
                      rotulo="Excluir"
                      variante="ghost"
                      titulo="Excluir o cliente?"
                      descricao={`${c.nome} deixa de aparecer. Não é possível com agendamento futuro.`}
                      aoConfirmar={() => excluir.mutate(c.clienteId)}
                    />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {dados && <Paginacao pagina={pagina} tamanho={dados.tamanho} total={dados.total} aoMudar={setPagina} />}
      </Estado>
      {editando === null && (
        <Janela titulo="Novo cliente" aoFechar={() => setEditando(undefined)}>
          <FormularioCliente cliente={null} aoSalvar={() => setEditando(undefined)} />
        </Janela>
      )}
      {editando && <Edicao clienteId={editando} aoFechar={() => setEditando(undefined)} />}
    </>
  )
}
