// Cada tela vira um arquivo separado no build, baixado só quando necessário.
export const telas = {
  '/admin': () => import('@/features/admin/Painel'),
  '/admin/eventos': () => import('@/features/admin/Eventos'),
  '/admin/suporte': () => import('@/features/admin/AcessosSuporte'),
  '/admin/comunicados': () => import('@/features/admin/Comunicados'),
  '/admin/planos': () => import('@/features/admin/Planos'),
  '/admin/empresas': () => import('@/features/admin/Empresas'),
  '/admin/empresas/nova': () => import('@/features/admin/NovaEmpresa'),
  '/admin/empresas/:empresaId': () => import('@/features/admin/EmpresaDetalhe'),
  '/agenda': () => import('@/features/agenda/Agenda'),
  '/encaixes': () => import('@/features/encaixes/ListaDeEspera'),
  '/pedidos': () => import('@/features/pedidos/Pedidos'),
  '/clientes': () => import('@/features/clientes/Clientes'),
  '/servicos': () => import('@/features/servicos/Servicos'),
  '/equipe': () => import('@/features/equipe/Equipe'),
  '/configuracoes': () => import('@/features/configuracoes/Configuracoes'),
  '/empresa': () => import('@/features/empresa/MinhaEmpresa'),
}

// Moldura com o menu e páginas pouco visitadas: fora do pacote inicial, que fica com o login.
export const carregarLayout = () => import('@/components/Layout')
export const carregarEsqueciSenha = () => import('@/auth/EsqueciSenha')
export const carregarNaoEncontrada = () => import('@/features/erros/NaoEncontrada')

/** Adianta o download quando o usuário mostra que vai abrir a tela. */
export function preCarregar(caminho: string) {
  void telas[caminho as keyof typeof telas]?.().catch(() => {})
}
