import { useState, useEffect, useMemo } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router'
import { signOut, useSession } from '@/shared/api/auth'
import { usePermissions } from '@/contexts/PermissionContext'
import { useSiteSettings } from '@/entities/contacts/api'
import { mediaUrl } from '@/shared/api/mediaUrl'
import { Button } from '@/components/ui/button'
import {
  LayoutDashboard,
  Users,
  LogOut,
  Menu,
  X,
  Settings,
  FileText,
  Home,
  ChevronDown,
  Sun,
  Moon,
  Shield,
  Newspaper,
  Building2,
  Briefcase,
  Inbox,
  Phone,
  LayoutGrid,
  Image as ImageIcon,
} from 'lucide-react'

type NavItem = {
  name: string
  href?: string
  icon: React.ComponentType<{ className?: string }>
  section?: string
  children?: { name: string; href: string; icon: React.ComponentType<{ className?: string }>; section?: string }[]
}

const navigation: NavItem[] = [
  { name: 'Дашборд', href: '/dashboard', icon: LayoutDashboard, section: 'dashboard' },
  {
    name: 'Контент сайта',
    icon: FileText,
    children: [
      { name: 'Главная страница', href: '/content/home', icon: Home, section: 'content' },
      { name: 'Направления', href: '/content/activities', icon: Briefcase, section: 'content' },
      { name: 'Общее', href: '/content/general', icon: Phone, section: 'content' },
      { name: 'Футер', href: '/content/footer', icon: LayoutGrid, section: 'content' },
    ],
  },
  { name: 'Проекты', href: '/projects', icon: Building2, section: 'projects' },
  { name: 'Направления', href: '/activities', icon: Briefcase, section: 'content' },
  { name: 'Новости', href: '/news', icon: Newspaper, section: 'content' },
  { name: 'Страницы', href: '/pages', icon: FileText, section: 'content' },
  { name: 'Медиа', href: '/media', icon: ImageIcon, section: 'content' },
  { name: 'Заявки', href: '/leads', icon: Inbox, section: 'leads' },
  { name: 'Пользователи', href: '/users', icon: Users, section: 'users' },
  { name: 'Роли', href: '/roles', icon: Shield, section: 'roles' },
  { name: 'Настройки', href: '/settings', icon: Settings },
]

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [expandedItems, setExpandedItems] = useState<string[]>(['Контент сайта'])
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
    }
    return 'dark'
  })
  const { data: session } = useSession()
  const { hasSection, permissions } = usePermissions()
  const navigate = useNavigate()
  const location = useLocation()

  // Filter navigation based on user permissions
  const filteredNavigation = useMemo(() => {
    return navigation.map(item => {
      // Check if user has access to this section
      if (item.section && !hasSection(item.section)) {
        return null
      }

      // For items with children, filter children too
      if (item.children) {
        const filteredChildren = item.children.filter(child => {
          if (child.section && !hasSection(child.section)) {
            return false
          }
          return true
        })

        // If no children are accessible, hide the parent
        if (filteredChildren.length === 0) {
          return null
        }

        return { ...item, children: filteredChildren }
      }

      return item
    }).filter(Boolean) as NavItem[]
  }, [hasSection, permissions])

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null
    if (savedTheme) {
      setTheme(savedTheme)
    }
  }, [])

  const toggleExpanded = (name: string) => {
    setExpandedItems((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    )
  }

  const isChildActive = (children?: NavItem['children']) => {
    if (!children) return false
    return children.some((child) => location.pathname === child.href)
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const { data: siteSettings = [] } = useSiteSettings()
  const settingsMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const s of siteSettings) map[s.key] = s.value
    return map
  }, [siteSettings])
  const siteTitle = settingsMap.site_title || 'Ларк Строй'
  const siteLogoUrl = mediaUrl(settingsMap.site_logo_url)
  const faviconUrl = mediaUrl(settingsMap.site_favicon_url)

  useEffect(() => {
    if (!faviconUrl) return
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']")
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.href = faviconUrl
  }, [faviconUrl])

  useEffect(() => {
    if (siteTitle) document.title = `Админка · ${siteTitle}`
  }, [siteTitle])

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r transform transition-transform duration-200 ease-in-out lg:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {siteLogoUrl && (
              <img
                src={siteLogoUrl}
                alt={siteTitle}
                className="h-8 w-8 object-contain shrink-0"
              />
            )}
            <span className="text-xl font-bold truncate">{siteTitle}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="flex flex-col gap-1 p-4 flex-1 overflow-y-auto">
          {filteredNavigation.map((item) => {
            if (item.children) {
              const isExpanded = expandedItems.includes(item.name)
              const hasActiveChild = isChildActive(item.children)

              return (
                <div key={item.name}>
                  <button
                    onClick={() => toggleExpanded(item.name)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      hasActiveChild
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className="h-5 w-5" />
                      {item.name}
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isExpanded && (
                    <div className="ml-4 mt-1 flex flex-col gap-1">
                      {item.children.map((child) => (
                        <NavLink
                          key={child.href}
                          to={child.href}
                          onClick={() => setSidebarOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                              isActive
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                            }`
                          }
                        >
                          <child.icon className="h-4 w-4" />
                          {child.name}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              )
            }

            return (
              <NavLink
                key={item.href}
                to={item.href!}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`
                }
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </NavLink>
            )
          })}
        </nav>

        <div className="shrink-0 p-4 border-t space-y-3">
          {/* Theme Toggle */}
          <div className="flex items-center justify-between px-1">
            <span className="text-sm text-muted-foreground">Тема</span>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="relative h-8 w-14 rounded-full bg-muted transition-colors hover:bg-muted/80"
            >
              <div
                className={`absolute top-1 h-6 w-6 rounded-full bg-primary flex items-center justify-center transition-all ${
                  theme === 'dark' ? 'left-7' : 'left-1'
                }`}
              >
                {theme === 'dark' ? (
                  <Moon className="h-3.5 w-3.5 text-primary-foreground" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-primary-foreground" />
                )}
              </div>
            </button>
          </div>

          {/* User Info */}
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {session?.user?.name || 'Admin'}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {session?.user?.email}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Выйти
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 bg-background/95 backdrop-blur border-b flex items-center px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}





