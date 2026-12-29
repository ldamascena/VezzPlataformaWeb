import {
  ActivityIcon, MegaphoneIcon, ShieldCheckIcon, Building2Icon, BuildingIcon, CalendarDaysIcon, CreditCardIcon, InboxIcon, LogOutIcon, PanelLeftCloseIcon, PanelLeftIcon,
  HourglassIcon, LayoutDashboardIcon, PanelLeftOpenIcon, PanelTopIcon, SettingsIcon, TagIcon, UserCogIcon, UsersIcon, type LucideIcon,
} from 'lucide-react'
import { Suspense } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { AvisosDaPlataforma, FaixaDeSuporte } from '@/components/AvisosDaPlataforma'
import { Logo } from '@/components/Logo'
import { LimiteDeErro } from '@/components/LimiteDeErro'
import { SeletorTema } from '@/components/SeletorTema'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { preCarregar } from '@/rotas'
import { sessaoStore } from '@/auth/session'
import { useSessao } from '@/auth/useSessao'
import { menuStore } from '@/lib/menu'
import { useMenu } from '@/lib/useMenu'
import { cn } from '@/lib/utils'

type Item = [para: string, rotulo: string, Icone: LucideIcon]

const MENU_ADMIN: Item[] = [
  ['/admin', 'Painel', LayoutDashboardIcon],
  ['/admin/empresas', 'Empresas', BuildingIcon],
  ['/admin/planos', 'Planos', CreditCardIcon],
  ['/admin/eventos', 'Eventos', ActivityIcon],
  ['/admin/suporte', 'Acessos de suporte', ShieldCheckIcon],
  ['/admin/comunicados', 'Comunicados', MegaphoneIcon],
]

const MENU_EMPRESA: Item[] = [
  ['/agenda', 'Agenda', CalendarDaysIcon],
  ['/pedidos', 'Pedidos', InboxIcon],
  ['/encaixes', 'Lista de espera', HourglassIcon],
  ['/clientes', 'Clientes', UsersIcon],
  ['/servicos', 'Serviços', TagIcon],
  ['/equipe', 'Equipe', UserCogIcon],
  ['/configuracoes', 'Configurações', SettingsIcon],
  ['/empresa', 'Minha empresa', Building2Icon],
]

const PERFIL = { AdminPlataforma: 'Administrador', Dono: 'Dono', Profissional: 'Profissional' }

/** Itens do menu. Recolhido, o nome sai da tela mas continua para leitores de tela e na dica. */
function Itens({ itens, recolhido, horizontal }: { itens: Item[]; recolhido: boolean; horizontal: boolean }) {
  return (
    <nav
      aria-label="Menu principal"
      className={cn('flex gap-1', horizontal ? 'min-w-0 overflow-x-auto [scrollbar-width:thin]' : 'flex-wrap md:flex-col')}
    >
      {itens.map(([para, rotulo, Icone]) => (
        <NavLink
          key={para}
          to={para}
          end={para === '/admin'}
          title={recolhido ? rotulo : undefined}
          onMouseEnter={() => preCarregar(para)}
          onFocus={() => preCarregar(para)}
          className={({ isActive }) =>
            cn(
              'flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm whitespace-nowrap',
              recolhido && 'md:justify-center md:px-0',
              isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
            )
          }
        >
          <Icone className="size-4 shrink-0" aria-hidden />
          <span className={cn(recolhido && 'md:sr-only')}>{rotulo}</span>
        </NavLink>
      ))}
    </nav>
  )
}

function BotaoPosicao({ topo }: { topo: boolean }) {
  const rotulo = topo ? 'Menu na lateral' : 'Menu no topo'
  return (
    <Button
      variant="outline"
      size="icon-sm"
      title={rotulo}
      onClick={() => menuStore.alterar({ posicao: topo ? 'lateral' : 'topo' })}
    >
      {topo ? <PanelLeftIcon aria-hidden /> : <PanelTopIcon aria-hidden />}
      <span className="sr-only">{rotulo}</span>
    </Button>
  )
}

function BotaoSair({ compacto }: { compacto: boolean }) {
  return (
    <Button
      variant="outline"
      size={compacto ? 'icon-sm' : 'sm'}
      title={compacto ? 'Sair' : undefined}
      onClick={() => sessaoStore.sair()}
    >
      <LogOutIcon aria-hidden />
      <span className={cn(compacto && 'sr-only')}>Sair</span>
    </Button>
  )
}

export function Layout() {
  const sessao = useSessao()!
  const { pathname } = useLocation()
  const { posicao, recolhido: recolhidoSalvo } = useMenu()
  const itens = sessao.perfil === 'AdminPlataforma' ? MENU_ADMIN : MENU_EMPRESA
  const topo = posicao === 'topo'
  // Recolher só vale para o menu lateral; no celular o menu fica sempre em cima.
  const recolhido = !topo && recolhidoSalvo
  const usuario = (
    <>
      <p className="truncate" title={sessao.email}>{sessao.email}</p>
      <p className="text-muted-foreground">{PERFIL[sessao.perfil]}</p>
    </>
  )

  const conteudo = (
    <main className="min-w-0 flex-1 p-4 md:p-8">
      <FaixaDeSuporte />
      {sessao.perfil !== 'AdminPlataforma' && <AvisosDaPlataforma />}
      {/* A chave limpa o erro ao trocar de tela. */}
      <LimiteDeErro key={pathname}>
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <Outlet />
        </Suspense>
      </LimiteDeErro>
    </main>
  )

  if (topo)
    return (
      <div className="min-h-screen">
        <header className="bg-sidebar sticky top-0 z-30 flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2">
          <Logo />
          <div className="order-last w-full md:order-none md:w-auto md:min-w-0 md:flex-1">
            <Itens itens={itens} recolhido={false} horizontal />
          </div>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <div className="hidden max-w-48 text-right leading-tight lg:block">{usuario}</div>
            <SeletorTema compacto />
            <BotaoPosicao topo />
            <BotaoSair compacto />
          </div>
        </header>
        {conteudo}
      </div>
    )

  return (
    <div className="min-h-screen md:flex">
      <aside
        className={cn(
          'bg-sidebar flex flex-col gap-4 border-b p-4 md:sticky md:top-0 md:h-screen md:border-r md:border-b-0',
          'transition-[width] duration-200 motion-reduce:transition-none',
          recolhido ? 'md:w-16 md:px-2' : 'md:w-56',
        )}
      >
        <div className={cn('flex items-center justify-between gap-2', recolhido && 'md:flex-col')}>
          <Logo soSimbolo={recolhido} className={cn(recolhido && 'md:justify-center')} />
          <Button
            variant="ghost"
            size="icon-sm"
            className="hidden md:inline-flex"
            title={recolhido ? 'Expandir o menu' : 'Recolher o menu'}
            aria-expanded={!recolhido}
            onClick={() => menuStore.alterar({ recolhido: !recolhido })}
          >
            {recolhido ? <PanelLeftOpenIcon aria-hidden /> : <PanelLeftCloseIcon aria-hidden />}
            <span className="sr-only">{recolhido ? 'Expandir o menu' : 'Recolher o menu'}</span>
          </Button>
        </div>
        <Itens itens={itens} recolhido={recolhido} horizontal={false} />
        <div className="space-y-2 text-sm md:mt-auto">
          <div className={cn(recolhido && 'md:sr-only')}>{usuario}</div>
          <div className={cn('flex flex-wrap gap-2', recolhido && 'md:flex-col md:items-center')}>
            <SeletorTema compacto={recolhido} />
            <BotaoPosicao topo={false} />
            <BotaoSair compacto={recolhido} />
          </div>
        </div>
      </aside>
      {conteudo}
    </div>
  )
}
