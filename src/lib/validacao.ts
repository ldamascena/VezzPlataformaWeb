// Mesmas regras da API (Vezz.Domain e Vezz.Api/Common/Regras.cs).
import { z } from 'zod'
import { soDigitos } from './formatos'

export const limparDocumento = (texto: string) => texto.replace(/[.\-/ ]/g, '').toUpperCase()

function digito(valor: string, quantidade: number, peso: (i: number) => number) {
  let soma = 0
  for (let i = 0; i < quantidade; i++) soma += (valor.charCodeAt(i) - 48) * peso(i)
  const resto = soma % 11
  return resto < 2 ? 0 : 11 - resto
}

export function cpfValido(texto: string) {
  const v = limparDocumento(texto)
  return (
    /^\d{11}$/.test(v) &&
    new Set(v).size > 1 &&
    digito(v, 9, (i) => 10 - i) === Number(v[9]) &&
    digito(v, 10, (i) => 11 - i) === Number(v[10])
  )
}

/** Aceita o CNPJ com letras nas 12 primeiras posições. */
export function cnpjValido(texto: string) {
  const v = limparDocumento(texto)
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  return (
    /^[0-9A-Z]{12}\d{2}$/.test(v) &&
    new Set(v).size > 1 &&
    digito(v, 12, (i) => pesos[i + 1]) === Number(v[12]) &&
    digito(v, 13, (i) => pesos[i]) === Number(v[13])
  )
}

export function normalizarTelefone(texto: string) {
  const numero = texto.replace(/[ ()\-+]/g, '')
  return (numero.length === 12 || numero.length === 13) && numero.startsWith('55') ? numero.slice(2) : numero
}

export const nome = z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(100, 'Máximo de 100 caracteres.')
export const email = z.string().trim().max(254).pipe(z.email('Informe um e-mail válido.'))
export const emailOpcional = z.union([z.literal(''), email])
export const senha = z.string().min(8, 'Mínimo de 8 caracteres.').max(100, 'Máximo de 100 caracteres.')
export const telefoneCliente = z
  .string()
  .refine((t) => /^\d{10,11}$/.test(normalizarTelefone(t)), 'Informe DDD e número.')
export const telefoneEmpresa = z
  .string()
  .refine((t) => /^\d{10,11}$/.test(soDigitos(t)), 'Informe DDD e número.')
export const obrigatorio = z.string().trim().min(1, 'Campo obrigatório.').max(100, 'Máximo de 100 caracteres.')

export const vazioParaNulo = (texto: string) => texto.trim() || null
