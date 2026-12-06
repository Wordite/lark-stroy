'use client'

import HangarImg from '@/assets/images/hangar.webp'
import styles from '../../Map.module.css'

interface IBuildSceneProps {
  // Уникальный ключ точки — чтобы id градиентов не столкнулись между
  // несколькими сценами на одной странице.
  uid: string
}

// Сцена «стройка → ангар» на месте населённого пункта. Сама статична; всю
// хореографию (каркас, удары молотков по краям, пыль, проявление ангара)
// проигрывает useBirdJourney через data-build-* хуки, когда к точке слетает
// пёрышко птицы. После сборки каркас сменяется готовым ангаром — webp-картинкой.
//
// Молотки собраны из двух групп: внешняя (data-build-hammer-*) вращается gsap
// вокруг рукояти (svgOrigin = точка хвата), внутренняя задаёт позу transform-ом.
const BuildScene = ({ uid }: IBuildSceneProps) => {
  const steel = `bs-steel-${uid}`
  const wood = `bs-wood-${uid}`

  // Диагональные раскосы лесов в нижнем поясе каркаса.
  const braces: [number, number, number, number][] = [
    [34, 74, 46, 60],
    [46, 74, 34, 60],
    [46, 74, 60, 60],
    [60, 74, 46, 60],
    [60, 74, 74, 60],
    [74, 74, 60, 60],
    [74, 74, 86, 60],
    [86, 74, 74, 60],
  ]

  // Локальный молоток (хват в 0,0, направлен вверх): рукоять-брус по центру
  // скруглённой стальной головы + блик. Форма — мультяшная кувалда из референса.
  const hammer = (
    <>
      <rect x='-1.7' y='-28' width='3.4' height='33' rx='1.7' fill={`url(#${wood})`} stroke='#241d18' strokeWidth='1.8' />
      <rect
        x='-10'
        y='-24.5'
        width='20'
        height='9'
        rx='4.5'
        fill={`url(#${steel})`}
        stroke='#2a2f36'
        strokeWidth='2'
        strokeLinejoin='round'
      />
      <rect x='-6.5' y='-23' width='5' height='2.4' rx='1.2' fill='rgba(255,255,255,0.85)' />
      <circle cx='-7' cy='-18.6' r='1.1' fill='rgba(255,255,255,0.9)' />
    </>
  )

  return (
    <svg
      data-build
      viewBox='0 0 120 80'
      aria-hidden
      className={`${styles.buildScene} pointer-events-none absolute left-1/2 bottom-1/2 -translate-x-1/2 w-[2.88rem] h-[1.92rem] overflow-visible max-md:w-[3.6rem] max-md:h-[2.4rem]`}
    >
      <defs>
        <linearGradient id={steel} x1='0' y1='0' x2='0.35' y2='1'>
          <stop offset='0%' stopColor='#e3e8ed' />
          <stop offset='100%' stopColor='#8f99a4' />
        </linearGradient>
        <linearGradient id={wood} x1='0' y1='0' x2='1' y2='0'>
          <stop offset='0%' stopColor='#8a6a44' />
          <stop offset='100%' stopColor='#5a4128' />
        </linearGradient>
      </defs>

      {/* Каркас-стройка: стальной скелет с двускатной фермой под пропорции ангара. */}
      <g data-build-frame strokeLinecap='round'>
        <line x1='28' y1='74' x2='92' y2='74' stroke='#69747f' strokeWidth='3' />
        <line x1='34' y1='74' x2='34' y2='48' stroke='#828d99' strokeWidth='2.6' />
        <line x1='46' y1='74' x2='46' y2='48' stroke='#828d99' strokeWidth='2.6' />
        <line x1='60' y1='74' x2='60' y2='40' stroke='#828d99' strokeWidth='2.6' />
        <line x1='74' y1='74' x2='74' y2='48' stroke='#828d99' strokeWidth='2.6' />
        <line x1='86' y1='74' x2='86' y2='48' stroke='#828d99' strokeWidth='2.6' />
        <line x1='34' y1='60' x2='86' y2='60' stroke='#7c8793' strokeWidth='2.2' />
        <line x1='34' y1='48' x2='86' y2='48' stroke='#7c8793' strokeWidth='2.2' />
        {braces.map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke='#9aa4af' strokeWidth='1.4' opacity='0.85' />
        ))}
        <path d='M30 48 L60 40 L90 48' fill='none' stroke='#828d99' strokeWidth='2.4' strokeLinejoin='round' />
      </g>

      {/* Готовый ангар — webp-картинка, основанием на земле (y=74). */}
      <image
        data-build-hangar
        href={HangarImg.src}
        x='29'
        y='35'
        width='62'
        height='39'
        preserveAspectRatio='xMidYMax meet'
        style={{ opacity: 0 }}
      />

      {/* Пыль (динамически наполняется на каждом ударе). */}
      <g data-build-dust />

      {/* Молотки: бьют по очереди по левому и правому краю ангара. */}
      <g data-build-hammer-l style={{ opacity: 0 }}>
        <g transform='translate(18 64) rotate(-8)'>{hammer}</g>
      </g>
      <g data-build-hammer-r style={{ opacity: 0 }}>
        <g transform='translate(102 64) rotate(8)'>{hammer}</g>
      </g>
    </svg>
  )
}

export { BuildScene }
