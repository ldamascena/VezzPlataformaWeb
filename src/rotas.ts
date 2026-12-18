// Cada tela vira um arquivo separado no build, baixado só quando necessário.
export const telas = {
  '/admin/empresas': () => import('@/features/admin/Empresas'),
  '/admin/empresas/nova': () => import('@/features/admin/NovaEmpresa'),
  '/admin/empresas/:empresaId': () => import('@/features/admin/EmpresaDetalhe'),
  '/agenda': () => import('@/features/agenda/Agenda'),
  '/pedidos': () => import('@/features/pedidos/Pedidos'),
  '/clientes': () => import('@/features/clientes/Clientes'),
  '/servicos': () => import('@/features/servicos/Servicos'),
  '/equipe': () => import('@/features/equipe/Equipe'),
  '/configuracoes': () => import('@/features/configuracoes/Configuracoes'),
  '/empresa': () => import('@/features/empresa/MinhaEmpresa'),
}

/** Adianta o download quando o usuário mostra que vai abrir a tela. */
export function preCarregar(caminho: string) {
  void telas[caminho as keyof typeof telas]?.().catch(() => {})
}
