import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { pedidos } from '@/api/endpoints'
import type { Pedido, StatusPedido } from '@/api/types'
import { useEhDono } from '@/auth/useSessao'
import { Aviso, Campo, Estado, Paginacao, Selecao, Titulo } from '@/components/comum'
import { Janela } from '@/components/Janela'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { useFuso, useNomesDeClientes, useProfissionais } from '@/features/agenda/dados'
import { formatarDataHora, noFuso, paraUtc } from '@/lib/datas'
import { moeda, STATUS_PEDIDO } from '@/lib/formatos'

type Resposta = { pedido: Pedido; tipo: 'aceitar' | 'recusar' }

function useEnvio(aoFechar: () => void) {
  const cache = useQueryClient()
  const [falha, setFalha] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(executar: () => Promise<unknown>, sucesso: string) {
    setFalha(null)
    setEnviando(true)
    const atualizar = () =>
      Promise.all(['pedidos', 'agendamentos'].map((chave) => cache.invalidateQueries({ queryKey: [chave] })))
    try {
      await executar()
      await atualizar()
      toast.success(sucesso)
      aoFechar()
    } catch (erro) {
      setFalha((erro as Error).message)
      setEnviando(false)
      await atualizar()
    }
  }

  return { falha, setFalha, enviando, enviar }
}

function Aceitar({ pedido, fuso, aoFechar }: { pedido: Pedido; fuso: string; aoFechar: () => void }) {
  const { ativos } = useProfissionais()
  const desejado = noFuso(pedido.inicioDesejado, fuso)
  const [profissionalId, setProfissionalId] = useState(pedido.profissionalId ?? '')
  const [dia, setDia] = useState(desejado.dia)
  const [hora, setHora] = useState(desejado.hora)
  const { falha, setFalha, enviando, enviar } = useEnvio(aoFechar)

  function confirmar(evento: FormEvent) {
    evento.preventDefault()
    if (!profissionalId) return setFalha('Escolha o profissional.')
    if (!dia || !hora) return setFalha('Informe data e hora.')
    if (Number(hora.slice(3)) % 5 !== 0) return setFalha('Os minutos devem ser múltiplos de 5.')
    const inicio = paraUtc(dia, hora, fuso).toISOString()
    return enviar(() => pedidos.aceitar(pedido.pedidoId, { profissionalId, inicio }), 'Pedido aceito e agendado.')
  }

  return (
    <Janela titulo="Aceitar pedido" descricao={`${pedido.servicoNome} · ${pedido.duracaoMinutos} min`} aoFechar={aoFechar}>
      <form onSubmit={confirmar} className="space-y-4" noValidate>
        <Campo rotulo="Profissional">
          <Selecao value={profissionalId} onChange={(e) => setProfissionalId(e.target.value)}>
            <option value="">Escolha</option>
            {ativos.map((p) => <option key={p.profissionalId} value={p.profissionalId}>{p.nome}</option>)}
          </Selecao>
        </Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo rotulo="Data"><Input type="date" value={dia} onChange={(e) => setDia(e.target.value)} /></Campo>
          <Campo rotulo="Hora" ajuda={fuso}>
            <Input type="time" step={300} value={hora} onChange={(e) => setHora(e.target.value)} />
          </Campo>
        </div>
        <Aviso erro>{falha}</Aviso>
        <Button type="submit" disabled={enviando}>Aceitar</Button>
      </form>
    </Janela>
  )
}

function Recusar({ pedido, aoFechar }: { pedido: Pedido; aoFechar: () => void }) {
  const [motivo, setMotivo] = useState('')
  const { falha, enviando, enviar } = useEnvio(aoFechar)

  function confirmar(evento: FormEvent) {
    evento.preventDefault()
    return enviar(() => pedidos.recusar(pedido.pedidoId, motivo.trim() || null), 'Pedido recusado.')
  }

  return (
    <Janela titulo="Recusar pedido" descricao={pedido.servicoNome} aoFechar={aoFechar}>
      <form onSubmit={confirmar} className="space-y-4">
        <Campo rotulo="Motivo (opcional)">
          <Textarea maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </Campo>
        <Aviso erro>{falha}</Aviso>
        <Button type="submit" variant="destructive" disabled={enviando}>Recusar</Button>
      </form>
    </Janela>
  )
}

export function Pedidos() {
  const dono = useEhDono()
  const fuso = useFuso()
  const profissionais = useProfissionais()
  const [status, setStatus] = useState<StatusPedido | ''>('Pendente')
  const [pagina, setPagina] = useState(1)
  const [resposta, setResposta] = useState<Resposta | null>(null)

  const consulta = useQuery({
    queryKey: ['pedidos', status, pagina],
    queryFn: () => pedidos.listar(pagina, status || undefined),
    placeholderData: keepPreviousData,
  })
  const aviso = useQuery({
    queryKey: ['pedidos', 'aviso'],
    queryFn: pedidos.avisoPendentes,
    enabled: dono,
  })
  const dados = consulta.data
  const nomeCliente = useNomesDeClientes(dados?.itens.map((p) => p.clienteId) ?? [])
  const fechar = () => setResposta(null)

  return (
    <>
      <Titulo>Pedidos</Titulo>
      {aviso.data?.ultrapassado && (
        <Aviso erro>
          Há {aviso.data.pendentes} pedidos aguardando resposta (limite configurado: {aviso.data.limite}).
        </Aviso>
      )}
      <Selecao
        aria-label="Situação"
        className="mb-4 w-48"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value as StatusPedido | '')
          setPagina(1)
        }}
      >
        <option value="">Todas as situações</option>
        {Object.entries(STATUS_PEDIDO).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
      </Selecao>

      <Estado
        carregando={consulta.isPending || !fuso}
        erro={consulta.error}
        vazio={dados?.total === 0 && 'Nenhum pedido.'}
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
            {dados?.itens.map((p) => (
              <TableRow key={p.pedidoId}>
                <TableCell>{fuso && formatarDataHora(p.inicioDesejado, fuso)}</TableCell>
                <TableCell className="font-medium">{nomeCliente(p.clienteId)}</TableCell>
                <TableCell className="whitespace-normal">
                  {p.servicoNome} · {moeda(p.preco)}
                  {p.observacao && <p className="text-muted-foreground text-xs">{p.observacao}</p>}
                  {p.motivoRecusa && <p className="text-muted-foreground text-xs">Recusa: {p.motivoRecusa}</p>}
                </TableCell>
                <TableCell>{p.profissionalId ? profissionais.nome(p.profissionalId) : 'Sem preferência'}</TableCell>
                <TableCell><Badge variant="outline">{STATUS_PEDIDO[p.status]}</Badge></TableCell>
                <TableCell className="space-x-2 text-right">
                  {p.status === 'Pendente' && (
                    <>
                      <Button size="sm" onClick={() => setResposta({ pedido: p, tipo: 'aceitar' })}>Aceitar</Button>
                      <Button size="sm" variant="outline" onClick={() => setResposta({ pedido: p, tipo: 'recusar' })}>
                        Recusar
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {dados && <Paginacao pagina={pagina} tamanho={dados.tamanho} total={dados.total} aoMudar={setPagina} />}
      </Estado>

      {resposta?.tipo === 'aceitar' && fuso && <Aceitar pedido={resposta.pedido} fuso={fuso} aoFechar={fechar} />}
      {resposta?.tipo === 'recusar' && <Recusar pedido={resposta.pedido} aoFechar={fechar} />}
    </>
  )
}
