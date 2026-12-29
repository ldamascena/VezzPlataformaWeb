import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { plataforma } from '@/api/endpoints'
import type { TipoEvento } from '@/api/types'
import { Estado, Paginacao, Selecao, Titulo } from '@/components/comum'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatarDataHora } from '@/lib/datas'

export const ROTULO_EVENTO: Record<TipoEvento, string> = {
  LoginRecusado: 'Login recusado',
  EmpresaSuspensa: 'Empresa suspensa',
  ErroServidor: 'Erro do servidor',
}

export function Eventos() {
  const [params, setParams] = useSearchParams()
  const empresaId = params.get('empresaId') ?? undefined
  const tipo = params.get('tipo') ?? ''
  const pagina = Number(params.get('pagina') ?? 1) || 1
  const consulta = useQuery({
    queryKey: ['eventos', empresaId, tipo, pagina],
    queryFn: () => plataforma.eventos({ empresaId, tipo, pagina }),
    placeholderData: keepPreviousData,
  })
  const dados = consulta.data
  const mudar = (chave: string, valor: string) => {
    const novo = new URLSearchParams(params)
    if (valor) novo.set(chave, valor)
    else novo.delete(chave)
    if (chave !== 'pagina') novo.delete('pagina')
    setParams(novo)
  }

  return (
    <>
      <Titulo>Eventos</Titulo>
      <p className="text-muted-foreground mb-4 text-sm">
        Logins recusados, empresas suspensas e erros do servidor dos últimos 30 dias. Não guardamos e-mails nem dados de clientes.
      </p>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="w-56">
          <Selecao aria-label="Tipo de evento" value={tipo} onChange={(ev) => mudar('tipo', ev.target.value)}>
            <option value="">Todos os tipos</option>
            {(Object.keys(ROTULO_EVENTO) as TipoEvento[]).map((t) => <option key={t} value={t}>{ROTULO_EVENTO[t]}</option>)}
          </Selecao>
        </div>
        {empresaId && (
          <Button variant="outline" size="sm" onClick={() => mudar('empresaId', '')}>Mostrar todas as empresas</Button>
        )}
      </div>
      <Estado carregando={consulta.isPending} erro={consulta.error} vazio={dados?.total === 0 && 'Nenhum evento no período.'}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Quando</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Descrição</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados?.itens.map((e) => (
              <TableRow key={e.eventoId}>
                <TableCell>{formatarDataHora(e.em, 'America/Sao_Paulo')}</TableCell>
                <TableCell>
                  <Badge variant={e.tipo === 'ErroServidor' ? 'destructive' : 'outline'}>{ROTULO_EVENTO[e.tipo]}</Badge>
                </TableCell>
                <TableCell>
                  {e.empresaId ? (
                    <Link className="underline" to={`/admin/empresas/${e.empresaId}`}>{e.empresaNome ?? 'Empresa'}</Link>
                  ) : '—'}
                </TableCell>
                <TableCell className="break-words">
                  {e.descricao}{e.caminho && <span className="text-muted-foreground"> · {e.caminho}</span>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {dados && <Paginacao pagina={pagina} tamanho={dados.tamanho} total={dados.total} aoMudar={(p) => mudar('pagina', String(p))} />}
      </Estado>
    </>
  )
}
