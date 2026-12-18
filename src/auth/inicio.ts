import type { Perfil } from './session'

export const inicioDoPerfil = (perfil: Perfil) => (perfil === 'AdminPlataforma' ? '/admin/empresas' : '/agenda')
