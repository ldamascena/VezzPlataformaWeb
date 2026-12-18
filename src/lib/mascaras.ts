// Máscaras aplicadas enquanto se digita. Quem envia para a API remove a pontuação
// (limparDocumento, normalizarTelefone, soDigitos e paraNumero).
import { soDigitos } from './formatos'

/** Encaixa os caracteres nos grupos, pondo cada separador só quando o grupo seguinte começa. */
function agrupar(valor: string, grupos: number[], separadores: string[]) {
  let resultado = ''
  let inicio = 0
  grupos.forEach((tamanho, i) => {
    const parte = valor.slice(inicio, inicio + tamanho)
    if (!parte) return
    resultado += (i > 0 ? separadores[i - 1] : '') + parte
    inicio += tamanho
  })
  return resultado
}

export const cpf = (texto: string) => agrupar(soDigitos(texto).slice(0, 11), [3, 3, 3, 2], ['.', '.', '-'])

/** CNPJ alfanumérico: letras e números nas 12 primeiras posições, dígitos verificadores numéricos. */
export function cnpj(texto: string) {
  const limpo = texto.toUpperCase().replace(/[^0-9A-Z]/g, '')
  const base = limpo.slice(0, 12)
  const verificadores = soDigitos(limpo.slice(12)).slice(0, 2)
  return agrupar(base + verificadores, [2, 3, 3, 4, 2], ['.', '.', '/', '-'])
}

export function telefone(texto: string) {
  let d = soDigitos(texto)
  // Quem cola "+55 11 ..." não perde o número.
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
  d = d.slice(0, 11)
  if (!d) return ''
  if (d.length <= 2) return `(${d}`
  const meio = d.length === 11 ? 5 : 4
  return '(' + agrupar(d, [2, meio, 4], [') ', '-'])
}

export const cep = (texto: string) => agrupar(soDigitos(texto).slice(0, 8), [5, 3], ['-'])

const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Digita-se da direita para a esquerda, como em caixa eletrônico: 1234 → 12,34. */
export function dinheiro(texto: string) {
  const digitos = soDigitos(texto)
  // Um "0" digitado no campo vazio vira zero; apagar até sobrarem só zeros limpa o campo.
  if (digitos === '0') return decimal.format(0)
  const d = digitos.replace(/^0+/, '').slice(0, 9)
  return d ? decimal.format(Number(d) / 100) : ''
}

/** Valor vindo da API para o campo com máscara. */
export const dinheiroDe = (valor: number | null | undefined) => (valor == null ? '' : decimal.format(valor))

/** "1.234,56" → 1234.56; vazio → NaN. */
export const paraNumero = (texto: string) =>
  texto.trim() ? Number(texto.replace(/\./g, '').replace(',', '.')) : Number.NaN
