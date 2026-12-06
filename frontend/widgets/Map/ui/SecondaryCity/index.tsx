'use client'

import type { IJourneyCity } from '../../model/journey'
import { BuildScene } from '../BuildScene'
import styles from '../../Map.module.css'

interface ISecondaryCityProps {
  city: IJourneyCity
  onSelect: () => void
}

// Второстепенный город: на месте точки строится и остаётся ангар. Скрыт, пока
// к нему не прилетит пёрышко птицы (useBirdJourney управляет через data-sec-pin).
// Клик по ангару — птица летит сюда.
const SecondaryCity = ({ city, onSelect }: ISecondaryCityProps) => {
  return (
    <div
      data-sec-pin={city.id}
      className='group/sc absolute -translate-x-1/2 -translate-y-1/2 z-20 hover:z-30 opacity-0'
      style={{ left: `${city.x}%`, top: `${city.y}%` }}
    >
      <span
        className={`${styles.pulseRing} absolute left-1/2 top-1/2 w-[2.4rem] h-[2.4rem]`}
        data-sec-pulse={city.id}
      />
      {/* Кликабельная зона по размеру ангара (основанием в точке). */}
      <button
        type='button'
        aria-label={city.name}
        onClick={(e) => {
          e.stopPropagation()
          onSelect()
        }}
        className='absolute left-1/2 bottom-1/2 -translate-x-1/2 w-[1.5rem] h-[1rem] cursor-pointer max-md:w-[1.9rem] max-md:h-[1.25rem]'
      />
      <BuildScene uid={city.id} />
      <span
        className={`${styles.landmarkTip} pointer-events-none absolute left-1/2 bottom-[1.25rem] -translate-x-1/2 whitespace-nowrap rounded-[1.875rem] bg-[rgba(255,255,255,0.92)] backdrop-blur-sm px-[0.625rem] py-[0.3rem] text-[0.75rem] font-semibold text-[#1B1F21] leading-none opacity-0 translate-y-[0.25rem] transition-all duration-200 group-hover/sc:opacity-100 group-hover/sc:translate-y-0 max-md:text-[0.8rem] max-md:px-[0.6rem] max-md:bottom-[1.55rem]`}
      >
        {city.name}
      </span>
    </div>
  )
}

export { SecondaryCity }
