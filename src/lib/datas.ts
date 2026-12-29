// A API trabalha em UTC; a tela mostra no fuso configurado pela empresa.
export const FUSO_PADRAO = 'America/Sao_Paulo'

/** A API envia UTC; garante o "Z" caso venha sem fuso. */
export const lerData = (iso: string) => new Date(/(Z|[+-]\d{2}:\d{2})$/.test(iso) ? iso : `${iso}Z`)

// Criar um formatador é caro: cada combinação é criada uma vez só.
const formatadores = new Map<string, Intl.DateTimeFormat>()

function formatador(idioma: string, opcoes: Intl.DateTimeFormatOptions) {
  const chave = idioma + JSON.stringify(opcoes)
  let existente = formatadores.get(chave)
  if (!existente) formatadores.set(chave, (existente = new Intl.DateTimeFormat(idioma, opcoes)))
  return existente
}

function partes(data: Date, fuso: string) {
  const formato = formatador('en-CA', {
    timeZone: fuso,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23',
  })
  return Object.fromEntries(formato.formatToParts(data).map((p) => [p.type, p.value]))
}

/** Dia (yyyy-MM-dd) e hora (HH:mm) de um instante no fuso informado. */
export function noFuso(instante: Date | string, fuso: string) {
  const p = partes(typeof instante === 'string' ? lerData(instante) : instante, fuso)
  return { dia: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` }
}

function deslocamento(instante: number, fuso: string) {
  const p = partes(new Date(instante), fuso)
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - instante
}

/** Converte dia e hora do estabelecimento para o instante em UTC. */
export function paraUtc(dia: string, hora: string, fuso: string): Date {
  const local = Date.parse(`${dia}T${hora}:00Z`)
  const estimativa = local - deslocamento(local, fuso)
  // Segunda passada: corrige datas próximas da mudança de horário de verão.
  return new Date(local - deslocamento(estimativa, fuso))
}

export function somarDias(dia: string, quantidade: number) {
  const data = new Date(`${dia}T12:00:00Z`)
  data.setUTCDate(data.getUTCDate() + quantidade)
  return data.toISOString().slice(0, 10)
}

/** Segunda-feira da semana do dia informado. */
export function inicioDaSemana(dia: string) {
  const semana = new Date(`${dia}T12:00:00Z`).getUTCDay()
  return somarDias(dia, -((semana + 6) % 7))
}

export const formatarDia = (dia: string, opcoes: Intl.DateTimeFormatOptions = {}) =>
  formatador('pt-BR', { timeZone: 'UTC', ...opcoes }).format(new Date(`${dia}T12:00:00Z`))

export const formatarDataHora = (iso: string, fuso: string) =>
  formatador('pt-BR', { timeZone: fuso, dateStyle: 'short', timeStyle: 'short' }).format(lerData(iso))

const relativo = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

/** "há 5 minutos", "ontem", "há 3 dias"... Sem acesso registrado, o dono ainda não entrou. */
export function tempoRelativo(iso: string | null | undefined, agora = Date.now()) {
  if (!iso) return 'Ainda não entrou'
  const minutos = Math.round((lerData(iso).getTime() - agora) / 60_000)
  if (Math.abs(minutos) < 1) return 'agora mesmo'
  if (Math.abs(minutos) < 60) return relativo.format(minutos, 'minute')
  const horas = Math.round(minutos / 60)
  if (Math.abs(horas) < 24) return relativo.format(horas, 'hour')
  return relativo.format(Math.round(horas / 24), 'day')
}
