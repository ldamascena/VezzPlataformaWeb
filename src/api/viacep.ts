// Serviço público de CEP (https://viacep.com.br). Não usa o cliente da API do Vezz:
// o token da sessão nunca pode ir para um serviço de fora.

export interface EnderecoDoCep {
  logradouro: string
  bairro: string
  cidade: string
  uf: string
}

/** Recebe os 8 dígitos. Devolve null se o CEP não existe; lança erro se o serviço falhar. */
export async function buscarCep(cep: string): Promise<EnderecoDoCep | null> {
  const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(8000) })
  if (!resposta.ok) throw new Error(`ViaCEP respondeu ${resposta.status}`)
  const dados = await resposta.json()
  if (dados.erro) return null
  return { logradouro: dados.logradouro, bairro: dados.bairro, cidade: dados.localidade, uf: dados.uf }
}
