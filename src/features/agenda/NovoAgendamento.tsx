import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { agendamentos, clientes, encaixes, servicos } from '@/api/endpoints'
import { useSessao } from '@/auth/useSessao'
import { Aviso, Campo, Estado, Selecao } from '@/components/comum'
import { Janela } from '@/components/Janela'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { noFuso, paraUtc } from '@/lib/datas'
import { moeda, soDigitos, telefone } from '@/lib/formatos'
import { useProfissionais } from './dados'

function profissionalNome(ativos: { profissionalId: string; nome: string }[], id: string) {
  return ativos.find((p) => p.profissionalId === id)?.nome ?? 'O profissional'
}

export function NovoAgendamento({ dia, fuso, aoFechar }: { dia: string; fuso: string; aoFechar: () => void }) {
  const cache = useQueryClient()
  const sessao = useSessao()
  // O profissional só agenda na própria agenda; o dono escolhe quem atende.
  const ehProfissional = sessao?.perfil === 'Profissional'
  const { ativos } = useProfissionais()
  const listaClientes = useQuery({ queryKey: ['clientes', 'todos'], queryFn: clientes.todos })
  const listaServicos = useQuery({ queryKey: ['servicos', 'todos'], queryFn: servicos.todos })

  const [busca, setBusca] = useState('')
  const [clienteId, setClienteId] = useState('')
  const [profissionalEscolhido, setProfissionalId] = useState('')
  const profissionalId = ehProfissional ? (sessao?.usuarioId ?? '') : profissionalEscolhido
  const [servicoId, setServicoId] = useState('')
  const [data, setData] = useState(dia)
  const [hora, setHora] = useState('')
  const [falha, setFalha] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  // Mesma chave para o mesmo pedido: repetir o envio não cria um segundo agendamento.
  const tentativa = useRef<{ corpo: string; chave: string } | null>(null)
  const tentativaEncaixe = useRef<{ corpo: string; chave: string } | null>(null)
  // Horário ocupado com encaixe disponível: o salão decide entre aceitar (lista de espera) e recusar.
  const [oferta, setOferta] = useState<{ inicio: string; fim: string } | null>(null)

  // A API só filtra por telefone exato; a busca por nome é feita na lista já carregada.
  const termo = busca.trim().toLocaleLowerCase('pt-BR')
  const digitos = soDigitos(termo)
  const encontrados = (listaClientes.data?.itens ?? []).filter(
    (c) => !termo || c.nome.toLocaleLowerCase('pt-BR').includes(termo) || (digitos && c.telefone.includes(digitos)),
  )

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    setFalha(null)
    if (!clienteId || !profissionalId || !servicoId || !data || !hora) return setFalha('Preencha todos os campos.')
    if (Number(hora.slice(3)) % 5 !== 0) return setFalha('Os minutos devem ser múltiplos de 5.')
    const inicio = paraUtc(data, hora, fuso)
    if (inicio.getTime() <= Date.now()) return setFalha('Escolha um horário no futuro.')

    setSalvando(true)
    try {
      const dados = { clienteId, profissionalId, servicoId, inicio: inicio.toISOString() }
      const corpo = JSON.stringify(dados)
      if (tentativa.current?.corpo !== corpo) tentativa.current = { corpo, chave: crypto.randomUUID() }
      await agendamentos.criar(dados, tentativa.current.chave)
      await cache.invalidateQueries({ queryKey: ['agendamentos'] })
      toast.success('Agendamento criado.')
      aoFechar()
    } catch (erro) {
      if (erro instanceof ApiError && erro.status === 409 && erro.extensoes.encaixeEmEspera === true) {
        setFalha('Sem horário disponível: já há agendamento e encaixe em espera para esse horário.')
      } else if (erro instanceof ApiError && erro.status === 409 && erro.extensoes.encaixeDisponivel === true) {
        setOferta({ inicio: String(erro.extensoes.ocupadoInicio), fim: String(erro.extensoes.ocupadoFim) })
      } else {
        setFalha((erro as Error).message)
      }
      setSalvando(false)
    }
  }

  async function aceitarEncaixe() {
    setFalha(null)
    setSalvando(true)
    try {
      const dados = {
        clienteId, profissionalId, servicoId, inicioDesejado: paraUtc(data, hora, fuso).toISOString(),
      }
      const corpo = JSON.stringify(dados)
      if (tentativaEncaixe.current?.corpo !== corpo) tentativaEncaixe.current = { corpo, chave: crypto.randomUUID() }
      await encaixes.criar(dados, tentativaEncaixe.current.chave)
      await cache.invalidateQueries({ queryKey: ['encaixes'] })
      toast.success('Cliente colocado na lista de espera.')
      aoFechar()
    } catch (erro) {
      // Volta ao formulário com o motivo (por exemplo, outro encaixe entrou no horário nesse meio-tempo).
      setOferta(null)
      setFalha((erro as Error).message)
      setSalvando(false)
    }
  }

  if (oferta)
    return (
      <Janela titulo="Horário ocupado" aoFechar={aoFechar}>
        <div className="space-y-4">
          <p>
            {profissionalNome(ativos, profissionalId)} já tem agendamento das {noFuso(oferta.inicio, fuso).hora} às{' '}
            {noFuso(oferta.fim, fuso).hora}. Colocar o cliente na lista de espera (encaixe) para esse horário?
          </p>
          <p className="text-muted-foreground text-sm">
            Ele só vira agendamento se o horário ficar livre e você confirmar na lista de espera.
          </p>
          <div className="flex gap-2">
            <Button onClick={aceitarEncaixe} disabled={salvando}>Aceitar encaixe</Button>
            <Button variant="outline" onClick={() => setOferta(null)} disabled={salvando}>Recusar</Button>
          </div>
        </div>
      </Janela>
    )

  return (
    <Janela titulo="Novo agendamento" aoFechar={aoFechar}>
      <Estado
        carregando={listaClientes.isPending || listaServicos.isPending}
        erro={listaClientes.error ?? listaServicos.error}
      >
        <form onSubmit={salvar} className="space-y-4" noValidate>
          <Campo
            rotulo="Procurar cliente"
            ajuda={listaClientes.data?.incompleta ? 'A busca cobre apenas os primeiros 500 clientes.' : undefined}
          >
            <Input
              value={busca}
              placeholder="Nome ou telefone"
              onChange={(e) => {
                setBusca(e.target.value)
                setClienteId('')
              }}
            />
          </Campo>
          <Campo rotulo="Cliente">
            <Selecao value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
              <option value="">{encontrados.length ? 'Escolha' : 'Nenhum cliente encontrado'}</option>
              {encontrados.map((c) => (
                <option key={c.clienteId} value={c.clienteId}>{c.nome} · {telefone(c.telefone)}</option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Serviço">
            <Selecao value={servicoId} onChange={(e) => setServicoId(e.target.value)}>
              <option value="">Escolha</option>
              {listaServicos.data?.itens.filter((s) => s.ativo).map((s) => (
                <option key={s.servicoId} value={s.servicoId}>
                  {s.nome} · {s.duracaoMinutos} min · {moeda(s.preco)}
                </option>
              ))}
            </Selecao>
          </Campo>
          {ehProfissional ? null : (
            <Campo rotulo="Profissional">
              <Selecao value={profissionalId} onChange={(e) => setProfissionalId(e.target.value)}>
                <option value="">Escolha</option>
                {ativos.map((p) => <option key={p.profissionalId} value={p.profissionalId}>{p.nome}</option>)}
              </Selecao>
            </Campo>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Data">
              <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </Campo>
            <Campo rotulo="Hora" ajuda={fuso}>
              <Input type="time" step={300} value={hora} onChange={(e) => setHora(e.target.value)} />
            </Campo>
          </div>
          <Aviso erro>{falha}</Aviso>
          <Button type="submit" disabled={salvando}>Agendar</Button>
        </form>
      </Estado>
    </Janela>
  )
}
