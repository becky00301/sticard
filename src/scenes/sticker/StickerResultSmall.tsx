import { motion } from 'motion/react'
import { GridBackground } from '../../components/GridBackground'
import todaysSticker from './assets/todays-sticker.svg'
import styles from './StickerResult.module.css'

/**
 * 오늘의 스티커 — 작은 화면. Figma 1500:9189.
 * "Today’s Sticker" + 오늘의 나 카드 이름 (Figma 의 "여우는 왜 자신감이 없던걸까요?" 자리)
 */
export function StickerResultSmall() {
  return (
    <div className={styles.screen}>
      <GridBackground offsetX={19.56} offsetY={40.85} />
      <motion.img
        className={styles.smallTitle}
        src={todaysSticker}
        alt="Today’s Sticker"
        draggable={false}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      />
      <motion.p className={styles.smallSub} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.4 }}>
        두려움에 떨었지만 멋지게 해낸 토끼
      </motion.p>
    </div>
  )
}
