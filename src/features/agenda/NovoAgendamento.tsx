import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { agendamentos, clientes, servicos } from '@/api/endpoints'
import { useSessao } from '@/auth/useSessao'
import { Aviso, Campo, Estado, Selecao } from '@/components/comum'
import { Janela } from '@/components/Janela'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { paraUtc } from '@/lib/datas'
import { moeda, soDigitos, telefone } from '@/lib/formatos'
import { useProfissionais } from './dados'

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
      setFalha((erro as Error).message)
      setSalvando(false)
    }
  }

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
