import { useQuery } from '@tanstack/react-query'
import { minhaEmpresa } from '@/api/endpoints'

export const useMinhaEmpresa = () => useQuery({ queryKey: ['minha-empresa'], queryFn: minhaEmpresa.obter })
