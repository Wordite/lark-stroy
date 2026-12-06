'use client'

import type { ILandmark } from '../../model/journey'
import { BuildScene } from '../BuildScene'
import styles from '../../Map.module.css'

interface ILandmarkProps {
  landmark: ILandmark
}

// Лендмарк: на месте точки строится и остаётся ангар. Скрыт, пока к нему не
// прилетит пёрышко птицы (useBirdJourney управляет видимостью через
// data-landmark). При наведении на ангар — подсказка с названием.
const Landmark = ({ landmark }: ILandmarkProps) => {
  return (
    <div
      data-landmark={landmark.id}
      className={`${styles.landmark} group/lm absolute -translate-x-1/2 -translate-y-1/2 z-20 hover:z-30 opacity-0`}
      style={{ left: `${landmark.x}%`, top: `${landmark.y}%` }}
    >
      <span
        className={`${styles.pulseRing} absolute left-1/2 top-1/2 w-[1.8rem] h-[1.8rem]`}
        data-lm-pulse={landmark.id}
      />
      {/* Зона наведения по размеру ангара (основанием в точке). */}
      <span className='absolute left-1/2 bottom-1/2 -translate-x-1/2 w-[1.5rem] h-[1rem] max-md:w-[1.9rem] max-md:h-[1.25rem]' />
      <BuildScene uid={landmark.id} />
      <span
        className={`${styles.landmarkTip} pointer-events-none absolute left-1/2 bottom-[1.25rem] -translate-x-1/2 whitespace-nowrap rounded-[1.875rem] bg-[rgba(255,255,255,0.92)] backdrop-blur-sm px-[0.625rem] py-[0.3rem] text-[0.75rem] font-semibold text-[#1B1F21] leading-none opacity-0 translate-y-[0.25rem] transition-all duration-200 group-hover/lm:opacity-100 group-hover/lm:translate-y-0 max-md:text-[0.8rem] max-md:px-[0.6rem] max-md:bottom-[1.55rem]`}
      >
        {landmark.name}
      </span>
    </div>
  )
}

export { Landmark }
