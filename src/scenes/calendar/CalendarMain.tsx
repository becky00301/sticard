import { AnimatePresence, motion } from 'motion/react'
import { PillButton } from '../../components/PillButton'
import { useFlow } from '../../flow/flowStore'
import { StickerCrop } from '../../stickers'
import { Pressable } from '../../touch/Pressable'
import gridBl from '../lobby/assets/board/grid-bl.svg'
import gridBr from '../lobby/assets/board/grid-br.svg'
import gridTl from '../lobby/assets/board/grid-tl.svg'
import gridTr from '../lobby/assets/board/grid-tr.svg'
import { DAY_STAMPS, dayKey, GRID, monthCells, WEEK_LABELS } from './calendarData'
import { useCalendar } from './calendarStore'
import styles from './Calendar.module.css'

/**
 * 달력뷰 — 큰 화면. Figma "달력뷰" (1500:11731).
 * 날마다 모은 스티커가 칸 색과 함께 붙어 있는 한 달. 작은 화면 화살표로 달을 넘기면 옆으로 넘어간다.
 * - "오늘의 이야기 확인" → 오늘의 키워드, 오른쪽 아래 동그란 버튼 → 메인 로비
 */
export function CalendarMain() {
  const go = useFlow((s) => s.go)
  const { year, month, dir } = useCalendar()
  const cells = monthCells(year, month)
  const rows = cells.length / 7
  const rowH = (GRID.height - GRID.gapY * (rows - 1)) / rows

  return (
    <div className={styles.screen} style={{ background: '#dfdfdf' }}>
      {WEEK_LABELS.map(([l, x], i) => (
        <span key={i} className={styles.week} style={{ left: x }}>
          {l}
        </span>
      ))}

      <AnimatePresence initial={false} custom={dir} mode="popLayout">
        <motion.div
          key={`${year}-${month}`}
          className={styles.monthLayer}
          custom={dir}
          variants={{
            enter: (d: number) => ({ x: d * 120, opacity: 0 }),
            center: { x: 0, opacity: 1 },
            exit: (d: number) => ({ x: d * -120, opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        >
          {/* 칸 */}
          {cells.map((c, i) => {
            const stamp = DAY_STAMPS[dayKey(c.year, c.month, c.day)]
            return (
              <div
                key={i}
                className={styles.cell}
                style={{
                  left: GRID.x + (i % 7) * GRID.stepX,
                  top: GRID.y + Math.floor(i / 7) * (rowH + GRID.gapY),
                  height: rowH,
                  background: stamp?.color ?? '#f3eff1',
                  opacity: c.outside ? 0.3 : 1,
                }}
              >
                {c.day}
              </div>
            )
          })}
          {/* 스티커 — 칸 밖으로 살짝 넘쳐도 되도록 칸 위에 따로 (Figma 그대로) */}
          {cells.map((c, i) => {
            const s = DAY_STAMPS[dayKey(c.year, c.month, c.day)]?.sticker
            if (!s) return null
            const left = GRID.x + (i % 7) * GRID.stepX + s.cx - s.w / 2
            const top = GRID.y + Math.floor(i / 7) * (rowH + GRID.gapY) + s.cy - s.h / 2
            return (
              <motion.div
                key={`s${i}`}
                className={styles.stamp}
                style={{ left, top, width: s.w, height: s.h, rotate: s.rotate ?? 0, opacity: s.opacity ?? 1 }}
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 16, delay: 0.04 * (i % 7) + 0.03 * Math.floor(i / 7) }}
              >
                <StickerCrop id={s.id} crop={s.crop} width={s.w} height={s.h} />
              </motion.div>
            )
          })}
        </motion.div>
      </AnimatePresence>

      {/* 아래 흰 흐림 (0, 618) 132 — 메인 로비와 같은 버튼 줄 */}
      <div className={styles.fade} />
      <PillButton className={styles.mainButton} onPress={() => go('keywords')}>
        오늘의 이야기 확인
      </PillButton>
      <Pressable className={styles.gridButton} aria-label="메인 로비" onPress={() => go('lobby')}>
        <img src={gridTl} alt="" style={{ left: 21.44, top: 20.44 }} />
        <img src={gridTr} alt="" style={{ left: 37.18, top: 20.44 }} />
        <img src={gridBl} alt="" style={{ left: 21.44, top: 36.18 }} />
        <img src={gridBr} alt="" style={{ left: 37.18, top: 36.18 }} />
      </Pressable>
    </div>
  )
}
