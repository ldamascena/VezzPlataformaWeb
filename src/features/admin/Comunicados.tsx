import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { plataforma } from '@/api/endpoints'
import type { Comunicado } from '@/api/types'
import { Aviso, Campo, Estado, Marcador, Paginacao, Titulo } from '@/components/comum'
import { Janela } from '@/components/Janela'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { formatarDataHora } from '@/lib/datas'

// <input type="datetime-local"> trabalha com a hora local do navegador, sem fuso.
const paraCampo = (iso: string) => {
  const d = new Date(iso)
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${dois(d.getHours())}:${dois(d.getMinutes())}`
}
const paraIso = (campo: string) => new Date(campo).toISOString()

function Formulario({ comunicado, aoFechar }: { comunicado: Comunicado | null; aoFechar: () => void }) {
  const cache = useQueryClient()
  const [agora] = useState(() => Date.now())
  const [titulo, setTitulo] = useState(comunicado?.titulo ?? '')
  const [mensagem, setMensagem] = useState(comunicado?.mensagem ?? '')
  const [inicio, setInicio] = useState(paraCampo(comunicado?.inicioEm ?? new Date(agora).toISOString()))
  const [fim, setFim] = useState(paraCampo(comunicado?.fimEm ?? new Date(agora + 24 * 3_600_000).toISOString()))
  const [ativo, setAtivo] = useState(comunicado?.ativo ?? true)
  const [falha, setFalha] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function salvar() {
    setFalha(null)
    setEnviando(true)
    try {
      const dados = { titulo, mensagem, inicioEm: paraIso(inicio), fimEm: paraIso(fim) }
      if (comunicado) await plataforma.salvarComunicado(comunicado.comunicadoId, { ...dados, ativo })
      else await plataforma.criarComunicado(dados)
      await cache.invalidateQueries({ queryKey: ['comunicados'] })
      toast.success('Comunicado salvo.')
      aoFechar()
    } catch (erro) {
      setFalha(erro instanceof Error ? erro.message : 'Não foi possível salvar.')
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={comunicado ? 'Editar comunicado' : 'Novo comunicado'} descricao="Aparece no painel de todas as empresas durante o período." aoFechar={aoFechar}>
      <form className="space-y-4" onSubmit={(ev) => { ev.preventDefault(); void salvar() }} noValidate>
        <Campo rotulo="Título"><Input value={titulo} maxLength={100} onChange={(ev) => setTitulo(ev.target.value)} /></Campo>
        <Campo rotulo="Mensagem"><Textarea value={mensagem} maxLength={1000} onChange={(ev) => setMensagem(ev.target.value)} /></Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo rotulo="Início"><Input type="datetime-local" value={inicio} onChange={(ev) => setInicio(ev.target.value)} /></Campo>
          <Campo rotulo="Fim"><Input type="datetime-local" value={fim} onChange={(ev) => setFim(ev.target.value)} /></Campo>
        </div>
        {comunicado && <Marcador rotulo="Ativo" checked={ativo} onChange={(ev) => setAtivo(ev.target.checked)} />}
        <Aviso erro>{falha}</Aviso>
        <Button type="submit" disabled={enviando}>Salvar</Button>
      </form>
    </Janela>
  )
}

export function Comunicados() {
  const [pagina, setPagina] = useState(1)
  // undefined: fechado; null: novo.
  const [editando, setEditando] = useState<Comunicado | null | undefined>(undefined)
  const consulta = useQuery({
    queryKey: ['comunicados', 'lista', pagina],
    queryFn: () => plataforma.comunicados(pagina),
    placeholderData: keepPreviousData,
  })
  const dados = consulta.data
  const [agora] = useState(() => Date.now())

  return (
    <>
      <Titulo acoes={<Button onClick={() => setEditando(null)}>Novo comunicado</Button>}>Comunicados</Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error} vazio={dados?.total === 0 && 'Nenhum comunicado criado.'}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Período</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados?.itens.map((c) => {
              const noAr = c.ativo && Date.parse(c.inicioEm) <= agora && agora < Date.parse(c.fimEm)
              return (
                <TableRow key={c.comunicadoId}>
                  <TableCell className="font-medium">{c.titulo}</TableCell>
                  <TableCell>{formatarDataHora(c.inicioEm, 'America/Sao_Paulo')} a {formatarDataHora(c.fimEm, 'America/Sao_Paulo')}</TableCell>
                  <TableCell><Badge variant={noAr ? 'success' : 'outline'}>{noAr ? 'No ar' : c.ativo ? 'Fora do período' : 'Desativado'}</Badge></TableCell>
                  <TableCell className="text-right"><Button variant="outline" size="sm" onClick={() => setEditando(c)}>Editar</Button></TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        {dados && <Paginacao pagina={pagina} tamanho={dados.tamanho} total={dados.total} aoMudar={setPagina} />}
      </Estado>
      {editando !== undefined && <Formulario comunicado={editando} aoFechar={() => setEditando(undefined)} />}
    </>
  )
}
