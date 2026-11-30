import { useEffect, useRef } from 'react'
import { useStage } from '../../device/StageContext'
import { cardProgress } from './cardProgress'

/**
 * 카드 안 초록 점 격자 (Figma 1500:16454 의 점 616개).
 * 22 × 28 칸, 간격 12.333, 점 색 #00925a. 두 덩어리의 "빛"이 있어 가운데로 갈수록 점이 크고 진하다
 * (투명도 0.16 → 0.87, 지름 1.97 → 3.08). 진행률 40% 일 때 Figma 와 똑같고,
 * 진행되면 두 덩어리가 카드 가운데를 돌며 커지고 100% 에는 카드 전체가 밝아진다.
 */
const W = 277
const H = 373
const COLS = 22
const ROWS = 28
const PITCH = 12.333
const X0 = 9.2
const Y0 = 20.2
const CENTER = { x: 138.5, y: 186.5 }
/** 40% 일 때 두 빛의 중심 (카드 기준) — 카드 가운데에서의 거리 */
const BLOBS = [
  { dx: 58.5 - 138.5, dy: 106.5 - 186.5 },
  { dx: 231.2 - 138.5, dy: 279.2 - 186.5 },
]
const BASE_OP = 0.16
const RANGE_OP = 0.71
const BASE_D = 1.97
const D_PER_OP = 1.56

export function DotField({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useStage()

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    // 화면에 보이는 실제 픽셀만큼 그려서 또렷하게
    const px = Math.min(4, stage.getScale() * (window.devicePixelRatio || 1))
    c.width = Math.round(W * px)
    c.height = Math.round(H * px)

    const draw = (p: number) => {
      ctx.setTransform(px, 0, 0, px, 0, 0)
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#00925a'
      // 40% 에서 Figma 그대로 (σ 53, 회전 0)
      const sigma = 53 * (0.6 + p)
      const turn = (p - 0.4) * Math.PI * 1.6
      const cos = Math.cos(turn)
      const sin = Math.sin(turn)
      const centers = BLOBS.map((b) => ({ x: CENTER.x + b.dx * cos - b.dy * sin, y: CENTER.y + b.dx * sin + b.dy * cos }))
      const glow = Math.max(0, p - 0.8) * 2.5
      const k = 1 / (2 * sigma * sigma)
      for (let r = 0; r < ROWS; r++) {
        const y = Y0 + r * PITCH
        for (let col = 0; col < COLS; col++) {
          const x = X0 + col * PITCH
          let I = glow
          for (const m of centers) I += Math.exp(-((x - m.x) ** 2 + (y - m.y) ** 2) * k)
          I = Math.min(1, I)
          const op = BASE_OP + RANGE_OP * I
          ctx.globalAlpha = op
          ctx.beginPath()
          ctx.arc(x, y, (BASE_D + D_PER_OP * (op - BASE_OP)) / 2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    draw(cardProgress.get())
    return cardProgress.on('change', draw)
  }, [stage])

  return <canvas ref={canvas} className={className} style={{ width: W, height: H }} aria-hidden />
}
