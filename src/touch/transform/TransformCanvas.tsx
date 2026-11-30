import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { motion, useMotionValue, type MotionValue } from 'motion/react'
import { useStage, type Point } from '../../device/StageContext'
import { cx } from '../../lib/cx'
import { useLatest } from '../useLatest'
import styles from './TransformCanvas.module.css'

/**
 * 스티커 붙이기용 캔버스.
 * - 한 손가락: 이동
 * - 두 손가락: 이동 + 확대/축소 + 회전 (두 번째 손가락은 스티커 밖 아무 데나 놓아도 됨)
 * - 탭 / 길게 누르기
 * - 만진 스티커가 맨 앞으로 온다
 * - 마우스: 끌기 = 이동, 휠·트랙패드 핀치 = 크기, ⌥ + 휠·트랙패드 회전 = 회전
 *
 * <TransformCanvas>
 *   <TransformItem id="a" initial={{ x: 100, y: 200 }} onChangeEnd={save}>…</TransformItem>
 * </TransformCanvas>
 */

export interface Transform {
  /** 캔버스 기준 왼쪽 위 (design px) */
  x: number
  y: number
  scale: number
  /** 도 단위 */
  rotate: number
}

export interface TransformItemProps {
  id: string
  initial?: Partial<Transform>
  onTap?: () => void
  onLongPress?: () => void
  longPressMs?: number
  onGestureStart?: () => void
  onChangeEnd?: (t: Transform) => void
  /** false 면 손가락으로 움직일 수 없다 */
  movable?: boolean
  className?: string
  style?: CSSProperties
  children: ReactNode
}

interface ItemEntry {
  mv: {
    x: MotionValue<number>
    y: MotionValue<number>
    scale: MotionValue<number>
    rotate: MotionValue<number>
    z: MotionValue<number>
  }
  getElement: () => HTMLElement | null
  props: RefObject<TransformItemProps>
}

interface Gesture {
  id: string
  pointers: Map<number, Point>
  base: Transform
  startC: Point
  startD: number
  lastA: number
  accA: number
  moved: boolean
  t0: number
  maxPointers: number
  longTimer: number | undefined
  longFired: boolean
}

type Register = (id: string, entry: ItemEntry) => () => void
const RegistryCtx = createContext<Register | null>(null)
const ActiveCtx = createContext<string | null>(null)

export interface TransformCanvasProps extends HTMLAttributes<HTMLDivElement> {
  minScale?: number
  maxScale?: number
  /** 스티커 중심이 캔버스 밖으로 나가지 않게 (기본 true) */
  keepInside?: boolean
}

export function TransformCanvas({
  minScale = 0.4,
  maxScale = 3,
  keepInside = true,
  className,
  children,
  ...rest
}: TransformCanvasProps) {
  const stage = useStage()
  const items = useRef(new Map<string, ItemEntry>())
  const gesture = useRef<Gesture | null>(null)
  const zTop = useRef(1)
  const canvasRef = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const limits = useLatest({ minScale, maxScale, keepInside })

  const register = useCallback<Register>((id, entry) => {
    items.current.set(id, entry)
    return () => {
      if (items.current.get(id) === entry) items.current.delete(id)
    }
  }, [])

  const rebase = (g: Gesture) => {
    const entry = items.current.get(g.id)
    if (!entry) return
    g.base = readTransform(entry)
    const pts = [...g.pointers.values()]
    g.startC = centroid(pts)
    g.startD = pts.length >= 2 ? Math.max(1, dist(pts[0], pts[1])) : 1
    g.lastA = pts.length >= 2 ? angle(pts[0], pts[1]) : 0
    g.accA = 0
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    let g = gesture.current
    if (!g) {
      const itemEl = (e.target as Element).closest<HTMLElement>('[data-transform-item]')
      const id = itemEl?.dataset.transformItem
      const entry = id ? items.current.get(id) : undefined
      if (!id || !entry || entry.props.current?.movable === false) return
      g = {
        id,
        pointers: new Map(),
        base: readTransform(entry),
        startC: { x: 0, y: 0 },
        startD: 1,
        lastA: 0,
        accA: 0,
        moved: false,
        t0: e.timeStamp,
        maxPointers: 0,
        longTimer: undefined,
        longFired: false,
      }
      gesture.current = g
      entry.mv.z.set(++zTop.current)
      setActiveId(id)
      const p = entry.props.current
      p?.onGestureStart?.()
      if (p?.onLongPress) {
        const started = g
        g.longTimer = window.setTimeout(() => {
          if (gesture.current === started && !started.moved && started.pointers.size === 1) {
            started.longFired = true
            items.current.get(started.id)?.props.current?.onLongPress?.()
          }
        }, p.longPressMs ?? 550)
      }
    } else if (g.pointers.size >= 2) {
      return
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    g.pointers.set(e.pointerId, stage.clientToStage(e.clientX, e.clientY))
    g.maxPointers = Math.max(g.maxPointers, g.pointers.size)
    rebase(g)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g || !g.pointers.has(e.pointerId)) return
    g.pointers.set(e.pointerId, stage.clientToStage(e.clientX, e.clientY))
    const entry = items.current.get(g.id)
    if (!entry) return

    const pts = [...g.pointers.values()]
    const c = centroid(pts)
    let x = g.base.x + (c.x - g.startC.x)
    let y = g.base.y + (c.y - g.startC.y)
    let scale = g.base.scale
    let rotate = g.base.rotate

    if (pts.length >= 2) {
      const { minScale: lo, maxScale: hi } = limits.current
      scale = clamp(g.base.scale * (dist(pts[0], pts[1]) / g.startD), lo, hi)
      const a = angle(pts[0], pts[1])
      g.accA += normalizeRad(a - g.lastA)
      g.lastA = a
      rotate = g.base.rotate + (g.accA * 180) / Math.PI
      g.moved = true
    } else if (Math.hypot(c.x - g.startC.x, c.y - g.startC.y) > 6) {
      g.moved = true
    }
    if (g.moved && g.longTimer !== undefined) {
      window.clearTimeout(g.longTimer)
      g.longTimer = undefined
    }

    const canvas = canvasRef.current
    const el = entry.getElement()
    if (limits.current.keepInside && canvas && el) {
      const w = el.offsetWidth
      const h = el.offsetHeight
      x = clamp(x, -w / 2, canvas.offsetWidth - w / 2)
      y = clamp(y, -h / 2, canvas.offsetHeight - h / 2)
    }

    entry.mv.x.set(x)
    entry.mv.y.set(y)
    entry.mv.scale.set(scale)
    entry.mv.rotate.set(rotate)
  }

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g || !g.pointers.has(e.pointerId)) return
    g.pointers.delete(e.pointerId)
    if (g.pointers.size > 0) {
      rebase(g)
      return
    }
    window.clearTimeout(g.longTimer)
    gesture.current = null
    setActiveId(null)
    const entry = items.current.get(g.id)
    if (!entry) return
    const p = entry.props.current
    const isTap =
      e.type === 'pointerup' && !g.moved && !g.longFired && g.maxPointers === 1 && e.timeStamp - g.t0 < 350
    if (isTap) p?.onTap?.()
    else if (g.moved) p?.onChangeEnd?.(readTransform(entry))
  }

  useEffect(
    () => () => {
      if (gesture.current) window.clearTimeout(gesture.current.longTimer)
    },
    [],
  )

  // ── 마우스·트랙패드 (맥에서 테스트할 때) ─────────────────────
  // 휠 / 트랙패드 핀치 = 크기, ⌥(Option)·Shift + 휠 = 회전, Safari 트랙패드 회전 제스처 = 회전
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const itemAt = (target: EventTarget | null) => {
      const el = (target as Element | null)?.closest?.<HTMLElement>('[data-transform-item]')
      const id = el?.dataset.transformItem
      const entry = id ? items.current.get(id) : undefined
      return id && entry && entry.props.current?.movable !== false ? { id, entry } : null
    }
    const begin = (id: string, entry: ItemEntry) => {
      entry.mv.z.set(++zTop.current)
      setActiveId(id)
    }
    const finish = (id: string) => {
      setActiveId(null)
      const entry = items.current.get(id)
      if (entry) entry.props.current?.onChangeEnd?.(readTransform(entry))
    }

    let wheel: { id: string; timer: number } | null = null
    let pinch: { id: string; base: Transform } | null = null

    const onWheel = (e: WheelEvent) => {
      if (gesture.current || pinch) return
      const hit = itemAt(e.target)
      if (!hit) return
      e.preventDefault()
      if (!wheel || wheel.id !== hit.id) {
        if (wheel) {
          window.clearTimeout(wheel.timer)
          finish(wheel.id)
        }
        begin(hit.id, hit.entry)
        wheel = { id: hit.id, timer: 0 }
      }
      const current = wheel
      window.clearTimeout(current.timer)
      current.timer = window.setTimeout(() => {
        wheel = null
        finish(current.id)
      }, 220)

      const unit = e.deltaMode === 1 ? 16 : 1
      const dx = e.deltaX * unit
      const dy = e.deltaY * unit
      const mv = hit.entry.mv
      if (e.altKey || e.shiftKey) {
        mv.rotate.set(mv.rotate.get() + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * 0.25)
      } else {
        const { minScale: lo, maxScale: hi } = limits.current
        // 트랙패드 핀치(ctrlKey)는 delta 가 작게 들어온다
        const k = e.ctrlKey ? 0.01 : 0.002
        mv.scale.set(clamp(mv.scale.get() * Math.exp(-dy * k), lo, hi))
      }
    }

    // Safari(맥) 트랙패드 핀치·회전. 아이패드에서는 손가락 핀치를 pointer 로 처리하므로 쓰지 않는다.
    const onGestureStart = (e: Event) => {
      if (gesture.current) return
      const hit = itemAt(e.target)
      if (!hit) return
      e.preventDefault()
      begin(hit.id, hit.entry)
      pinch = { id: hit.id, base: readTransform(hit.entry) }
    }
    const onGestureChange = (e: Event) => {
      if (!pinch) return
      e.preventDefault()
      const entry = items.current.get(pinch.id)
      if (!entry) return
      const g = e as Event & { scale: number; rotation: number }
      const { minScale: lo, maxScale: hi } = limits.current
      entry.mv.scale.set(clamp(pinch.base.scale * g.scale, lo, hi))
      entry.mv.rotate.set(pinch.base.rotate + g.rotation)
    }
    const onGestureEnd = (e: Event) => {
      if (!pinch) return
      e.preventDefault()
      const id = pinch.id
      pinch = null
      finish(id)
    }

    const useTrackpadGestures = navigator.maxTouchPoints === 0
    canvas.addEventListener('wheel', onWheel, { passive: false })
    if (useTrackpadGestures) {
      canvas.addEventListener('gesturestart', onGestureStart)
      canvas.addEventListener('gesturechange', onGestureChange)
      canvas.addEventListener('gestureend', onGestureEnd)
    }
    return () => {
      if (wheel) window.clearTimeout(wheel.timer)
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('gesturestart', onGestureStart)
      canvas.removeEventListener('gesturechange', onGestureChange)
      canvas.removeEventListener('gestureend', onGestureEnd)
    }
  }, [limits])

  return (
    <RegistryCtx.Provider value={register}>
      <ActiveCtx.Provider value={activeId}>
        <div
          {...rest}
          ref={canvasRef}
          className={cx(styles.canvas, className)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          {children}
        </div>
      </ActiveCtx.Provider>
    </RegistryCtx.Provider>
  )
}

export function TransformItem(props: TransformItemProps) {
  const register = useContext(RegistryCtx)
  if (!register) throw new Error('<TransformItem> 은 <TransformCanvas> 안에서만 쓸 수 있습니다')
  const active = useContext(ActiveCtx) === props.id
  const latest = useLatest(props)
  const ref = useRef<HTMLDivElement>(null)

  const x = useMotionValue(props.initial?.x ?? 0)
  const y = useMotionValue(props.initial?.y ?? 0)
  const scale = useMotionValue(props.initial?.scale ?? 1)
  const rotate = useMotionValue(props.initial?.rotate ?? 0)
  const z = useMotionValue(1)
  const mv = useMemo(() => ({ x, y, scale, rotate, z }), [x, y, scale, rotate, z])

  useEffect(
    () => register(props.id, { mv, getElement: () => ref.current, props: latest }),
    [register, props.id, mv, latest],
  )

  return (
    <motion.div
      ref={ref}
      data-transform-item={props.id}
      className={cx(styles.item, props.className)}
      style={{ ...props.style, x, y, scale, rotate, zIndex: z }}
    >
      <motion.div
        className={styles.lift}
        data-active={active || undefined}
        animate={{ scale: active ? 1.04 : 1 }}
        transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      >
        {props.children}
      </motion.div>
    </motion.div>
  )
}

function readTransform(e: ItemEntry): Transform {
  return { x: e.mv.x.get(), y: e.mv.y.get(), scale: e.mv.scale.get(), rotate: e.mv.rotate.get() }
}

function centroid(pts: Point[]): Point {
  if (pts.length === 0) return { x: 0, y: 0 }
  const sum = pts.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 })
  return { x: sum.x / pts.length, y: sum.y / pts.length }
}

function dist(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function angle(a: Point, b: Point) {
  return Math.atan2(b.y - a.y, b.x - a.x)
}

function normalizeRad(r: number) {
  while (r > Math.PI) r -= 2 * Math.PI
  while (r < -Math.PI) r += 2 * Math.PI
  return r
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}
