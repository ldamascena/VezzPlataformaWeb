import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { empresas } from '@/api/endpoints'
import { Estado, Paginacao, Titulo } from '@/components/comum'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { documento, telefone } from '@/lib/formatos'

export function Empresas() {
  const [pagina, setPagina] = useState(1)
  const consulta = useQuery({
    queryKey: ['empresas', pagina],
    queryFn: () => empresas.listar(pagina),
    placeholderData: keepPreviousData,
  })
  const dados = consulta.data

  return (
    <>
      <Titulo acoes={<Button asChild><Link to="/admin/empresas/nova">Nova empresa</Link></Button>}>
        Empresas
      </Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error} vazio={dados?.total === 0 && 'Nenhuma empresa cadastrada.'}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>Situação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados?.itens.map((e) => (
              <TableRow key={e.empresaId}>
                <TableCell>
                  <Link className="font-medium underline" to={`/admin/empresas/${e.empresaId}`}>{e.nomeFantasia}</Link>
                </TableCell>
                <TableCell>{e.documento && documento(e.documento)}</TableCell>
                <TableCell>{telefone(e.telefone)}</TableCell>
                <TableCell>
                  <Badge variant={e.status === 'Ativa' ? 'secondary' : 'destructive'}>{e.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {dados && <Paginacao pagina={pagina} tamanho={dados.tamanho} total={dados.total} aoMudar={setPagina} />}
      </Estado>
    </>
  )
}
