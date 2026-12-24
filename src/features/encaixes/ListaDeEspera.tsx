import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { encaixes } from '@/api/endpoints'
import type { StatusEncaixe } from '@/api/types'
import { Estado, Paginacao, Selecao, Titulo } from '@/components/comum'
import { Confirmar } from '@/components/Confirmar'
import { Situacao } from '@/components/Situacao'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAcao } from '@/components/useAcao'
import { useEhDono } from '@/auth/useSessao'
import { useFuso, useProfissionais } from '@/features/agenda/dados'
import { formatarDataHora } from '@/lib/datas'
import { moeda, STATUS_ENCAIXE } from '@/lib/formatos'

export function ListaDeEspera() {
  const dono = useEhDono()
  const fuso = useFuso()
  const profissionais = useProfissionais()
  const [status, setStatus] = useState<StatusEncaixe | ''>('Aguardando')
  const [profissionalId, setProfissionalId] = useState('')
  const [pagina, setPagina] = useState(1)

  const consulta = useQuery({
    queryKey: ['encaixes', status, profissionalId, pagina],
    queryFn: () => encaixes.listar(pagina, status || undefined, profissionalId || undefined),
    placeholderData: keepPreviousData,
  })
  const atualizar = [['encaixes'], ['agendamentos']]
  const promover = useAcao((encaixeId: string) => encaixes.promover(encaixeId), {
    sucesso: 'Encaixe promovido: agendamento criado.',
    atualizar,
  })
  const cancelar = useAcao((encaixeId: string) => encaixes.cancelar(encaixeId), {
    sucesso: 'Encaixe cancelado.',
    atualizar,
  })
  const dados = consulta.data

  return (
    <>
      <Titulo>Lista de espera</Titulo>
      <div className="mb-4 flex flex-wrap gap-3">
        <Selecao
          aria-label="Situação"
          className="w-48"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StatusEncaixe | '')
            setPagina(1)
          }}
        >
          <option value="">Todas as situações</option>
          {Object.entries(STATUS_ENCAIXE).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
        </Selecao>
        {dono && (
          <Selecao
            aria-label="Profissional"
            className="w-56"
            value={profissionalId}
            onChange={(e) => {
              setProfissionalId(e.target.value)
              setPagina(1)
            }}
          >
            <option value="">Todos os profissionais</option>
            {profissionais.lista.map((p) => <option key={p.profissionalId} value={p.profissionalId}>{p.nome}</option>)}
          </Selecao>
        )}
      </div>

      <Estado
        carregando={consulta.isPending || !fuso}
        erro={consulta.error}
        vazio={dados?.total === 0 && 'Ninguém na lista de espera.'}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Horário desejado</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Serviço</TableHead>
              <TableHead>Profissional</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados?.itens.map((e) => (
              <TableRow key={e.encaixeId}>
                <TableCell>{fuso && formatarDataHora(e.inicioDesejado, fuso)}</TableCell>
                <TableCell className="font-medium">{e.clienteNome ?? 'Cliente'}</TableCell>
                <TableCell className="whitespace-normal">
                  {e.servicoNome} · {moeda(e.preco)}
                  {e.observacao && <p className="text-muted-foreground text-xs">{e.observacao}</p>}
                </TableCell>
                <TableCell>{profissionais.nome(e.profissionalId)}</TableCell>
                <TableCell className="space-x-2">
                  <Situacao de="encaixe" valor={e.status} />
                  {e.status === 'Aguardando' && (
                    <Badge variant={e.cabeAgora ? 'success' : 'outline'}>
                      {e.cabeAgora ? 'Horário livre' : 'Horário ocupado'}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="space-x-2 text-right">
                  {e.status === 'Aguardando' && (
                    <>
                      <Button
                        size="sm"
                        disabled={!e.cabeAgora || promover.isPending}
                        title={e.cabeAgora ? undefined : 'O horário ainda está ocupado.'}
                        onClick={() => promover.mutate(e.encaixeId)}
                      >
                        Promover
                      </Button>
                      <Confirmar
                        rotulo="Cancelar"
                        titulo="Cancelar encaixe"
                        descricao={`Tirar ${e.clienteNome ?? 'o cliente'} da lista de espera?`}
                        desabilitado={cancelar.isPending}
                        aoConfirmar={() => cancelar.mutate(e.encaixeId)}
                      />
                    </>
                  )}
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
