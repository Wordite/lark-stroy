import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'
import { hashPassword } from 'better-auth/crypto'
import { randomUUID } from 'crypto'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
})

// ---------- helpers ----------

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]
}

function pickN<T>(arr: T[], n: number, rng: () => number): T[] {
  const copy = [...arr]
  const result: T[] = []
  while (result.length < n && copy.length) {
    const idx = Math.floor(rng() * copy.length)
    result.push(copy.splice(idx, 1)[0])
  }
  return result
}

function mulberry32(seed: number) {
  let t = seed
  return function () {
    t |= 0
    t = (t + 0x6D2B79F5) | 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[а-яё]/g, (ch) => {
      const map: Record<string, string> = {
        а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh',
        з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
        п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c',
        ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu',
        я: 'ya',
      }
      return map[ch] ?? ch
    })
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// ---------- permissions / roles / admin ----------

const permissions: Array<{
  code: string
  section: string
  action: string
  name: string
  description?: string
}> = [
  { code: 'dashboard.view', section: 'dashboard', action: 'view', name: 'Просмотр дашборда' },

  { code: 'users.view', section: 'users', action: 'view', name: 'Просмотр пользователей' },
  { code: 'users.create', section: 'users', action: 'create', name: 'Создание пользователей' },
  { code: 'users.edit', section: 'users', action: 'edit', name: 'Редактирование пользователей' },
  { code: 'users.delete', section: 'users', action: 'delete', name: 'Удаление пользователей' },
  { code: 'users.ban', section: 'users', action: 'ban', name: 'Бан пользователей' },

  { code: 'roles.view', section: 'roles', action: 'view', name: 'Просмотр ролей' },
  { code: 'roles.create', section: 'roles', action: 'create', name: 'Создание ролей' },
  { code: 'roles.edit', section: 'roles', action: 'edit', name: 'Редактирование ролей' },
  { code: 'roles.delete', section: 'roles', action: 'delete', name: 'Удаление ролей' },

  { code: 'projects.view', section: 'projects', action: 'view', name: 'Просмотр проектов' },
  { code: 'projects.edit', section: 'projects', action: 'edit', name: 'Редактирование проектов и направлений' },

  { code: 'leads.view', section: 'leads', action: 'view', name: 'Просмотр заявок' },
  { code: 'leads.edit', section: 'leads', action: 'edit', name: 'Изменение заявок' },
  { code: 'leads.delete', section: 'leads', action: 'delete', name: 'Удаление заявок' },

  { code: 'content.edit', section: 'content', action: 'edit', name: 'Редактирование контента сайта' },

  { code: 'media.upload', section: 'media', action: 'upload', name: 'Загрузка медиа' },
  { code: 'media.view', section: 'media', action: 'view', name: 'Просмотр медиа' },
  { code: 'media.delete', section: 'media', action: 'delete', name: 'Удаление медиа' },
]

async function seedPermissions() {
  for (const p of permissions) {
    await prisma.permission.upsert({
      where: { code: p.code },
      update: { section: p.section, action: p.action, name: p.name, description: p.description },
      create: p,
    })
  }
  console.log(`✓ Permissions: ${permissions.length}`)
}

async function seedRoles() {
  const userRole = await prisma.role.upsert({
    where: { name: 'user' },
    update: { level: 1, isSystem: true, description: 'Пользователь (минимум прав)' },
    create: { name: 'user', level: 1, isSystem: true, description: 'Пользователь' },
  })

  const editorRole = await prisma.role.upsert({
    where: { name: 'editor' },
    update: { level: 5, isSystem: false, description: 'Редактор контента' },
    create: { name: 'editor', level: 5, description: 'Редактор контента' },
  })

  const adminRole = await prisma.role.upsert({
    where: { name: 'admin' },
    update: { level: 10, isSystem: true, description: 'Администратор (полный доступ)' },
    create: { name: 'admin', level: 10, isSystem: true, description: 'Администратор' },
  })

  const editorPermCodes = [
    'dashboard.view',
    'projects.view',
    'projects.edit',
    'leads.view',
    'leads.edit',
    'content.edit',
    'media.upload',
    'media.view',
    'media.delete',
  ]

  await prisma.rolePermission.deleteMany({ where: { roleId: editorRole.id } })
  const editorPerms = await prisma.permission.findMany({
    where: { code: { in: editorPermCodes } },
    select: { id: true },
  })
  await prisma.rolePermission.createMany({
    data: editorPerms.map((p) => ({ roleId: editorRole.id, permissionId: p.id })),
  })

  console.log('✓ Roles: user, editor, admin')
  return { adminRole, editorRole, userRole }
}

async function seedAdminUser(adminRoleId: string, email: string, password: string) {
  const name = process.env.ADMIN_NAME ?? 'Admin'

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    if (existing.roleId !== adminRoleId) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { roleId: adminRoleId, role: 'admin', emailVerified: true },
      })
    }
    console.log(`✓ Admin user already exists: ${email}`)
    return
  }

  const userId = randomUUID()
  const hashed = await hashPassword(password)
  const now = new Date()

  await prisma.user.create({
    data: {
      id: userId,
      email,
      name,
      emailVerified: true,
      role: 'admin',
      roleId: adminRoleId,
      createdAt: now,
      updatedAt: now,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: userId,
          providerId: 'credential',
          password: hashed,
        },
      },
    },
  })

  console.log(`✓ Admin created: ${email}`)
}

// ---------- domain content: activities, services, tags, projects ----------

const ICON_STORAGE = `<svg viewBox="0 0 32 26" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M2 9 16 1l14 8v15h-6v-9H8v9H2V9Zm9 7h10v8H11v-8Z"/></svg>`
const ICON_MANUFACTURE = `<svg viewBox="0 0 32 26" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M2 26V11l8 5V11l8 5V6h4v4h2V6h4v20H2Zm4-4h4v-4H6v4Zm10 0h4v-4h-4v4Zm8 0h4v-4h-4v4Z"/></svg>`
const ICON_COMMERCIAL = `<svg viewBox="0 0 32 26" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M3 8 6 2h20l3 6v3a4 4 0 0 1-7 2 4 4 0 0 1-6 0 4 4 0 0 1-6 0 4 4 0 0 1-7-2V8Zm2 6v10h22V14a5 5 0 0 1-3-1 5 5 0 0 1-6 0 5 5 0 0 1-6 0 5 5 0 0 1-3 1H8v-4h6v4h-3Z"/></svg>`
const ICON_PUBLIC = `<svg viewBox="0 0 32 26" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M16 1 2 8v3h28V8L16 1ZM4 13v8H2v3h28v-3h-2v-8h-3v8h-3v-8h-3v8h-4v-8h-3v8H7v-8H4Z"/></svg>`

interface ActivityDef {
  title: string
  slug: string
  description: string
  color: string
  iconSvg: string
  services: string[]
  whatWeBuild: string[]
  realizationSteps: { number: string; title: string; description: string }[]
}

const activitiesData: ActivityDef[] = [
  {
    title: 'Складские комплексы',
    slug: 'storage',
    description:
      'Проектирование и строительство складов класса А и В. Современные логистические центры с автоматизированными системами управления, разработанные под нужды дистрибуции, e-commerce и хранения.',
    color: '#F3BC18',
    iconSvg: ICON_STORAGE,
    services: [
      'Стеллажные системы любой сложности',
      'Погрузочные доковые комплексы',
      'Системы пожаротушения',
      'Температурный контроль',
      'Административно-бытовые блоки',
    ],
    whatWeBuild: [
      'Стеллажные системы',
      'Погрузочные доки',
      'Системы пожаротушения',
      'Температурный контроль',
      'Бытовые блоки',
    ],
    realizationSteps: [
      { number: '01', title: 'Технический аудит', description: 'Расчёт грузопотока, схема размещения зон хранения' },
      { number: '02', title: 'Проектирование', description: 'Конструктив, инженерия, противопожарные системы' },
      { number: '03', title: 'Земляные работы', description: 'Подготовка основания и устройство полов' },
      { number: '04', title: 'Возведение здания', description: 'Каркас, ограждающие конструкции, кровля' },
      { number: '05', title: 'Сдача и пусконаладка', description: 'Тестирование систем и ввод в эксплуатацию' },
    ],
  },
  {
    title: 'Производственные объекты',
    slug: 'manufacture',
    description:
      'Промышленные корпуса, цеха, ангары. Строительство с учётом специфики производства и технических требований. Опыт работы с пищевой, металлообрабатывающей, пластиковой отраслями.',
    color: '#7AE2AE',
    iconSvg: ICON_MANUFACTURE,
    services: [
      'Мостовые краны до 50 тонн',
      'Виброизолированные фундаменты',
      'Промышленная вентиляция',
      'Специальные покрытия полов',
      'Инженерные коммуникации',
    ],
    whatWeBuild: [
      'Краны до 50 тонн',
      'Виброфундаменты',
      'Промвентиляция',
      'Спец. полы',
      'Инженерные сети',
    ],
    realizationSteps: [
      { number: '01', title: 'Технологическое задание', description: 'Расчёт нагрузок и схема размещения оборудования' },
      { number: '02', title: 'Проектирование', description: 'КМ, КЖ, инженерные системы, экспертиза' },
      { number: '03', title: 'Фундаменты', description: 'Виброизоляция и подготовка под оборудование' },
      { number: '04', title: 'Монтаж конструкций', description: 'Каркас, ограждения, крановые пути' },
      { number: '05', title: 'Запуск производства', description: 'Подключение оборудования и пусконаладка' },
    ],
  },
  {
    title: 'Торговые помещения',
    slug: 'commercial',
    description:
      'Торговые центры, магазины, павильоны. Создание комфортных пространств для ритейла любого формата — от стрит-ритейла до якорных арендаторов в крупных моллах.',
    color: '#74B9FF',
    iconSvg: ICON_COMMERCIAL,
    services: [
      'Панорамное остекление',
      'Внутренняя отделка под ключ',
      'Вентиляция и кондиционирование',
      'Эскалаторы и лифты',
      'Парковочные зоны',
    ],
    whatWeBuild: [
      'Панорамное остекление',
      'Отделка под ключ',
      'HVAC',
      'Эскалаторы и лифты',
      'Паркинг',
    ],
    realizationSteps: [
      { number: '01', title: 'Концепция', description: 'Архитектурная концепция и зонирование' },
      { number: '02', title: 'Рабочая документация', description: 'Согласование с арендаторами и службами города' },
      { number: '03', title: 'Монолит и каркас', description: 'Несущие конструкции и плиты перекрытия' },
      { number: '04', title: 'Фасады и отделка', description: 'Витрины, светопрозрачные конструкции, чистовая отделка' },
      { number: '05', title: 'Открытие', description: 'Ввод в эксплуатацию и поддержка открытия' },
    ],
  },
  {
    title: 'Общественные здания',
    slug: 'public',
    description:
      'МФЦ, административные объекты, социальные учреждения. Строительство объектов с государственной экспертизой — школы, поликлиники, культурные и спортивные центры.',
    color: '#FF8EB2',
    iconSvg: ICON_PUBLIC,
    services: [
      'Проектирование с госэкспертизой',
      'Конференц-залы и атриумы',
      'Доступная среда (МГН)',
      'Современные фасадные системы',
      'Благоустройство территорий',
    ],
    whatWeBuild: [
      'Проект с госэкспертизой',
      'Атриумы',
      'Доступная среда',
      'Фасадные системы',
      'Благоустройство',
    ],
    realizationSteps: [
      { number: '01', title: 'Техзадание заказчика', description: 'Согласование функционала и нормативных требований' },
      { number: '02', title: 'Проект и экспертиза', description: 'Прохождение государственной экспертизы' },
      { number: '03', title: 'Подготовка площадки', description: 'Снос, перенос сетей, благоустройство' },
      { number: '04', title: 'Строительство', description: 'Монолит, фасады, инженерия, отделка' },
      { number: '05', title: 'Госприёмка', description: 'Ввод в эксплуатацию, передача заказчику' },
    ],
  },
]

const cities = [
  { name: 'Симферополь', lat: 44.952, lng: 34.102 },
  { name: 'Севастополь', lat: 44.616, lng: 33.525 },
  { name: 'Ялта', lat: 44.499, lng: 34.166 },
  { name: 'Феодосия', lat: 45.052, lng: 35.382 },
  { name: 'Керчь', lat: 45.356, lng: 36.467 },
  { name: 'Евпатория', lat: 45.190, lng: 33.367 },
  { name: 'Бахчисарай', lat: 44.752, lng: 33.860 },
  { name: 'Алушта', lat: 44.676, lng: 34.412 },
  { name: 'Судак', lat: 44.849, lng: 34.976 },
  { name: 'Саки', lat: 45.131, lng: 33.601 },
]

const streets = [
  'Промышленная', 'Индустриальная', 'Заводская', 'Складская', 'Логистическая',
  'Трудовая', 'Севастопольская', 'Киевская', 'Победы', 'Ленина',
  'Гагарина', 'Островского', 'Чехова', 'Декабристов', 'Пушкина',
]

const objectNames = [
  'Перспектива', 'Горизонт', 'Вершина', 'Альянс', 'Меркурий',
  'Атлант', 'Орион', 'Прометей', 'Заря', 'Феникс',
  'Сириус', 'Лазурный', 'Крымский', 'Юг', 'Бриз',
  'Премьер', 'Капитал', 'Парус', 'Ласпи', 'Тайга',
  'Маяк', 'Олимп', 'Гранит', 'Аркада', 'Авангард',
]

const projectTitlesByActivity: Record<string, (name: string, n: number) => string> = {
  storage: (n) => `Логистический комплекс «${n}»`,
  manufacture: (n) => `Производственный цех «${n}»`,
  commercial: (n) => `Торговый центр «${n}»`,
  public: (n) => `Общественный центр «${n}»`,
}

const projectTitleVariants: Record<string, string[]> = {
  storage: ['Логистический комплекс', 'Распределительный центр', 'Складская база', 'Холодильный склад', 'Терминал'],
  manufacture: ['Производственный цех', 'Промышленный комплекс', 'Завод', 'Цех металлообработки', 'Производство'],
  commercial: ['Торговый центр', 'Гипермаркет', 'Универмаг', 'Бутик-молл', 'Торговый комплекс'],
  public: ['Школа', 'Поликлиника', 'МФЦ', 'Культурный центр', 'Спортивный комплекс'],
}

const descriptionsTplByActivity: Record<string, string[]> = {
  storage: [
    'Современный логистический комплекс класса А с автоматизированной системой управления складом и грузопотоком. Использованы антипылевые покрытия пола и многоуровневые стеллажи.',
    'Распределительный центр с зонами кросс-докинга и температурными контурами. Площадка спроектирована под двусменную работу с круглосуточным приёмом транспорта.',
    'Многотемпературный склад с зонами +18°C, +5°C и -22°C. Реализованы герметичные ворота, тамбуры-шлюзы и автоматическое управление микроклиматом.',
  ],
  manufacture: [
    'Производственный комплекс с размещением оборудования весом до 80 тонн на виброизолированных фундаментах. Кран-балки до 50 тонн обеспечивают перемещение тяжёлых заготовок.',
    'Цех с замкнутым технологическим циклом. Реализованы зоны приёмки сырья, основной обработки, сборки и склада готовой продукции с шаговой логистикой.',
    'Промышленный объект с собственной котельной и ливневой системой. Использованы спецпокрытия полов с устойчивостью к ГСМ и кислотным средам.',
  ],
  commercial: [
    'Многофункциональный торговый центр с якорными арендаторами и фуд-кортом. Открытые атриумные пространства, естественное освещение и панорамные витрины.',
    'Гипермаркет в формате стрит-ритейла с парковкой на 250 мест и зоной погрузки-разгрузки. Оптимизированная HVAC-система минимизирует энергопотребление.',
    'Универмаг с многоуровневой планировкой, эскалаторами и лифтами. Современные фасадные решения и LED-витрины подчёркивают премиальность объекта.',
  ],
  public: [
    'Социальный объект, построенный по нормам безбарьерной среды. Конференц-залы, атриумы, специализированные кабинеты — всё в едином архитектурном решении.',
    'Объект образования с энергоэффективными решениями: рекуперация воздуха, светодиодное освещение, утеплённые фасады. Прошёл государственную экспертизу.',
    'Здание с прохождением госэкспертизы и приёмкой надзорными органами. Использованы вентилируемые фасадные системы и современные материалы внутренней отделки.',
  ],
}

const characteristicsTpl: Record<string, { keys: string[]; values: (rng: () => number) => string[] }> = {
  storage: {
    keys: ['Класс склада', 'Высота потолков', 'Количество доков', 'Тип полов', 'Стеллажная система', 'Система пожаротушения'],
    values: (rng) => [
      pick(['А', 'А+', 'B+'], rng),
      pick(['10 м', '12 м', '14 м', '16 м'], rng),
      pick(['8', '12', '16', '24'], rng),
      pick(['Топпинг', 'Полимерные', 'Антипылевые'], rng),
      pick(['Фронтальная', 'Набивная', 'Глубинная', 'Мезонин'], rng),
      pick(['Спринклерная', 'Газовая', 'Порошковая'], rng),
    ],
  },
  manufacture: {
    keys: ['Грузоподъёмность кран-балки', 'Тип фундаментов', 'Площадь цеха', 'Покрытие полов', 'Электроснабжение', 'Вентиляция'],
    values: (rng) => [
      pick(['10 т', '20 т', '32 т', '50 т'], rng),
      pick(['Свайные', 'Плитные', 'Виброизолированные'], rng),
      pick(['1 200 м²', '2 400 м²', '4 500 м²', '7 200 м²'], rng),
      pick(['Эпоксидные', 'Кислотостойкие', 'Полиуретановые'], rng),
      pick(['Ввод 0,4 кВ', 'Ввод 6 кВ + ТП', 'Ввод 10 кВ + 2 ТП'], rng),
      pick(['Приточно-вытяжная', 'С рекуперацией', 'Местные отсосы'], rng),
    ],
  },
  commercial: {
    keys: ['GLA', 'Этажность', 'Парковка', 'Якорные арендаторы', 'HVAC', 'Лифтовое оборудование'],
    values: (rng) => [
      pick(['3 200 м²', '6 800 м²', '12 500 м²', '24 000 м²'], rng),
      pick(['1 этаж', '2 этажа', '3 этажа', '4 этажа + подземный'], rng),
      pick(['80 м/мест', '150 м/мест', '320 м/мест', '500 м/мест'], rng),
      pick(['Продуктовый ритейл', 'Электроника', 'Детский', 'Спорттовары'], rng),
      pick(['VRF', 'Чиллер-фанкойл', 'Прецизионные кондиционеры'], rng),
      pick(['2 пасс., 1 груз.', '4 пасс., 2 эск.', '6 пасс., 4 эск.'], rng),
    ],
  },
  public: {
    keys: ['Назначение', 'Этажность', 'Доступная среда', 'Фасады', 'Прошёл экспертизу', 'Энергоэффективность'],
    values: (rng) => [
      pick(['МФЦ', 'Школа на 600 мест', 'Поликлиника', 'Спорткомплекс', 'Дом культуры'], rng),
      pick(['2 этажа', '3 этажа', '4 этажа', '5 этажей'], rng),
      pick(['Полная МГН', 'Пандусы и лифты', 'Тактильные элементы'], rng),
      pick(['Вент. керамогранит', 'Алюкобонд', 'Клинкерная плитка', 'Штукатурный фасад'], rng),
      pick(['Главгосэкспертиза', 'Региональная экспертиза', 'Госстройнадзор'], rng),
      pick(['Класс A', 'Класс B+', 'BREEAM'], rng),
    ],
  },
}

const areaRanges: Record<string, [number, number]> = {
  storage: [3000, 30000],
  manufacture: [1500, 18000],
  commercial: [2000, 35000],
  public: [800, 12000],
}

function buildMedia(seedKey: string, n: number) {
  const url = `https://picsum.photos/seed/${seedKey}-${n}/1200/800`
  return {
    filename: `${seedKey}-${n}.webp`,
    originalName: `${seedKey}-${n}.webp`,
    mimeType: 'image/webp',
    size: 0,
    path: `/seed/${seedKey}-${n}.webp`,
    url,
  }
}

async function seedActivitiesAndProjects() {
  // wipe domain content (idempotent re-seed)
  await prisma.activityManualProject.deleteMany({})
  await prisma.homeBlockProject.deleteMany({})
  await prisma.activityWhatWeBuildPoint.deleteMany({})
  await prisma.projectImage.deleteMany({})
  await prisma.project.deleteMany({})
  await prisma.service.deleteMany({})
  await prisma.activity.deleteMany({})
  await prisma.media.deleteMany({})

  // activities + services + whatWeBuildPoints
  const activityRecords: Array<{
    id: string
    slug: string
    color: string
    def: ActivityDef
  }> = []

  for (let i = 0; i < activitiesData.length; i++) {
    const def = activitiesData[i]

    // upload icons for whatWeBuildPoints (use the activity's main icon as the per-point icon)
    const pointIconMedia = await prisma.media.create({
      data: {
        filename: `${def.slug}-point-icon.svg`,
        originalName: `${def.slug}-point-icon.svg`,
        mimeType: 'image/svg+xml',
        size: def.iconSvg.length,
        path: `/seed/${def.slug}-point-icon.svg`,
        url: `https://api.dicebear.com/7.x/icons/svg?seed=${def.slug}`,
      },
    })

    const activity = await prisma.activity.create({
      data: {
        title: def.title,
        slug: def.slug,
        description: def.description,
        color: def.color,
        iconSvg: def.iconSvg,
        iconWidth: 32,
        iconHeight: 26,
        order: i,
        published: true,
        realizationSteps: def.realizationSteps as any,
        sliderMode: 'latest_by_category',
        sliderLimit: 8,
        services: {
          create: def.services.map((title, idx) => ({
            title,
            slug: slugify(title),
            description: `${title}. Подробное описание услуги ${idx + 1} направления «${def.title}».`,
            order: idx,
            published: true,
          })),
        },
        whatWeBuildPoints: {
          create: def.whatWeBuild.map((text, idx) => ({
            text,
            iconId: pointIconMedia.id,
            order: idx,
          })),
        },
      },
    })

    activityRecords.push({ id: activity.id, slug: activity.slug, color: activity.color, def })
  }
  console.log(`✓ Activities: ${activityRecords.length}`)

  // projects (100 — 25 per activity)
  const PROJECTS_PER_ACTIVITY = 25
  const rng = mulberry32(20260507)
  let createdCount = 0
  const allProjectIds: string[] = []
  const projectsByActivity: Record<string, string[]> = {}

  for (const ar of activityRecords) {
    projectsByActivity[ar.id] = []
    const titlePrefixes = projectTitleVariants[ar.def.slug]
    const descTpls = descriptionsTplByActivity[ar.def.slug]
    const charSpec = characteristicsTpl[ar.def.slug]
    const [areaMin, areaMax] = areaRanges[ar.def.slug]

    for (let n = 0; n < PROJECTS_PER_ACTIVITY; n++) {
      const objName = pick(objectNames, rng)
      const prefix = pick(titlePrefixes, rng)
      const titleN = `${n + 1}`.padStart(2, '0')
      const title = `${prefix} «${objName}» №${titleN}`
      const slug = slugify(`${prefix}-${objName}-${ar.def.slug}-${titleN}`)
      const city = pick(cities, rng)
      const cityJitter = () => (rng() - 0.5) * 0.05
      const street = pick(streets, rng)
      const houseNumber = Math.floor(rng() * 80) + 1
      const area = Math.round(areaMin + rng() * (areaMax - areaMin))
      const completedYear = 2018 + Math.floor(rng() * 8) // 2018..2025
      const completedMonth = 1 + Math.floor(rng() * 12)
      const completedDay = 1 + Math.floor(rng() * 28)
      const description = pick(descTpls, rng)
      const shortDescription = `${prefix} в городе ${city.name}, площадь ${area.toLocaleString('ru-RU')} м². Сдан в ${completedYear} году.`

      // characteristics: pick 4 of 6
      const charValues = charSpec.values(rng)
      const characteristics = charSpec.keys.map((k, i) => ({ key: k, value: charValues[i] })).slice(0, 4 + Math.floor(rng() * 3))

      // images: 3-5 + previousImage on every other project
      const imagesCount = 3 + Math.floor(rng() * 3)
      const imageMedias = await Promise.all(
        Array.from({ length: imagesCount }, (_, i) =>
          prisma.media.create({ data: buildMedia(slug, i + 1) }),
        ),
      )

      const includePrevious = n % 2 === 0
      let previousImageId: string | null = null
      if (includePrevious) {
        const prev = await prisma.media.create({
          data: buildMedia(`${slug}-prev`, 0),
        })
        previousImageId = prev.id
      }

      const project = await prisma.project.create({
        data: {
          title,
          slug,
          description,
          shortDescription,
          activityId: ar.id,
          area,
          city: city.name,
          address: `ул. ${street}, ${houseNumber}`,
          latitude: city.lat + cityJitter(),
          longitude: city.lng + cityJitter(),
          completedAt: new Date(Date.UTC(completedYear, completedMonth - 1, completedDay)),
          characteristics: characteristics as any,
          published: true,
          previousImageId,
          images: {
            create: imageMedias.map((m, i) => ({
              mediaId: m.id,
              order: i,
              isMain: i === 0,
            })),
          },
        },
      })

      allProjectIds.push(project.id)
      projectsByActivity[ar.id].push(project.id)
      createdCount++
    }
  }
  console.log(`✓ Projects: ${createdCount}`)

  return { activityRecords, allProjectIds, projectsByActivity }
}

async function seedHomeBlocks(realizationProjectIds: string[]) {
  const blocks: Array<{ key: string; mode: 'latest' | 'manual' | 'latest_by_category'; limit: number; config?: any; title?: string; subtitle?: string }> = [
    { key: 'hero', mode: 'latest', limit: 6 },
    { key: 'what_we_build', mode: 'latest', limit: 8, title: 'Что мы строим' },
    { key: 'before_after', mode: 'latest', limit: 6, title: 'До / после нашей работы' },
    { key: 'realization', mode: 'manual', limit: 3, title: 'Реализация объектов' },
    {
      key: 'our_mission',
      mode: 'latest',
      limit: 0,
      title: 'Ларк Строй',
      config: {
        title: 'Ларк Строй',
        subtitle: 'Строительная компания полного цикла в Республике Крым. Возводим современные объекты с 2010 года.',
        missionTitle: 'Наша миссия',
        missionText:
          'Мы создаём современные объекты, которые служат развитию Крыма. Каждый проект для нас — это возможность построить не просто здание, а пространство для бизнеса, работы и жизни.\n\nЗа 14 лет работы мы ввели в эксплуатацию более 100 объектов различного назначения — от складских комплексов до современных общественных центров.',
        metrics: [
          { mode: 'auto-count', value: 0, suffix: '+', label: 'объектов' },
          { mode: 'auto-area', value: 0, suffix: ' м²', label: 'построено' },
          { mode: 'manual', value: 14, suffix: ' лет', label: 'на рынке' },
          { mode: 'manual', value: 50, suffix: '+', label: 'специалистов' },
        ],
      },
    },
    {
      key: 'realization_road',
      mode: 'latest',
      limit: 0,
      config: {
        steps: [
          { number: '01', title: 'Проектирование', description: 'Разработка проектной документации с учётом всех требований' },
          { number: '02', title: 'Подготовка площадки', description: 'Снос, вертикальная планировка и подготовка основания' },
          { number: '03', title: 'Возведение каркаса', description: 'Несущие конструкции, перекрытия и кровля' },
          { number: '04', title: 'Инженерия и отделка', description: 'Сети, фасады, чистовая отделка' },
          { number: '05', title: 'Сдача в эксплуатацию', description: 'Пусконаладка и передача заказчику' },
        ],
      },
    },
  ]

  for (const b of blocks) {
    const data = {
      key: b.key,
      mode: b.mode,
      limit: b.limit,
      title: b.title ?? null,
      subtitle: b.subtitle ?? null,
      config: b.config ?? {},
    }
    await prisma.homeBlock.upsert({
      where: { key: b.key },
      update: data,
      create: data,
    })
  }

  // wire 3 manual projects for "realization"
  const realization = await prisma.homeBlock.findUnique({ where: { key: 'realization' } })
  if (realization) {
    await prisma.homeBlockProject.deleteMany({ where: { homeBlockId: realization.id } })
    const pickIds = realizationProjectIds.slice(0, 3)
    if (pickIds.length === 3) {
      await prisma.homeBlockProject.createMany({
        data: pickIds.map((projectId, order) => ({
          homeBlockId: realization.id,
          projectId,
          order,
        })),
      })
    }
  }

  console.log(`✓ HomeBlocks: ${blocks.map((b) => b.key).join(', ')}`)
}

// ---------- news ----------

const NEWS_TOPICS = [
  'Запуск нового складского комплекса',
  'Сдача жилого квартала в эксплуатацию',
  'Старт строительства производственного цеха',
  'Реконструкция исторического здания',
  'Открытие торгового центра',
  'Новый партнёр компании',
  'Премия за лучший проект года',
  'Внедрение BIM-технологий',
  'Расширение производственной площадки',
  'Завершение монтажа кровли',
  'Установка систем пожаротушения',
  'Введение в строй инженерных сетей',
  'Победа в тендере на строительство',
  'Заключение контракта с поставщиком',
  'Подписание соглашения с крупным заказчиком',
  'Внедрение зелёных стандартов',
  'Запуск автоматизированной системы управления',
  'Сертификация по ISO 9001',
  'Обновление парка спецтехники',
  'Завершение земляных работ',
  'Сдача школы под ключ',
  'Открытие нового детского сада',
  'Завершение благоустройства территории',
  'Поставка строительных материалов',
  'Награждение лучших сотрудников',
]

const CITIES = ['Симферополь', 'Севастополь', 'Ялта', 'Феодосия', 'Евпатория', 'Бахчисарай', 'Керчь']

const NEWS_INTROS = [
  'Компания «Ларк Строй» сообщает о завершении важного этапа работ.',
  'Сегодня мы рады поделиться значимым событием в жизни компании.',
  'Очередное достижение нашей команды — ещё один объект сдан в срок.',
  'Реализован масштабный проект в рамках стратегического направления.',
  'Подведены итоги очередного квартала: показатели превзошли план.',
]

function slugifyRu(text: string, n: number) {
  const map: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
    и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  }
  const base = text
    .toLowerCase()
    .split('')
    .map((c) => (map[c] !== undefined ? map[c] : /[a-z0-9]/.test(c) ? c : '-'))
    .join('')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return `${base}-${n}`
}

async function seedNews() {
  await prisma.news.deleteMany({})

  const rng = mulberry32(20260512)
  const items: { title: string; slug: string; excerpt: string; content: string; image: ReturnType<typeof buildMedia>; publishedAt: Date }[] = []

  for (let i = 1; i <= 50; i++) {
    const topic = pick(NEWS_TOPICS, rng)
    const city = pick(CITIES, rng)
    const title = `${topic} в г. ${city} (№${i})`
    const slug = slugifyRu(title, i)
    const intro = pick(NEWS_INTROS, rng)
    const excerpt = `${intro} Подробности — в нашем материале.`
    const paragraphs: string[] = []
    paragraphs.push(`## ${topic}`)
    paragraphs.push(`${intro} Объект расположен в городе ${city} и реализован с применением современных строительных технологий.`)
    paragraphs.push(`Над проектом работала команда из более чем 30 специалистов. Сроки реализации были соблюдены, а качество выполненных работ подтверждено независимой экспертизой.`)
    paragraphs.push(`### Ключевые показатели\n\n- Общая площадь: ${1000 + Math.floor(rng() * 20000)} м²\n- Срок работ: ${4 + Math.floor(rng() * 18)} мес.\n- Количество подрядчиков: ${3 + Math.floor(rng() * 10)}`)
    paragraphs.push(`Мы благодарим всех партнёров и заказчиков за доверие. Впереди — новые амбициозные задачи.`)
    const content = paragraphs.join('\n\n')
    const image = buildMedia('news', i)
    const daysAgo = Math.floor(rng() * 365)
    const publishedAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
    items.push({ title, slug, excerpt, content, image, publishedAt })
  }

  for (const it of items) {
    const media = await prisma.media.create({ data: it.image })
    await prisma.news.create({
      data: {
        title: it.title,
        slug: it.slug,
        excerpt: it.excerpt,
        content: it.content,
        imageId: media.id,
        published: true,
        publishedAt: it.publishedAt,
      },
    })
  }

  console.log(`✓ News: ${items.length}`)
}

// ---------- main ----------

async function main() {
  const adminOnly = process.argv.includes('--admin-only')
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env
  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD')
  }
  if ((adminOnly || process.env.NODE_ENV === 'production') && password.length < 16) {
    throw new Error('Set an ADMIN_PASSWORD of at least 16 characters')
  }

  await seedPermissions()
  const { adminRole } = await seedRoles()
  await seedAdminUser(adminRole.id, email, password)
  if (adminOnly) return
  const { allProjectIds } = await seedActivitiesAndProjects()
  // pick 3 latest for realization (last created)
  const realizationIds = allProjectIds.slice(-3)
  await seedHomeBlocks(realizationIds)
  await seedNews()
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
