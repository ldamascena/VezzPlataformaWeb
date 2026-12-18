import { z } from 'zod'
import type { Configuracao, TipoSinal } from '@/api/types'
import { FUSO_PADRAO } from '@/lib/datas'
import { DIAS } from '@/lib/formatos'

const inteiroOpcional = (minimo: number, maximo: number) =>
  z.string().refine(
    (t) => t === '' || (/^\d+$/.test(t) && Number(t) >= minimo && Number(t) <= maximo),
    `De ${minimo} a ${maximo}.`,
  )

const dia = z.object({
  aberto: z.boolean(),
  abre: z.string(),
  fecha: z.string(),
  intervaloInicio: z.string(),
  intervaloFim: z.string(),
})

export const esquemaConfiguracao = z
  .object({
    emiteNotaFiscal: z.boolean(),
    aceitaAgendamentoOnline: z.boolean(),
    sinalAtivo: z.boolean(),
    sinalTipo: z.enum(['Percentual', 'ValorFixo']),
    sinalValor: z.string(),
    antecedenciaMinimaHoras: inteiroOpcional(0, 720),
    antecedenciaMaximaDias: inteiroOpcional(1, 365),
    permiteEncaixe: z.boolean(),
    limitePendentesAviso: inteiroOpcional(1, 1000),
    fusoHorario: z.string().trim().min(1, 'Informe o fuso.'),
    prazoHoras: inteiroOpcional(0, 720),
    retemSinal: z.boolean(),
    // Mesma ordem de DIAS.
    horarios: z.array(dia),
  })
  .superRefine((d, ctx) => {
    const erro = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })

    if (d.sinalAtivo) {
      const valor = Number(d.sinalValor.replace(',', '.'))
      if (!/^\d+([.,]\d{1,2})?$/.test(d.sinalValor.trim()) || valor <= 0 || valor > 100_000)
        erro(['sinalValor'], 'Informe um valor maior que zero, com até 2 casas.')
      else if (d.sinalTipo === 'Percentual' && (valor < 1 || valor > 100))
        erro(['sinalValor'], 'Percentual de 1 a 100.')
    }

    const minima = d.antecedenciaMinimaHoras
    const maxima = d.antecedenciaMaximaDias
    if (minima && maxima && Number(minima) > Number(maxima) * 24)
      erro(['antecedenciaMinimaHoras'], 'A mínima não pode passar da máxima.')

    d.horarios.forEach((h, i) => {
      if (!h.aberto) return
      if (!h.abre || !h.fecha || h.abre >= h.fecha)
        return erro(['horarios', i, 'abre'], 'A abertura deve ser antes do fechamento.')
      const temIntervalo = h.intervaloInicio || h.intervaloFim
      const valido = h.abre < h.intervaloInicio && h.intervaloInicio < h.intervaloFim && h.intervaloFim < h.fecha
      if (temIntervalo && !valido) erro(['horarios', i, 'abre'], 'O intervalo deve ficar dentro do expediente.')
    })
  })

export type FormularioConfiguracao = z.infer<typeof esquemaConfiguracao>

const texto = (n?: number | null) => (n == null ? '' : String(n))
const hora = (t?: string | null) => t?.slice(0, 5) ?? ''
const numero = (t: string) => (t === '' ? null : Number(t))

export function paraFormulario(c: Configuracao): FormularioConfiguracao {
  return {
    emiteNotaFiscal: c.emiteNotaFiscal,
    aceitaAgendamentoOnline: c.aceitaAgendamentoOnline,
    sinalAtivo: c.sinal.ativo,
    sinalTipo: (c.sinal.tipo ?? 'Percentual') as TipoSinal,
    sinalValor: texto(c.sinal.valor).replace('.', ','),
    antecedenciaMinimaHoras: texto(c.agendamento.antecedenciaMinimaHoras),
    antecedenciaMaximaDias: texto(c.agendamento.antecedenciaMaximaDias),
    permiteEncaixe: c.agendamento.permiteEncaixe,
    limitePendentesAviso: texto(c.agendamento.limitePendentesAviso),
    fusoHorario: c.agendamento.fusoHorario ?? FUSO_PADRAO,
    prazoHoras: texto(c.cancelamento.prazoHoras),
    retemSinal: c.cancelamento.retemSinal,
    horarios: DIAS.map(([diaSemana]) => {
      const h = c.horarios.find((x) => x.diaSemana === diaSemana)
      return {
        aberto: !!h,
        abre: hora(h?.abre) || '09:00',
        fecha: hora(h?.fecha) || '18:00',
        intervaloInicio: hora(h?.intervaloInicio),
        intervaloFim: hora(h?.intervaloFim),
      }
    }),
  }
}

/** Envia todos os grupos: grupo informado substitui o gravado por inteiro. */
export function paraConfiguracao(d: FormularioConfiguracao): Configuracao {
  return {
    emiteNotaFiscal: d.emiteNotaFiscal,
    aceitaAgendamentoOnline: d.aceitaAgendamentoOnline,
    sinal: d.sinalAtivo
      ? { ativo: true, tipo: d.sinalTipo, valor: Number(d.sinalValor.replace(',', '.')) }
      : { ativo: false },
    agendamento: {
      antecedenciaMinimaHoras: numero(d.antecedenciaMinimaHoras),
      antecedenciaMaximaDias: numero(d.antecedenciaMaximaDias),
      permiteEncaixe: d.permiteEncaixe,
      limitePendentesAviso: numero(d.limitePendentesAviso),
      fusoHorario: d.fusoHorario,
    },
    cancelamento: { prazoHoras: numero(d.prazoHoras), retemSinal: d.retemSinal },
    horarios: d.horarios.flatMap((h, i) =>
      h.aberto
        ? [{
            diaSemana: DIAS[i][0],
            abre: h.abre,
            fecha: h.fecha,
            intervaloInicio: h.intervaloInicio || null,
            intervaloFim: h.intervaloFim || null,
          }]
        : [],
    ),
  }
}
