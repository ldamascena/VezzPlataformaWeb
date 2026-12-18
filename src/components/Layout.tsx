import { Suspense } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Logo } from '@/components/Logo'
import { LimiteDeErro } from '@/components/LimiteDeErro'
import { SeletorTema } from '@/components/SeletorTema'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { preCarregar } from '@/rotas'
import { sessaoStore } from '@/auth/session'
import { useSessao } from '@/auth/useSessao'
import { cn } from '@/lib/utils'

const MENU_ADMIN = [['/admin/empresas', 'Empresas']]

const MENU_EMPRESA = [
  ['/agenda', 'Agenda'],
  ['/pedidos', 'Pedidos'],
  ['/clientes', 'Clientes'],
  ['/servicos', 'Serviços'],
  ['/equipe', 'Equipe'],
  ['/configuracoes', 'Configurações'],
  ['/empresa', 'Minha empresa'],
]

const PERFIL = { AdminPlataforma: 'Administrador', Dono: 'Dono', Profissional: 'Profissional' }

export function Layout() {
  const sessao = useSessao()!
  const { pathname } = useLocation()
  const menu = sessao.perfil === 'AdminPlataforma' ? MENU_ADMIN : MENU_EMPRESA

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-sidebar flex flex-col gap-4 border-b p-4 md:sticky md:top-0 md:h-screen md:w-56 md:border-r md:border-b-0">
        <Logo />
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {menu.map(([para, rotulo]) => (
            <NavLink
              key={para}
              to={para}
              onMouseEnter={() => preCarregar(para)}
              onFocus={() => preCarregar(para)}
              className={({ isActive }) =>
                cn('rounded-md px-3 py-2 text-sm', isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-muted')
              }
            >
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 text-sm md:mt-auto">
          <p className="truncate" title={sessao.email}>{sessao.email}</p>
          <p className="text-muted-foreground">{PERFIL[sessao.perfil]}</p>
          <div className="flex flex-wrap gap-2">
            <SeletorTema />
            <Button variant="outline" size="sm" onClick={() => sessaoStore.sair()}>Sair</Button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        {/* A chave limpa o erro ao trocar de tela. */}
        <LimiteDeErro key={pathname}>
          <Suspense fallback={<Skeleton className="h-40 w-full" />}>
            <Outlet />
          </Suspense>
        </LimiteDeErro>
      </main>
    </div>
  )
}
