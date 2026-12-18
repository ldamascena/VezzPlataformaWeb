import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { ApiError } from '@/api/client'
import { Toaster } from '@/components/ui/sonner'
import App from './App'
import './index.css'

const cache = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Só repete falhas passageiras; 429 não, para não gastar o limite da API.
      retry: (tentativas, erro) => tentativas < 1 && erro instanceof ApiError && (erro.status === 0 || erro.status >= 500),
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={cache}>
      <BrowserRouter>
        <App />
        <Toaster theme="light" richColors />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
