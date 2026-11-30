import { AnimatePresence, motion } from 'motion/react'
import { GridBackground } from '../../components/GridBackground'
import { Pressable } from '../../touch/Pressable'
import chevronSvg from '../lobby/assets/chevron-down.svg'
import { useCalendar } from './calendarStore'
import styles from './Calendar.module.css'

/**
 * 달력뷰 — 작은 화면. Figma "메인 로비/달력" (1500:6327).
 * 2026 / 11 (큰 숫자) + 양옆 점 화살표로 이전·다음 달.
 */
export function CalendarSmall() {
  const { year, month, dir, shift } = useCalendar()
  return (
    <div className={styles.screen} style={{ background: '#f8f6f7' }}>
      <GridBackground offsetX={19.56} offsetY={40.85} />
      <AnimatePresence initial={false} custom={dir} mode="popLayout">
        <motion.div
          key={`${year}-${month}`}
          className={styles.monthBlock}
          custom={dir}
          variants={{
            enter: (d: number) => ({ x: d * 70, opacity: 0 }),
            center: { x: 0, opacity: 1 },
            exit: (d: number) => ({ x: d * -70, opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        >
          <span className={styles.year}>{year}</span>
          <span className={styles.month}>{month}</span>
        </motion.div>
      </AnimatePresence>
      <Pressable className={styles.prev} aria-label="이전 달" onPress={() => shift(-1)}>
        <img src={chevronSvg} alt="" draggable={false} />
      </Pressable>
      <Pressable className={styles.next} aria-label="다음 달" onPress={() => shift(1)}>
        <img src={chevronSvg} alt="" draggable={false} />
      </Pressable>
    </div>
  )
}
