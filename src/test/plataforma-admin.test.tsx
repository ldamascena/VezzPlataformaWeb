import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { empresas, minhaEmpresa, plataforma } from '@/api/endpoints'
import { sessaoStore, type Sessao } from '@/auth/session'
import { AvisosDaPlataforma, FaixaDeSuporte } from '@/components/AvisosDaPlataforma'
import { EntrarComoSuporte } from '@/features/admin/EntrarComoSuporte'
import { Eventos } from '@/features/admin/Eventos'
import { RecursosDaEmpresa } from '@/features/admin/RecursosDaEmpresa'

afterEach(() => {
  cleanup()
  sessaoStore.sair()
  vi.restoreAllMocks()
})

const futuro = new Date(Date.now() + 3_600_000).toISOString()
const admin: Sessao = { token: 'a', expiraEm: futuro, usuarioId: 'u1', email: 'admin@vezz.local', perfil: 'AdminPlataforma' }
const doSuporte: Sessao = { token: 's', expiraEm: futuro, usuarioId: 'u2', email: 'dono@x.com', perfil: 'Dono' }

function tela(ui: React.ReactNode, rota = '/') {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[rota]}>
        <Routes>
          <Route path="/" element={ui} />
          <Route path="/agenda" element={<p>Agenda da empresa</p>} />
          <Route path="/admin/empresas/:id" element={<p>Detalhe da empresa</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('sessão de suporte', () => {
  it('entra como suporte guardando o admin e volta para ele', () => {
    sessaoStore.entrar(admin)
    sessaoStore.entrarComoSuporte(doSuporte, 'e1', 'Barbearia Teste')

    expect(sessaoStore.obter()?.perfil).toBe('Dono')
    expect(sessaoStore.obter()?.suporte?.empresaNome).toBe('Barbearia Teste')

    sessaoStore.sairDoSuporte()
    expect(sessaoStore.obter()?.perfil).toBe('AdminPlataforma')
    expect(sessaoStore.obter()?.suporte).toBeUndefined()
  })

  it('não aninha suporte dentro de suporte', () => {
    sessaoStore.entrar(admin)
    sessaoStore.entrarComoSuporte(doSuporte, 'e1', 'A')
    sessaoStore.entrarComoSuporte({ ...doSuporte, token: 'outro' }, 'e2', 'B')
    expect(sessaoStore.obter()?.suporte?.empresaNome).toBe('A')
  })

  it('a faixa aparece só no suporte e permite sair', async () => {
    sessaoStore.entrar(admin)
    sessaoStore.entrarComoSuporte(doSuporte, 'e1', 'Barbearia Teste')
    const usuario = userEvent.setup()
    tela(<FaixaDeSuporte />)

    expect(screen.getByText(/Modo suporte em/)).toBeTruthy()
    await usuario.click(screen.getByRole('button', { name: 'Sair do suporte' }))

    expect(await screen.findByText('Detalhe da empresa')).toBeTruthy()
    expect(sessaoStore.obter()?.perfil).toBe('AdminPlataforma')
  })

  it('sem suporte a faixa não aparece', () => {
    sessaoStore.entrar(admin)
    tela(<FaixaDeSuporte />)
    expect(screen.queryByText(/Modo suporte/)).toBeNull()
  })

  it('exige motivo e abre o painel da empresa', async () => {
    sessaoStore.entrar(admin)
    const token = `x.${btoa(JSON.stringify({ sub: 'd1', role: 'Dono', email: 'dono@x.com', suporte: 'a1' }))}.y`
    const iniciar = vi.spyOn(empresas, 'iniciarSuporte').mockResolvedValue({
      token, expiraEm: futuro, empresaId: 'e1', empresaNome: 'Barbearia Teste', acessoSuporteId: 'a1',
    })
    const usuario = userEvent.setup()
    tela(<EntrarComoSuporte empresaId="e1" empresaNome="Barbearia Teste" />)

    await usuario.click(screen.getByRole('button', { name: 'Entrar como suporte' }))
    const enviar = screen.getAllByRole('button', { name: 'Entrar como suporte' }).at(-1)!
    expect((enviar as HTMLButtonElement).disabled).toBe(true)

    await usuario.type(screen.getByLabelText(/Motivo/), 'Ajudar a configurar o horário')
    await usuario.click(enviar)

    await waitFor(() => expect(iniciar).toHaveBeenCalledWith('e1', 'Ajudar a configurar o horário'))
    expect(await screen.findByText('Agenda da empresa')).toBeTruthy()
    expect(sessaoStore.obter()?.suporte?.empresaId).toBe('e1')
  })
})

describe('comunicados no painel da empresa', () => {
  it('mostra os avisos e permite dispensar', async () => {
    vi.spyOn(minhaEmpresa, 'comunicados').mockResolvedValue([
      { comunicadoId: 'c1', titulo: 'Manutenção hoje', mensagem: 'Das 22h às 23h.', inicioEm: futuro, fimEm: futuro, ativo: true },
    ])
    const usuario = userEvent.setup()
    tela(<AvisosDaPlataforma />)

    expect(await screen.findByText('Manutenção hoje')).toBeTruthy()
    await usuario.click(screen.getByRole('button', { name: 'Dispensar aviso' }))
    expect(screen.queryByText('Manutenção hoje')).toBeNull()
  })
})

describe('eventos', () => {
  const pagina = {
    itens: [
      { eventoId: 'v1', tipo: 'LoginRecusado' as const, empresaId: 'e1', empresaNome: 'Studio A', descricao: 'Senha incorreta', em: '2026-12-24T12:00:00Z' },
      { eventoId: 'v2', tipo: 'ErroServidor' as const, empresaId: null, descricao: 'Erro não tratado: InvalidOperationException', caminho: '/api/v1/x', em: '2026-12-24T12:05:00Z' },
    ],
    numero: 1, tamanho: 20, total: 2,
  }

  it('lista os eventos com tipo e empresa e filtra pela URL', async () => {
    const eventos = vi.spyOn(plataforma, 'eventos').mockResolvedValue(pagina)
    tela(<Eventos />, '/?empresaId=e1&tipo=LoginRecusado')

    expect(await screen.findByText('Senha incorreta')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Studio A' }).getAttribute('href')).toBe('/admin/empresas/e1')
    expect(screen.getByText(/Erro não tratado/)).toBeTruthy()
    expect(eventos).toHaveBeenCalledWith({ empresaId: 'e1', tipo: 'LoginRecusado', pagina: 1 })
  })

  it('mostra mensagem quando não há eventos', async () => {
    vi.spyOn(plataforma, 'eventos').mockResolvedValue({ itens: [], numero: 1, tamanho: 20, total: 0 })
    tela(<Eventos />)
    expect(await screen.findByText('Nenhum evento no período.')).toBeTruthy()
  })
})

describe('recursos do contrato', () => {
  it('desliga um recurso e envia só esse item', async () => {
    vi.spyOn(empresas, 'recursos').mockResolvedValue([
      { recurso: 'NotaFiscal', habilitado: true },
      { recurso: 'ListaDeEspera', habilitado: true },
    ])
    const definir = vi.spyOn(empresas, 'definirRecursos').mockResolvedValue([])
    const usuario = userEvent.setup()
    tela(<RecursosDaEmpresa empresaId="e1" />)

    await usuario.click(await screen.findByLabelText('Nota fiscal'))
    await waitFor(() => expect(definir).toHaveBeenCalledWith('e1', [{ recurso: 'NotaFiscal', habilitado: false }]))
  })
})
