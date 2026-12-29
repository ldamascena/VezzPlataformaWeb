import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Login } from '@/auth/Login'
import { Protegida, useControleDeSessao } from '@/auth/Protegida'
import { carregarEsqueciSenha, carregarLayout, carregarNaoEncontrada, telas } from './rotas'

const Layout = lazy(() => carregarLayout().then((m) => ({ default: m.Layout })))
const EsqueciSenha = lazy(() => carregarEsqueciSenha().then((m) => ({ default: m.EsqueciSenha })))
const NaoEncontrada = lazy(() => carregarNaoEncontrada().then((m) => ({ default: m.NaoEncontrada })))

const Painel = lazy(() => telas['/admin']().then((m) => ({ default: m.Painel })))
const Eventos = lazy(() => telas['/admin/eventos']().then((m) => ({ default: m.Eventos })))
const AcessosSuporte = lazy(() => telas['/admin/suporte']().then((m) => ({ default: m.AcessosSuporte })))
const Comunicados = lazy(() => telas['/admin/comunicados']().then((m) => ({ default: m.Comunicados })))
const Planos = lazy(() => telas['/admin/planos']().then((m) => ({ default: m.Planos })))
const Empresas = lazy(() => telas['/admin/empresas']().then((m) => ({ default: m.Empresas })))
const NovaEmpresa = lazy(() => telas['/admin/empresas/nova']().then((m) => ({ default: m.NovaEmpresa })))
const EmpresaDetalhe = lazy(() => telas['/admin/empresas/:empresaId']().then((m) => ({ default: m.EmpresaDetalhe })))
const Agenda = lazy(() => telas['/agenda']().then((m) => ({ default: m.Agenda })))
const ListaDeEspera = lazy(() => telas['/encaixes']().then((m) => ({ default: m.ListaDeEspera })))
const Pedidos = lazy(() => telas['/pedidos']().then((m) => ({ default: m.Pedidos })))
const Clientes = lazy(() => telas['/clientes']().then((m) => ({ default: m.Clientes })))
const Servicos = lazy(() => telas['/servicos']().then((m) => ({ default: m.Servicos })))
const Equipe = lazy(() => telas['/equipe']().then((m) => ({ default: m.Equipe })))
const Configuracoes = lazy(() => telas['/configuracoes']().then((m) => ({ default: m.Configuracoes })))
const MinhaEmpresa = lazy(() => telas['/empresa']().then((m) => ({ default: m.MinhaEmpresa })))

export default function App() {
  useControleDeSessao()

  return (
    <Suspense>
      <Routes>
        <Route path="/entrar" element={<Login />} />
        <Route path="/esqueci-senha" element={<EsqueciSenha />} />
        <Route element={<Protegida perfis={['AdminPlataforma']} />}>
          <Route element={<Layout />}>
            <Route path="/admin" element={<Painel />} />
            <Route path="/admin/empresas" element={<Empresas />} />
            <Route path="/admin/planos" element={<Planos />} />
            <Route path="/admin/eventos" element={<Eventos />} />
            <Route path="/admin/suporte" element={<AcessosSuporte />} />
            <Route path="/admin/comunicados" element={<Comunicados />} />
            <Route path="/admin/empresas/nova" element={<NovaEmpresa />} />
            <Route path="/admin/empresas/:empresaId" element={<EmpresaDetalhe />} />
          </Route>
        </Route>
        <Route element={<Protegida perfis={['Dono', 'Profissional']} />}>
          <Route element={<Layout />}>
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/pedidos" element={<Pedidos />} />
            <Route path="/encaixes" element={<ListaDeEspera />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/servicos" element={<Servicos />} />
            <Route path="/equipe" element={<Equipe />} />
            <Route path="/configuracoes" element={<Configuracoes />} />
            <Route path="/empresa" element={<MinhaEmpresa />} />
          </Route>
        </Route>
        <Route path="/" element={<Navigate to="/entrar" replace />} />
        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
    </Suspense>
  )
}
