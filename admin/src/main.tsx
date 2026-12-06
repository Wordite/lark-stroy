import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import './index.css'
import { AppRouter } from './app/router'
import { ConfirmHost } from '@/components/ui/confirm-dialog'

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AppRouter />
      <ConfirmHost />
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          classNames: {
            toast: 'bg-card text-card-foreground border-border shadow-lg',
            title: 'text-foreground font-medium',
            description: 'text-muted-foreground',
            success: 'bg-green-500/10 border-green-500/30 text-green-600 dark:text-green-400',
            error: 'bg-destructive/10 border-destructive/30 text-destructive',
            warning: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-600 dark:text-yellow-400',
            info: 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400',
          },
        }}
      />
    </QueryClientProvider>
  </StrictMode>,
)
