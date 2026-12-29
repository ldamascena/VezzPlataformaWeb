import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { minhaEmpresa } from '@/api/endpoints'
import type { Configuracao } from '@/api/types'
import { useEhDono } from '@/auth/useSessao'
import { Aviso, Campo, Estado, InputMascarado, Marcador, Selecao, Titulo } from '@/components/comum'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useQuery } from '@tanstack/react-query'
import { minhaEmpresa as api } from '@/api/endpoints'
import { useConfiguracao } from '@/features/agenda/dados'
import { aplicarErros } from '@/lib/erros-formulario'
import { DIAS } from '@/lib/formatos'
import { dinheiro } from '@/lib/mascaras'
import { esquemaConfiguracao, paraConfiguracao, paraFormulario } from './configuracao-formulario'

// Lista fixa: montada uma vez, não a cada tecla digitada no formulário.
const listaDeFusos = (
  <datalist id="fusos">
    {Intl.supportedValuesOf('timeZone')
      .filter((f) => f.startsWith('America/'))
      .map((f) => <option key={f} value={f} />)}
  </datalist>
)

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
        {descricao && <CardDescription>{descricao}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  )
}

function Formulario({ configuracao }: { configuracao: Configuracao }) {
  const dono = useEhDono()
  const cache = useQueryClient()
  const [falha, setFalha] = useState<string | null>(null)
  const form = useForm({ resolver: zodResolver(esquemaConfiguracao), defaultValues: paraFormulario(configuracao) })
  const { errors: e, isSubmitting } = form.formState
  const [sinalAtivo, sinalTipo, horarios] = useWatch({
    control: form.control,
    name: ['sinalAtivo', 'sinalTipo', 'horarios'],
  })
  const campo = form.register
  // Recurso fora do contrato fica travado (só dá para desligar); sem resposta da API, não trava nada.
  const contrato = useQuery({ queryKey: ['recursos'], queryFn: api.recursos })
  const fora = (recurso: string) => (Array.isArray(contrato.data) && contrato.data.some((r) => r.recurso === recurso && !r.habilitado))
  const semContrato = (recurso: string, ligado: boolean) => fora(recurso) && !ligado
  const aviso = ' (fora do contrato)'
  const [aceita, emite, encaixe] = useWatch({ control: form.control, name: ['aceitaAgendamentoOnline', 'emiteNotaFiscal', 'permiteEncaixe'] })

  const salvar = form.handleSubmit(async (dados) => {
    setFalha(null)
    try {
      await minhaEmpresa.salvarConfiguracao(paraConfiguracao(dados))
      await cache.invalidateQueries({ queryKey: ['configuracao'] })
      toast.success('Configurações salvas.')
    } catch (erro) {
      setFalha(aplicarErros(erro, form) ?? 'Confira os campos destacados.')
    }
  })

  return (
    <form onSubmit={salvar} className="max-w-3xl" noValidate>
      {/* Desabilitar o grupo deixa tudo em modo de leitura para o profissional. */}
      <fieldset disabled={!dono} className="space-y-4">
        <Secao titulo="Geral">
          <Marcador
            rotulo={`Aceita agendamento online${fora('AgendamentoOnline') ? aviso : ''}`}
            disabled={semContrato('AgendamentoOnline', aceita)}
            {...campo('aceitaAgendamentoOnline')}
          />
          <Marcador
            rotulo={`Emite nota fiscal${fora('NotaFiscal') ? aviso : ''}`}
            disabled={semContrato('NotaFiscal', emite)}
            {...campo('emiteNotaFiscal')}
          />
        </Secao>

        <Secao titulo="Agendamento" descricao="Antecedência e horários valem só para pedidos feitos pelo aplicativo.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Antecedência mínima (horas)" erro={e.antecedenciaMinimaHoras?.message}>
              <Input type="number" min={0} {...campo('antecedenciaMinimaHoras')} />
            </Campo>
            <Campo rotulo="Antecedência máxima (dias)" erro={e.antecedenciaMaximaDias?.message}>
              <Input type="number" min={1} {...campo('antecedenciaMaximaDias')} />
            </Campo>
            <Campo rotulo="Avisar acima de (pedidos pendentes)" erro={e.limitePendentesAviso?.message}>
              <Input type="number" min={1} {...campo('limitePendentesAviso')} />
            </Campo>
            <Campo rotulo="Fuso horário (IANA)" erro={e.fusoHorario?.message}>
              <Input list="fusos" {...campo('fusoHorario')} />
            </Campo>
            {listaDeFusos}
          </div>
          <Marcador
            rotulo={`Permite encaixe${fora('ListaDeEspera') ? aviso : ''}`}
            disabled={semContrato('ListaDeEspera', encaixe)}
            {...campo('permiteEncaixe')}
          />
        </Secao>

        <Secao titulo="Horário de funcionamento" descricao="Sem nenhum dia marcado, não há restrição de horário.">
          {DIAS.map(([diaSemana, rotulo], i) => (
            <div key={diaSemana} className="space-y-2 border-b pb-3 last:border-0">
              <Marcador rotulo={rotulo} {...campo(`horarios.${i}.aberto`)} />
              {horarios[i].aberto && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Campo rotulo="Abre"><Input type="time" {...campo(`horarios.${i}.abre`)} /></Campo>
                  <Campo rotulo="Fecha"><Input type="time" {...campo(`horarios.${i}.fecha`)} /></Campo>
                  <Campo rotulo="Início do intervalo">
                    <Input type="time" {...campo(`horarios.${i}.intervaloInicio`)} />
                  </Campo>
                  <Campo rotulo="Fim do intervalo">
                    <Input type="time" {...campo(`horarios.${i}.intervaloFim`)} />
                  </Campo>
                </div>
              )}
              {e.horarios?.[i]?.abre && <p className="text-destructive text-xs">{e.horarios[i]?.abre?.message}</p>}
            </div>
          ))}
        </Secao>

        <Secao titulo="Sinal" descricao="A regra fica gravada, mas ainda não há cobrança.">
          <Marcador rotulo="Exigir sinal" {...campo('sinalAtivo')} />
          {sinalAtivo && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Tipo">
                <Selecao {...campo('sinalTipo')}>
                  <option value="Percentual">Percentual</option>
                  <option value="ValorFixo">Valor fixo (R$)</option>
                </Selecao>
              </Campo>
              <Campo rotulo={sinalTipo === 'Percentual' ? 'Valor (%)' : 'Valor (R$)'} erro={e.sinalValor?.message}>
                <InputMascarado inputMode="numeric" placeholder="0,00" mascara={dinheiro} {...campo('sinalValor')} />
              </Campo>
            </div>
          )}
        </Secao>

        <Secao titulo="Cancelamento" descricao="A regra fica gravada, mas ainda não tem efeito.">
          <Campo rotulo="Prazo sem penalidade (horas)" erro={e.prazoHoras?.message} className="max-w-xs">
            <Input type="number" min={0} {...campo('prazoHoras')} />
          </Campo>
          <Marcador rotulo="Reter o sinal fora do prazo ou na falta" {...campo('retemSinal')} />
        </Secao>

        <Aviso erro>{falha}</Aviso>
        {dono && <Button type="submit" disabled={isSubmitting}>Salvar configurações</Button>}
      </fieldset>
    </form>
  )
}

export function Configuracoes() {
  const dono = useEhDono()
  const consulta = useConfiguracao()
  return (
    <>
      <Titulo>Configurações</Titulo>
      {!dono && <Aviso>Somente o dono pode alterar as configurações.</Aviso>}
      <Estado carregando={consulta.isPending} erro={consulta.error}>
        {consulta.data && <Formulario configuracao={consulta.data} />}
      </Estado>
    </>
  )
}
