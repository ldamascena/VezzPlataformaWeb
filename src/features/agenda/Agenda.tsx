import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { agendamentos } from '@/api/endpoints'
import type { Agendamento } from '@/api/types'
import { Aviso, Estado, Selecao, Titulo } from '@/components/comum'
import { Confirmar } from '@/components/Confirmar'
import { Situacao } from '@/components/Situacao'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAcao } from '@/components/useAcao'
import { formatarDia, inicioDaSemana, noFuso, paraUtc, somarDias } from '@/lib/datas'
import { moeda } from '@/lib/formatos'
import { cn } from '@/lib/utils'
import { useFuso, useHoje, useNomesDeClientes, useProfissionais } from './dados'
import { NovoAgendamento } from './NovoAgendamento'

type Visao = 'dia' | 'semana'
type Acao = 'concluir' | 'cancelar' | 'nao-compareceu'

export function Agenda() {
  const fuso = useFuso()
  // Começa a buscar a equipe junto com a configuração, sem esperar o fuso.
  useProfissionais()
  return fuso ? <Calendario fuso={fuso} /> : <Estado carregando erro={null}>{null}</Estado>
}

function Calendario({ fuso }: { fuso: string }) {
  const hoje = useHoje(fuso)
  const [dia, setDia] = useState(hoje)
  const [visao, setVisao] = useState<Visao>('dia')
  const [profissionalId, setProfissionalId] = useState('')
  const [novo, setNovo] = useState(false)
  const profissionais = useProfissionais()

  const primeiro = visao === 'dia' ? dia : inicioDaSemana(dia)
  const dias = Array.from({ length: visao === 'dia' ? 1 : 7 }, (_, i) => somarDias(primeiro, i))
  const de = paraUtc(primeiro, '00:00', fuso).toISOString()
  const ate = paraUtc(somarDias(primeiro, dias.length), '00:00', fuso).toISOString()

  const consulta = useQuery({
    queryKey: ['agendamentos', de, ate, profissionalId],
    queryFn: () => agendamentos.periodo(de, ate, profissionalId || undefined),
    placeholderData: keepPreviousData,
  })
  const itens = consulta.data?.itens ?? []
  const nomeCliente = useNomesDeClientes(itens.map((a) => a.clienteId))
  const encerrar = useAcao(
    ({ id, acao }: { id: string; acao: Acao }) => agendamentos.encerrar(id, acao),
    { sucesso: 'Agendamento atualizado.', atualizar: [['agendamentos']] },
  )

  const passo = dias.length
  const porDia = new Map<string, Agendamento[]>()
  for (const a of itens) {
    const chave = noFuso(a.inicio, fuso).dia
    const grupo = porDia.get(chave)
    if (grupo) grupo.push(a)
    else porDia.set(chave, [a])
  }

  function cartao(a: Agendamento) {
    const marcado = a.status === 'Marcado'
    return (
      <Card key={a.agendamentoId} className={cn('py-3', a.status === 'Cancelado' && 'opacity-60')}>
        <CardContent className="space-y-1 px-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>{noFuso(a.inicio, fuso).hora} – {noFuso(a.fim, fuso).hora}</strong>
            <Situacao de="agendamento" valor={a.status} />
          </div>
          <p className="font-medium">{nomeCliente(a.clienteId)}</p>
          <p className="text-muted-foreground">{a.servicoNome} · {moeda(a.preco)}</p>
          <p className="text-muted-foreground">{profissionais.nome(a.profissionalId)}</p>
          {marcado && (
            <div className="flex flex-wrap gap-1 pt-1">
              <Confirmar
                rotulo="Concluir"
                titulo="Concluir o atendimento?"
                descricao="Essa mudança não pode ser desfeita."
                aoConfirmar={() => encerrar.mutate({ id: a.agendamentoId, acao: 'concluir' })}
              />
              <Confirmar
                rotulo="Faltou"
                titulo="Registrar que o cliente não compareceu?"
                descricao="Essa mudança não pode ser desfeita."
                aoConfirmar={() => encerrar.mutate({ id: a.agendamentoId, acao: 'nao-compareceu' })}
              />
              <Confirmar
                rotulo="Cancelar"
                variante="ghost"
                titulo="Cancelar o agendamento?"
                descricao="Para remarcar, cancele e crie um novo."
                aoConfirmar={() => encerrar.mutate({ id: a.agendamentoId, acao: 'cancelar' })}
              />
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Titulo acoes={<Button onClick={() => setNovo(true)}>Novo agendamento</Button>}>Agenda</Titulo>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" aria-label="Anterior" onClick={() => setDia(somarDias(dia, -passo))}>‹</Button>
        <Input
          type="date"
          aria-label="Data"
          className="w-40"
          value={dia}
          onChange={(e) => e.target.value && setDia(e.target.value)}
        />
        <Button variant="outline" aria-label="Próximo" onClick={() => setDia(somarDias(dia, passo))}>›</Button>
        <Button variant="outline" onClick={() => setDia(hoje)}>Hoje</Button>
        <Selecao aria-label="Visão" className="w-28" value={visao} onChange={(e) => setVisao(e.target.value as Visao)}>
          <option value="dia">Dia</option>
          <option value="semana">Semana</option>
        </Selecao>
        <Selecao
          aria-label="Profissional"
          className="w-52"
          value={profissionalId}
          onChange={(e) => setProfissionalId(e.target.value)}
        >
          <option value="">Todos os profissionais</option>
          {profissionais.lista.map((p) => (
            <option key={p.profissionalId} value={p.profissionalId}>{p.nome}</option>
          ))}
        </Selecao>
      </div>

      {consulta.data?.incompleta && <Aviso>Há mais agendamentos no período do que os exibidos.</Aviso>}

      <Estado carregando={consulta.isPending} erro={consulta.error}>
        <div className={cn('grid gap-3', visao === 'semana' && 'md:grid-cols-2 xl:grid-cols-7')}>
          {dias.map((d) => {
            const doDia = porDia.get(d) ?? []
            return (
              <section key={d} className="space-y-2">
                <h2 className="text-sm font-semibold capitalize">
                  {formatarDia(d, { weekday: 'short', day: '2-digit', month: '2-digit' })}
                </h2>
                {doDia.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Sem agendamentos.</p>
                ) : (
                  <div className={cn('grid gap-2', visao === 'dia' && 'md:grid-cols-2 xl:grid-cols-3')}>
                    {doDia.map(cartao)}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </Estado>

      {novo && <NovoAgendamento dia={dia < hoje ? hoje : dia} fuso={fuso} aoFechar={() => setNovo(false)} />}
    </>
  )
}
