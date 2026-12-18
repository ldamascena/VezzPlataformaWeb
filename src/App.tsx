import { Navigate, Route, Routes } from 'react-router'
import { Login } from '@/auth/Login'
import { Protegida, useControleDeSessao } from '@/auth/Protegida'
import { Layout } from '@/components/Layout'
import { EmpresaDetalhe } from '@/features/admin/EmpresaDetalhe'
import { Empresas } from '@/features/admin/Empresas'
import { NovaEmpresa } from '@/features/admin/NovaEmpresa'
import { Agenda } from '@/features/agenda/Agenda'
import { Clientes } from '@/features/clientes/Clientes'
import { Configuracoes } from '@/features/configuracoes/Configuracoes'
import { MinhaEmpresa } from '@/features/empresa/MinhaEmpresa'
import { Equipe } from '@/features/equipe/Equipe'
import { Pedidos } from '@/features/pedidos/Pedidos'
import { Servicos } from '@/features/servicos/Servicos'

export default function App() {
  useControleDeSessao()

  return (
    <Routes>
      <Route path="/entrar" element={<Login />} />
      <Route element={<Protegida perfis={['AdminPlataforma']} />}>
        <Route element={<Layout />}>
          <Route path="/admin/empresas" element={<Empresas />} />
          <Route path="/admin/empresas/nova" element={<NovaEmpresa />} />
          <Route path="/admin/empresas/:empresaId" element={<EmpresaDetalhe />} />
        </Route>
      </Route>
      <Route element={<Protegida perfis={['Dono', 'Profissional']} />}>
        <Route element={<Layout />}>
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/pedidos" element={<Pedidos />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/servicos" element={<Servicos />} />
          <Route path="/equipe" element={<Equipe />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="/empresa" element={<MinhaEmpresa />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/entrar" replace />} />
    </Routes>
  )
}
