import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { empresas } from '@/api/endpoints'
import { Aviso, Estado, Titulo } from '@/components/comum'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { moeda } from '@/lib/formatos'
import { formatarDia } from '@/lib/datas'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: number; detalhe?: string }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-muted-foreground text-sm font-medium">{rotulo}</CardTitle></CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold" aria-label={`${rotulo}: ${valor}`}>{valor}</p>
        {detalhe && <p className="text-muted-foreground mt-1 text-xs">{detalhe}</p>}
      </CardContent>
    </Card>
  )
}

export function Painel() {
  const consulta = useQuery({ queryKey: ['empresas', 'resumo'], queryFn: empresas.resumo })
  const r = consulta.data

  return (
    <>
      <Titulo>Painel</Titulo>
      <Estado carregando={consulta.isPending} erro={consulta.error}>
        {r && (
          <div className="space-y-6">
            {r.empresasSemDados > 0 && (
              <Aviso erro>
                {r.empresasSemDados === 1
                  ? '1 empresa não respondeu e ficou fora dos números de atividade.'
                  : `${r.empresasSemDados} empresas não responderam e ficaram fora dos números de atividade.`}
              </Aviso>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Numero rotulo="Empresas ativas" valor={r.ativas} detalhe={`${r.totalEmpresas} no total`} />
              <Numero rotulo="Suspensas" valor={r.suspensas} />
              <Numero rotulo="Novas em 7 dias" valor={r.novasEm7Dias} detalhe={`${r.novasEm30Dias} em 30 dias`} />
              <Numero rotulo="Aparecem no app" valor={r.visiveisNoApp} />
              <Numero rotulo="Agendamentos em 7 dias" valor={r.agendamentos7Dias} detalhe={`${r.agendamentos30Dias} em 30 dias`} />
              <Numero rotulo="Pedidos em 7 dias" valor={r.pedidos7Dias} detalhe={`${r.pedidos30Dias} em 30 dias`} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Numero rotulo="Em atraso" valor={r.emAtraso} />
              <Numero rotulo="Vencem em 7 dias" valor={r.vencemEm7Dias} />
              <Numero rotulo="Sem plano" valor={r.semPlano} />
              <Card>
                <CardHeader><CardTitle className="text-muted-foreground text-sm font-medium">Receita mensal prevista</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-3xl font-semibold" aria-label={`Receita mensal prevista: ${moeda(r.receitaMensalPrevista)}`}>
                    {moeda(r.receitaMensalPrevista)}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">das empresas ativas com plano</p>
                </CardContent>
              </Card>
            </div>

            {r.empresasEmAtraso.length > 0 && (
              <Card>
                <CardHeader><CardTitle>Pagamentos em atraso</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>Empresa</TableHead><TableHead>Venceu em</TableHead><TableHead>Atraso</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {r.empresasEmAtraso.map((e) => (
                        <TableRow key={e.empresaId}>
                          <TableCell>
                            <Link className="font-medium underline" to={`/admin/empresas/${e.empresaId}`}>{e.nomeFantasia}</Link>
                          </TableCell>
                          <TableCell>{formatarDia(e.venceEm)}</TableCell>
                          <TableCell>{e.diasEmAtraso} {e.diasEmAtraso === 1 ? 'dia' : 'dias'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader><CardTitle>Sem uso há 30 dias</CardTitle></CardHeader>
              <CardContent>
                {r.semUso.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Todas as empresas ativas tiveram movimento no período.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>Empresa</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {r.semUso.map((e) => (
                        <TableRow key={e.empresaId}>
                          <TableCell>
                            <Link className="font-medium underline" to={`/admin/empresas/${e.empresaId}`}>{e.nomeFantasia}</Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </Estado>
    </>
  )
}
