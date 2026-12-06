import { createAuthClient } from 'better-auth/react'
import { twoFactorClient, adminClient } from 'better-auth/client/plugins'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000'

export const authClient = createAuthClient({
  baseURL: BASE_URL,
  basePath: '/api/auth/admin',
  plugins: [twoFactorClient(), adminClient()],
})

export const {
  useSession,
  signIn,
  signOut,
  signUp,
} = authClient





