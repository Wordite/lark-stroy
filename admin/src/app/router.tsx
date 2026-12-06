import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router'
import { useSession } from '@/shared/api/auth'
import { AuthLayout } from '@/layouts/auth-layout'
import { DashboardLayout } from '@/layouts/dashboard-layout'
import { PermissionProvider, usePermissions } from '@/contexts/PermissionContext'
import { LoginPage } from '@/pages/login'
import { TwoFactorPage } from '@/pages/two-factor'
import { VerifyEmailPage } from '@/pages/verify-email'
import { ResetPasswordPage } from '@/pages/reset-password'
import { DashboardPage } from '@/pages/dashboard'
import { UsersPage } from '@/pages/users'
import { SettingsPage } from '@/pages/settings'
import { RolesPage } from '@/pages/roles'
import { ProjectsPage } from '@/pages/projects'
import { ActivitiesPage } from '@/pages/activities'
import { NewsPage } from '@/pages/news'
import { PagesPage } from '@/pages/pages'
import { MediaPage } from '@/pages/media'
import { LeadsPage } from '@/pages/leads'
import { HomeContentPage } from '@/pages/content/home'
import { GeneralContentPage } from '@/pages/content/general'
import { FooterEditorPage } from '@/pages/content/footer'
import { ActivitiesContentPage } from '@/pages/content/activities'

const SECTION_ROUTES: Record<string, string> = {
  'dashboard': '/dashboard',
  'users': '/users',
  'roles': '/roles',
  'projects': '/projects',
  'leads': '/leads',
  'content': '/content/home',
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useSession()

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!session) return <Navigate to="/login" replace />

  return (
    <PermissionProvider>
      <ProtectedContent>{children}</ProtectedContent>
    </PermissionProvider>
  )
}

function ProtectedContent({ children }: { children: React.ReactNode }) {
  const { permissions, isLoading, emailNotVerified } = usePermissions()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (emailNotVerified) return <Navigate to="/verify-email" replace />
  if (!permissions || permissions.roleLevel <= 1) return <Navigate to="/login" replace />

  if (permissions.isAdmin) return <>{children}</>

  if (location.pathname === '/settings') return <>{children}</>

  const currentSection = Object.entries(SECTION_ROUTES).find(
    ([, route]) => location.pathname === route || location.pathname.startsWith(route + '/'),
  )?.[0]

  const has = currentSection && permissions.permissions.some((p) => p.startsWith(`${currentSection}.`))

  if (!has) {
    const first = Object.keys(SECTION_ROUTES).find((s) =>
      permissions.permissions.some((p) => p.startsWith(`${s}.`)),
    )
    if (first) return <Navigate to={SECTION_ROUTES[first]} replace />
    return <Navigate to="/settings" replace />
  }

  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useSession()
  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }
  if (session) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function RootRedirect() {
  const { permissions, isLoading } = usePermissions()
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }
  if (permissions?.isAdmin) return <Navigate to="/dashboard" replace />
  if (permissions) {
    const first = Object.keys(SECTION_ROUTES).find((s) =>
      permissions.permissions.some((p) => p.startsWith(`${s}.`)),
    )
    if (first) return <Navigate to={SECTION_ROUTES[first]} replace />
  }
  return <Navigate to="/settings" replace />
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/two-factor" element={<TwoFactorPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route path="/verify-email" element={<VerifyEmailPage />} />

        <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/roles" element={<RolesPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/activities" element={<ActivitiesPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/pages" element={<PagesPage />} />
          <Route path="/media" element={<MediaPage />} />
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/content/home" element={<HomeContentPage />} />
          <Route path="/content/activities" element={<ActivitiesContentPage />} />
          <Route path="/content/general" element={<GeneralContentPage />} />
          <Route path="/content/footer" element={<FooterEditorPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="/" element={<ProtectedRoute><RootRedirect /></ProtectedRoute>} />
        <Route path="*" element={<ProtectedRoute><RootRedirect /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  )
}
