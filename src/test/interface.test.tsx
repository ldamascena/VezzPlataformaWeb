import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, configure, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { criarSessao, sessaoStore } from '@/auth/session'
import { avisar } from '@/components/avisar'
import { lerMenu, menuStore } from '@/lib/menu'
import * as m from '@/lib/mascaras'
import { cnpjValido, cpfValido, limparDocumento, normalizarTelefone } from '@/lib/validacao'

vi.mock('@/components/avisar', () => ({ avisar: vi.fn() }))

configure({ asyncUtilTimeout: 10_000 })

const jwt = (role: string) => `x.${btoa(JSON.stringify({ sub: '1', role, email: 'ana@empresa.com' }))}.y`
const futuro = new Date(Date.now() + 3_600_000).toISOString()

function abrir(caminho: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      new Response(
        JSON.stringify(
          url.startsWith('/api/v1/auth/login')
            ? { token: jwt('Dono'), expiraEm: futuro }
            : { itens: [], numero: 1, tamanho: 20, total: 0 },
        ),
      ),
    ),
  )
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[caminho]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

const entrarComoDono = () => sessaoStore.entrar(criarSessao(jwt('Dono'), futuro)!)

afterEach(() => {
  cleanup()
  sessaoStore.sair()
  menuStore.alterar({ posicao: 'lateral', recolhido: false })
  localStorage.clear()
  vi.mocked(avisar).mockClear()
})

describe('máscaras', () => {
  it('formatam documentos enquanto se digita', () => {
    expect(m.cpf('529982')).toBe('529.982')
    expect(m.cpf('52998224725999')).toBe('529.982.247-25')
    expect(m.cnpj('11222333000181')).toBe('11.222.333/0001-81')
    expect(m.cnpj('12abc34501de35')).toBe('12.ABC.345/01DE-35')
    // Os dígitos verificadores do CNPJ são sempre números.
    expect(m.cnpj('12ABC34501DEXY')).toBe('12.ABC.345/01DE')
    expect(cpfValido(m.cpf('52998224725'))).toBe(true)
    expect(cnpjValido(m.cnpj('12ABC34501DE35'))).toBe(true)
    expect(limparDocumento(m.cnpj('12abc34501de35'))).toBe('12ABC34501DE35')
  })

  it('formatam telefone fixo, celular e CEP', () => {
    expect(m.telefone('1')).toBe('(1')
    expect(m.telefone('119888')).toBe('(11) 9888')
    expect(m.telefone('1133334444')).toBe('(11) 3333-4444')
    expect(m.telefone('11988887777')).toBe('(11) 98888-7777')
    expect(m.telefone('+55 11 98888-7777')).toBe('(11) 98888-7777')
    expect(normalizarTelefone(m.telefone('11988887777'))).toBe('11988887777')
    expect(m.cep('01310100')).toBe('01310-100')
    expect(m.cep('0131')).toBe('0131')
  })

  it('dinheiro se digita pelos centavos e volta a número', () => {
    expect(m.dinheiro('4')).toBe('0,04')
    expect(m.dinheiro('0,045')).toBe('0,45')
    expect(m.dinheiro('123456')).toBe('1.234,56')
    expect(m.dinheiro('0')).toBe('0,00')
    expect(m.dinheiro('0,0')).toBe('')
    expect(m.paraNumero('1.234,56')).toBe(1234.56)
    expect(m.paraNumero(m.dinheiroDe(40))).toBe(40)
    expect(m.paraNumero('')).toBeNaN()
  })
})

describe('preferência do menu', { timeout: 30_000 }, () => {
  it('começa na lateral e guarda a escolha', () => {
    expect(lerMenu()).toEqual({ posicao: 'lateral', recolhido: false })
    menuStore.alterar({ recolhido: true })
    menuStore.alterar({ posicao: 'topo' })
    expect(lerMenu()).toEqual({ posicao: 'topo', recolhido: true })
  })

  it('ignora valor salvo inválido', () => {
    localStorage.setItem('vezz.menu:v1', '{quebrado')
    expect(lerMenu()).toEqual({ posicao: 'lateral', recolhido: false })
  })

  it('recolhido, os itens continuam com nome acessível', async () => {
    entrarComoDono()
    const usuario = abrir('/agenda')
    await usuario.click(await screen.findByRole('button', { name: 'Recolher o menu' }))
    expect(screen.getByRole('button', { name: 'Expandir o menu' }).getAttribute('aria-expanded')).toBe('false')
    const menu = screen.getByRole('navigation', { name: 'Menu principal' })
    expect(within(menu).getByRole('link', { name: 'Serviços' }).getAttribute('title')).toBe('Serviços')
  })

  it('passa o menu para o topo e volta', async () => {
    entrarComoDono()
    const usuario = abrir('/agenda')
    await usuario.click(await screen.findByRole('button', { name: 'Menu no topo' }))
    expect(screen.getByRole('banner')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Recolher o menu' })).toBeNull()
    await usuario.click(screen.getByRole('button', { name: 'Menu na lateral' }))
    expect(screen.getByRole('button', { name: 'Recolher o menu' })).toBeTruthy()
  })
})

describe('páginas públicas', { timeout: 30_000 }, () => {
  it('endereço desconhecido mostra a página não encontrada', async () => {
    abrir('/nao-existe')
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ir para entrar' }).getAttribute('href')).toBe('/entrar')
  })

  it('com sessão, a página não encontrada leva ao início do perfil', async () => {
    entrarComoDono()
    abrir('/nao-existe')
    expect((await screen.findByRole('link', { name: 'Voltar ao início' })).getAttribute('href')).toBe('/agenda')
  })

  it('o login leva ao "Esqueci minha senha" e volta', async () => {
    const usuario = abrir('/entrar')
    await usuario.click(screen.getByRole('link', { name: 'Esqueci minha senha' }))
    expect(await screen.findByRole('heading', { name: 'Esqueci minha senha' })).toBeTruthy()
    await usuario.click(screen.getByRole('link', { name: 'Voltar para entrar' }))
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeTruthy()
  })
})

describe('avisos de entrada e saída', { timeout: 30_000 }, () => {
  it('avisa ao entrar e ao sair, sem avisar ao abrir com sessão guardada', async () => {
    const usuario = abrir('/entrar')
    await usuario.type(screen.getByLabelText('E-mail'), 'ana@empresa.com')
    await usuario.type(screen.getByLabelText('Senha'), 'senha-de-teste')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    await screen.findByRole('button', { name: 'Sair' })
    expect(avisar).toHaveBeenCalledWith('entrada', 'Você entrou', 'ana@empresa.com')

    await usuario.click(screen.getByRole('button', { name: 'Sair' }))
    expect(avisar).toHaveBeenLastCalledWith('saida', 'Você saiu', 'Até a próxima!')
    expect(avisar).toHaveBeenCalledTimes(2)
  })

  it('mostra o motivo quando a sessão termina sozinha', async () => {
    entrarComoDono()
    abrir('/agenda')
    await screen.findByRole('button', { name: 'Sair' })
    expect(avisar).not.toHaveBeenCalled()
    act(() => sessaoStore.sair('Sua sessão expirou. Entre novamente.'))
    expect(avisar).toHaveBeenCalledWith('alerta', 'Sessão encerrada', 'Sua sessão expirou. Entre novamente.')
  })
})
