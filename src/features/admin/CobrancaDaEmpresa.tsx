import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { empresas, planos } from '@/api/endpoints'
import { Aviso, Campo, Paginacao, Selecao } from '@/components/comum'
import { Confirmar } from '@/components/Confirmar'
import { Situacao } from '@/components/Situacao'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAcao } from '@/components/useAcao'
import { formatarDataHora, formatarDia } from '@/lib/datas'
import { moeda } from '@/lib/formatos'

function textoDoPrazo(dias: number | null | undefined) {
  if (dias == null) return ''
  if (dias < 0) return `${-dias} ${-dias === 1 ? 'dia' : 'dias'} em atraso`
  if (dias === 0) return 'vence hoje'
  return `em ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}

function Escolha({ empresaId, planoAtual, venceAtual }: { empresaId: string; planoAtual?: string | null; venceAtual?: string | null }) {
  const lista = useQuery({ queryKey: ['planos', 'ativos'], queryFn: planos.ativos })
  const [plano, setPlano] = useState(planoAtual ?? '')
  const [vence, setVence] = useState(venceAtual ?? '')
  const salvar = useAcao(
    () => empresas.definirAssinatura(empresaId, { planoId: plano, venceEm: vence }),
    { sucesso: 'Plano atualizado.', atualizar: [['empresas', 'assinatura', empresaId], ['empresas', 'onboarding', empresaId], ['empresas', 'resumo']] },
  )
  // Se o plano atual foi desativado, ele continua na lista para não sumir da tela.
  const opcoes = lista.data?.itens ?? []

  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end"
      onSubmit={(ev) => {
        ev.preventDefault()
        salvar.mutate()
      }}
    >
      <Campo rotulo="Plano">
        <Selecao value={plano} onChange={(ev) => setPlano(ev.target.value)}>
          <option value="" disabled>Escolha um plano</option>
          {opcoes.map((p) => <option key={p.planoId} value={p.planoId}>{p.nome} — {moeda(p.valorMensal)}</option>)}
          {planoAtual && !opcoes.some((p) => p.planoId === planoAtual) && <option value={planoAtual}>Plano atual (desativado)</option>}
        </Selecao>
      </Campo>
      <Campo rotulo="Próximo vencimento">
        <Input type="date" value={vence} onChange={(ev) => setVence(ev.target.value)} />
      </Campo>
      <Button type="submit" disabled={!plano || !vence || salvar.isPending}>Salvar</Button>
    </form>
  )
}

export function CobrancaDaEmpresa({ empresaId }: { empresaId: string }) {
  const [pagina, setPagina] = useState(1)
  const assinatura = useQuery({ queryKey: ['empresas', 'assinatura', empresaId], queryFn: () => empresas.assinatura(empresaId) })
  const pagamentos = useQuery({
    queryKey: ['empresas', 'pagamentos', empresaId, pagina],
    queryFn: () => empresas.pagamentos(empresaId, pagina),
    placeholderData: keepPreviousData,
  })
  const pagar = useAcao(() => empresas.registrarPagamento(empresaId), {
    sucesso: 'Pagamento registrado.',
    atualizar: [['empresas', 'assinatura', empresaId], ['empresas', 'pagamentos', empresaId], ['empresas', 'resumo']],
  })
  const a = assinatura.data
  const historico = pagamentos.data

  return (
    <Card>
      <CardHeader><CardTitle>Plano e cobrança</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {assinatura.isPending && <Skeleton className="h-24 w-full" aria-label="Carregando" />}
        {assinatura.error && <Aviso erro>{assinatura.error.message}</Aviso>}
        {a && (
          <>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Situacao de="cobranca" valor={a.situacao} />
              {a.planoNome ? (
                <span>
                  {a.planoNome} · {moeda(a.valorMensal ?? 0)} por mês · vence em {formatarDia(a.venceEm!)} ({textoDoPrazo(a.diasParaVencer)})
                </span>
              ) : (
                <span className="text-muted-foreground">Escolha um plano e o primeiro vencimento.</span>
              )}
              {a.planoNome && (
                <Confirmar
                  rotulo="Registrar pagamento"
                  titulo="Registrar o pagamento?"
                  descricao={`Quita o vencimento de ${formatarDia(a.venceEm!)} (${moeda(a.valorMensal ?? 0)}) e passa o próximo para um mês depois.`}
                  desabilitado={pagar.isPending}
                  aoConfirmar={() => pagar.mutate()}
                />
              )}
            </div>
            <Escolha key={`${a.planoId}|${a.venceEm}`} empresaId={empresaId} planoAtual={a.planoId} venceAtual={a.venceEm} />
            {historico && historico.total > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-medium">Pagamentos</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Referente a</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Registrado em</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historico.itens.map((p) => (
                      <TableRow key={p.pagamentoId}>
                        <TableCell>{formatarDia(p.referenteA)}</TableCell>
                        <TableCell>{moeda(p.valor)}</TableCell>
                        <TableCell>{formatarDataHora(p.pagoEm, 'America/Sao_Paulo')}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Paginacao pagina={pagina} tamanho={historico.tamanho} total={historico.total} aoMudar={setPagina} />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

