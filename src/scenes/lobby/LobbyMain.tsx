import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CardSlot } from '../../cards/CardSlot'
import { CARD_SIZE } from '../../cards/cards'
import { PillButton } from '../../components/PillButton'
import type { Point } from '../../device/StageContext'
import { useFlow } from '../../flow/flowStore'
import { getSticker, StickerCrop, StickerImage } from '../../stickers'
import { capturePointer } from '../../touch/capture'
import { Pressable } from '../../touch/Pressable'
import { TransformCanvas, TransformItem } from '../../touch/transform/TransformCanvas'
import eyesA from './assets/board/eyes-a.svg'
import eyesB from './assets/board/eyes-b.svg'
import gridBl from './assets/board/grid-bl.svg'
import gridBr from './assets/board/grid-br.svg'
import gridTl from './assets/board/grid-tl.svg'
import gridTr from './assets/board/grid-tr.svg'
import purpleA from './assets/board/purple-a.svg'
import purpleB from './assets/board/purple-b.svg'
import { BalloonTag } from './BalloonTag'
import { BOARD, CAMERA_LIMIT, resetCamera, screenToWorld, setCamera, useCamera, zoomAt } from './boardCamera'
import { CameraGrid } from './CameraGrid'
import {
  BOARD_BALLOONS,
  BOARD_CARDS,
  BOARD_PURPLE,
  BOARD_STICKERS,
  PLACE_SIZE,
  type BoardBalloon,
  type BoardCard,
  type BoardSticker,
} from './boardData'
import { useLobby, type PlacedItem } from './lobbyStore'
import styles from './LobbyMain.module.css'

const TAP_SLOP = 10
const DOUBLE_TAP_MS = 350

const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * 메인 로비 — 큰 화면(본체). Figma "본체 - 메인로비" (1500:9782).
 * - 작은 화면에서 스티커·카드·풍선을 고른 뒤 여기를 누르면 그 자리에 붙는다
 * - 붙인 것: 한 손가락으로 옮기기, 두 손가락을 같은 요소 위에 두면 크기·회전, 길게 눌러 × 로 지우기
 * - Figma 처럼 두 손가락으로 판 전체를 옮기고(옆·위아래) 벌려서 확대, 빈 곳 두 번 누르면 원래 보기
 */
export function LobbyMain() {
  const go = useFlow((s) => s.go)
  const armed = useLobby((s) => s.selected !== null)
  const placed = useLobby((s) => s.placed)
  const updatePlaced = useLobby((s) => s.updatePlaced)
  const removePlaced = useLobby((s) => s.removePlaced)
  /** × 지우기 버튼이 떠 있는 요소 */
  const [editing, setEditing] = useState<string | null>(null)
  const cam = useCamera()
  const board = useRef<HTMLDivElement>(null)

  /** 큰 화면에 닿아 있는 손가락들 (화면 좌표, 닿은 요소) */
  const ptrs = useRef(new Map<number, Point & { item: string | null }>())
  /** 두 손가락 판 이동·확대 중 */
  const nav = useRef<{ c0: Point; d0: number; x0: number; y0: number; z0: number } | null>(null)
  /** 마우스로 빈 곳 끌기 = 판 이동 */
  const mousePan = useRef<{ pointerId: number; start: Point; x0: number; y0: number } | null>(null)
  /** 이번 터치가 "탭" 인지 판단 */
  const touch = useRef<{ pointerId: number; start: Point; moved: boolean; multi: boolean } | null>(null)
  const lastTap = useRef<{ t: number; p: Point } | null>(null)

  const toBoard = (clientX: number, clientY: number): Point => {
    const r = board.current!.getBoundingClientRect()
    const k = r.width / BOARD.w
    return { x: (clientX - r.left) / k, y: (clientY - r.top) / k }
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('[data-board-ui]')) return
    if (e.isPrimary) {
      // 새 첫 손가락 — 놓친 pointerup 으로 남은 손가락 기록은 버린다
      ptrs.current.clear()
      nav.current = null
      mousePan.current = null
    }
    const p = toBoard(e.clientX, e.clientY)
    const item = (e.target as Element).closest<HTMLElement>('[data-transform-item]')?.dataset.transformItem ?? null
    ptrs.current.set(e.pointerId, { ...p, item })

    if (ptrs.current.size === 1) {
      touch.current = { pointerId: e.pointerId, start: p, moved: false, multi: false }
      if (e.pointerType === 'mouse' && !item) {
        mousePan.current = { pointerId: e.pointerId, start: p, x0: cam.x.get(), y0: cam.y.get() }
        capturePointer(e.currentTarget, e.pointerId)
      }
      return
    }
    if (touch.current) touch.current.multi = true
    mousePan.current = null
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()]
      // 두 손가락이 같은 요소 위면 그 요소의 크기·회전 (TransformCanvas 가 처리), 아니면 판 이동·확대
      if (!(a.item && a.item === b.item)) {
        nav.current = { c0: mid(a, b), d0: Math.max(1, dist(a, b)), x0: cam.x.get(), y0: cam.y.get(), z0: cam.zoom.get() }
      }
    }
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = ptrs.current.get(e.pointerId)
    if (!prev) return
    const p = toBoard(e.clientX, e.clientY)
    ptrs.current.set(e.pointerId, { ...p, item: prev.item })
    const t = touch.current
    if (t && t.pointerId === e.pointerId && dist(p, t.start) > TAP_SLOP) t.moved = true

    const n = nav.current
    if (n && ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()]
      const c = mid(a, b)
      const z = Math.min(CAMERA_LIMIT.maxZoom, Math.max(CAMERA_LIMIT.minZoom, (n.z0 * dist(a, b)) / n.d0))
      // 처음 두 손가락 사이에 있던 판의 점이 계속 두 손가락 사이에 오도록
      setCamera(cam, c.x - ((n.c0.x - n.x0) * z) / n.z0, c.y - ((n.c0.y - n.y0) * z) / n.z0, z)
    } else if (mousePan.current?.pointerId === e.pointerId) {
      const m = mousePan.current
      setCamera(cam, m.x0 + p.x - m.start.x, m.y0 + p.y - m.start.y, cam.zoom.get())
    }
  }

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!ptrs.current.has(e.pointerId)) return
    const p = toBoard(e.clientX, e.clientY)
    ptrs.current.delete(e.pointerId)
    if (ptrs.current.size < 2) nav.current = null
    if (mousePan.current?.pointerId === e.pointerId) mousePan.current = null
    const t = touch.current
    const isTap = e.type === 'pointerup' && !!t && t.pointerId === e.pointerId && !t.moved && !t.multi
    if (ptrs.current.size === 0) touch.current = null
    if (isTap) onTap(p, e.target as Element)
  }

  const onTap = (p: Point, target: Element) => {
    const { selected, placeSelected } = useLobby.getState()
    if (selected) {
      // 고른 것이 있으면: 누른 자리(판 좌표)에 붙이기
      setEditing(null)
      lastTap.current = null
      const w = screenToWorld(cam, p)
      placeSelected(w.x, w.y, (Math.random() * 2 - 1) * PLACE_SIZE.tilt[selected.kind])
      return
    }
    const hitItem = target.closest<HTMLElement>('[data-transform-item]')?.dataset.transformItem ?? null
    // 지우기 버튼이 떠 있는 요소 밖을 누르면 버튼을 닫는다
    if (hitItem !== editing) setEditing(null)
    // 빈 곳을 두 번 누르면 원래 보기로
    if (!hitItem) {
      const now = performance.now()
      const lt = lastTap.current
      if (lt && now - lt.t < DOUBLE_TAP_MS && dist(lt.p, p) < 30) {
        resetCamera(cam)
        lastTap.current = null
      } else {
        lastTap.current = { t: now, p }
      }
    }
  }

  // 맥: 트랙패드 두 손가락 쓸기·마우스 휠 = 판 이동, 트랙패드 벌리기(ctrl + 휠)·Safari 핀치 = 확대
  // (요소 위에서 ctrl·⌥ + 휠은 그 요소 크기·회전 — TransformCanvas 가 먼저 받아서 처리)
  useEffect(() => {
    const el = board.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest?.('[data-board-ui]')) return
      e.preventDefault()
      const unit = e.deltaMode === 1 ? 16 : 1
      const k = el.getBoundingClientRect().width / BOARD.w
      if (e.ctrlKey) {
        zoomAt(cam, toBoard(e.clientX, e.clientY), cam.zoom.get() * Math.exp(-e.deltaY * unit * 0.01))
      } else {
        setCamera(cam, cam.x.get() - (e.deltaX * unit) / k, cam.y.get() - (e.deltaY * unit) / k, cam.zoom.get())
      }
    }
    let gz: { z0: number; anchor: Point } | null = null
    const onGestureStart = (e: Event) => {
      e.preventDefault()
      const g = e as Event & { clientX?: number; clientY?: number }
      const anchor = g.clientX !== undefined ? toBoard(g.clientX, g.clientY ?? 0) : { x: BOARD.w / 2, y: BOARD.h / 2 }
      gz = { z0: cam.zoom.get(), anchor }
    }
    const onGestureChange = (e: Event) => {
      if (!gz) return
      e.preventDefault()
      zoomAt(cam, gz.anchor, gz.z0 * (e as Event & { scale: number }).scale)
    }
    const onGestureEnd = () => {
      gz = null
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    if (navigator.maxTouchPoints === 0) {
      el.addEventListener('gesturestart', onGestureStart)
      el.addEventListener('gesturechange', onGestureChange)
      el.addEventListener('gestureend', onGestureEnd)
    }
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', onGestureStart)
      el.removeEventListener('gesturechange', onGestureChange)
      el.removeEventListener('gestureend', onGestureEnd)
    }
  }, [cam])

  return (
    <div
      ref={board}
      className={styles.board}
      data-armed={armed || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      {/* 카메라를 따라 끝없이 이어지는 격자 */}
      <CameraGrid cam={cam} offsetX={19.56} offsetY={40.85} background="#dfdfdf" lineColor="#bfbfbf" />

      {/* ── 월드: 카메라가 옮기고 키우는 판 (Figma 좌표 그대로) ── */}
      <motion.div className={styles.world} style={{ x: cam.x, y: cam.y, scale: cam.zoom, originX: 0, originY: 0 }}>
        {/* Figma 콜라주 (레이어 순서 그대로) */}
        <BoardCardView card={BOARD_CARDS.keycap} />
        <BoardCardView card={BOARD_CARDS.butter} />
        <BoardStickerView s={BOARD_STICKERS.crush} />
        <BoardStickerView s={BOARD_STICKERS.dizzy} />
        <BoardStickerView s={BOARD_STICKERS.oops} />
        <PurpleCard />
        <BoardBalloonView b={BOARD_BALLOONS.best} />
        <Eyes />
        <BoardStickerView s={BOARD_STICKERS.hyped} />
        <BoardBalloonView b={BOARD_BALLOONS.sweet} />
        <BoardStickerView s={BOARD_STICKERS.sleepy} />
        <BoardCardView card={BOARD_CARDS.rabbit} />
        <BoardBalloonView b={BOARD_BALLOONS.record} />
        <BoardBalloonView b={BOARD_BALLOONS.bro} />

        {/* 사용자가 붙인 것 */}
        <TransformCanvas
          className={styles.placedCanvas}
          minScale={0.4}
          maxScale={3}
          keepInside={false}
          pinch="same-item"
          plainWheel="ignore"
          shouldBlockStart={() => ptrs.current.size > 0}
        >
          <AnimatePresence>
            {placed.map((item) => (
              <TransformItem
                key={item.key}
                id={item.key}
                initial={{ x: item.x, y: item.y, scale: item.scale, rotate: item.rotate }}
                onLongPress={() => {
                  if (!useLobby.getState().selected) setEditing(item.key)
                }}
                onChangeEnd={(t) => updatePlaced(item.key, t)}
              >
                <PlacedView
                  item={item}
                  editing={editing === item.key}
                  onDelete={() => {
                    setEditing(null)
                    removePlaced(item.key)
                  }}
                />
              </TransformItem>
            ))}
          </AnimatePresence>
        </TransformCanvas>
      </motion.div>

      {/* ── 화면에 고정: 아래쪽 흐림 (Figma 에서 이 위에 놓인 요소들은 처음 보기에서 흐림과 겹치지 않음) ── */}
      <div className={styles.fadeBlur} />
      <div className={styles.fadeWhite1} />
      <div className={styles.fadeWhite2} />

      {/* ── 버튼 ── */}
      <PillButton data-board-ui className={styles.mainButton} onPress={() => go('prequestion')}>
        오늘의 이야기 확인
      </PillButton>
      <Pressable data-board-ui className={styles.gridButton} aria-label="달력" onPress={() => go('calendar')}>
        {/* 아이콘 중심 (Figma: 버튼 바깥 기준 22.44 / 38.18, 21.44 / 37.18 → 테두리 1px 안쪽 기준으로 -1) */}
        <img src={gridTl} alt="" style={{ left: 21.44, top: 20.44 }} />
        <img src={gridTr} alt="" style={{ left: 37.18, top: 20.44 }} />
        <img src={gridBl} alt="" style={{ left: 21.44, top: 36.18 }} />
        <img src={gridBr} alt="" style={{ left: 37.18, top: 36.18 }} />
      </Pressable>
    </div>
  )
}

/** 중심 좌표 + 회전으로 놓는 공통 스타일 */
const centered = (cx: number, cy: number, w: number, h: number, rotate: number) => ({
  left: cx - w / 2,
  top: cy - h / 2,
  width: w,
  height: h,
  transform: rotate ? `rotate(${rotate}deg)` : undefined,
})

function BoardCardView({ card }: { card: BoardCard }) {
  const h = (card.width * CARD_SIZE.large.height) / CARD_SIZE.large.width
  return (
    <div className={styles.abs} style={centered(card.cx, card.cy, card.width, h, card.rotate)}>
      <CardSlot id={card.id} size="large" width={card.width} style={{ left: 0, top: 0 }} />
    </div>
  )
}

function BoardStickerView({ s }: { s: BoardSticker }) {
  return (
    <StickerCrop
      id={s.stickerId}
      crop={s.crop}
      width={s.w}
      height={s.h}
      style={{ position: 'absolute', ...centered(s.cx, s.cy, s.w, s.h, s.rotate) }}
    />
  )
}

function BoardBalloonView({ b }: { b: BoardBalloon }) {
  return (
    <BalloonTag
      className={styles.abs}
      text={b.text}
      color={b.color}
      textColor={b.textColor}
      tail={b.tail}
      width={b.w}
      height={b.h}
      fontSize={b.fontSize}
      fontWeight={b.fontWeight}
      shadow={b.shadow}
      style={centered(b.cx, b.cy, b.w, b.h, b.rotate)}
    />
  )
}

/** 오른쪽 아래 보라 카드 + 점무늬 글씨 + 검은 동그라미 */
function PurpleCard() {
  const p = BOARD_PURPLE
  return (
    <>
      <div
        className={styles.abs}
        style={{
          ...centered(p.cx, p.cy, p.w, p.h, p.rotate),
          background: p.color,
          borderRadius: p.radius,
          boxShadow: '0 4px 4px rgba(0, 0, 0, 0.25)',
        }}
      />
      <img className={styles.abs} src={purpleA} alt="" style={{ left: 596.07, top: 541, width: 81.68, height: 60.66 }} />
      <img className={styles.abs} src={purpleB} alt="" style={{ left: 558, top: 606.44, width: 190.88, height: 70.56 }} />
      <div className={styles.abs} style={{ left: 520, top: 510, width: 37, height: 37, borderRadius: '50%', background: '#212121' }} />
    </>
  )
}

/** 눈알 스티커 (벡터 두 조각, 13.71° 기울임) */
function Eyes() {
  return (
    <div className={styles.eyes}>
      <img src={eyesA} alt="" style={{ left: 405.43, top: 114.31, width: 77.46, height: 71.98, transform: 'rotate(13.71deg)' }} />
      <img src={eyesB} alt="" style={{ left: 406.36, top: 128.66, width: 29.31, height: 40.3, transform: 'rotate(13.71deg)' }} />
    </div>
  )
}

/**
 * 붙인 요소 — 누른 자리를 중심으로 톡 붙는다.
 * (위치·크기·회전은 바깥 TransformItem 이 맡고, 여기서는 가운데 맞춤과 나타남/사라짐만)
 */
function PlacedView({ item, editing, onDelete }: { item: PlacedItem; editing: boolean; onDelete: () => void }) {
  let content: ReactNode = null
  if (item.kind === 'sticker') {
    const s = getSticker(item.stickerId)
    content = s ? <StickerImage id={item.stickerId} width={s.width * PLACE_SIZE.stickerScale} /> : null
  } else if (item.kind === 'card') {
    const w = PLACE_SIZE.cardWidth
    const h = (w * CARD_SIZE.large.height) / CARD_SIZE.large.width
    content = (
      <div style={{ position: 'relative', width: w, height: h }}>
        <CardSlot id={item.cardId} size="large" width={w} style={{ left: 0, top: 0 }} />
      </div>
    )
  } else {
    content = <BalloonTag text={item.text || '…'} color={item.color} />
  }

  return (
    <motion.div
      className={styles.placed}
      style={{ x: '-50%', y: '-50%' }}
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.4, opacity: 0, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
    >
      {content}
      <AnimatePresence>
        {editing && (
          <motion.div
            className={styles.deleteWrap}
            // × 를 누를 때 아래 요소 끌기·큰 화면 붙이기로 번지지 않게
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 520, damping: 26 }}
          >
            <Pressable data-board-ui className={styles.deleteButton} aria-label="지우기" onPress={onDelete}>
              ×
            </Pressable>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
