import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { plataforma } from '@/api/endpoints'
import { Estado, Paginacao, Titulo } from '@/components/comum'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatarDataHora } from '@/lib/datas'

/** Quem abriu qual empresa como suporte, quando e por quê. */
export function AcessosSuporte() {
  const [pagina, setPagina] = useState(1)
  const consulta = useQuery({
    queryKey: ['suporte', 'acessos', pagina],
    queryFn: () => plataforma.acessosSuporte(pagina),
    placeholderData: keepPreviousData,
  })
  const dados = consulta.data

  return (
    <>
      <Titulo>Acessos de suporte</Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error} vazio={dados?.total === 0 && 'Nenhum acesso de suporte registrado.'}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Quando</TableHead>
              <TableHead>Quem</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Motivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados?.itens.map((a) => (
              <TableRow key={a.acessoSuporteId}>
                <TableCell>{formatarDataHora(a.em, 'America/Sao_Paulo')}</TableCell>
                <TableCell>{a.adminNome}</TableCell>
                <TableCell><Link className="underline" to={`/admin/empresas/${a.empresaId}`}>{a.empresaNome}</Link></TableCell>
                <TableCell className="break-words">{a.motivo}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {dados && <Paginacao pagina={pagina} tamanho={dados.tamanho} total={dados.total} aoMudar={setPagina} />}
      </Estado>
    </>
  )
}
