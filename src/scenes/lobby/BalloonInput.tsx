import { useLayoutEffect, useRef, useState } from 'react'
import { HandwritingPad } from '../../components/HandwritingPad'
import { useLobby } from './lobbyStore'
import styles from './LobbySmall.module.css'

/** 풍선 크기·글줄 높이 (design px) */
const BALLOON_W = 334
const BALLOON_H = 98
const LINE_H = 24
const MAX_LENGTH = 30

/**
 * 풍선 글씨 칸.
 * - 손가락·Apple Pencil·마우스로 풍선 위에 쓰면, 잠깐 멈췄을 때 글자로 바뀌어 이어 붙는다
 * - 그리지 않고 짧게 누르면 키보드 (고치기·직접 입력), 맥에서는 클릭 후 타이핑
 */
export function BalloonInput({ light }: { light: boolean }) {
  const text = useLobby((s) => s.balloonText)
  const setText = useLobby((s) => s.setBalloonText)
  const ref = useRef<HTMLTextAreaElement>(null)
  const [focused, setFocused] = useState(false)
  const [writing, setWriting] = useState(false)

  // 글 줄 수에 맞춰 위 여백을 바꿔 세로 가운데 정렬 (textarea 는 스스로 가운데 정렬이 안 됨)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.paddingTop = '0px'
    el.style.height = '0px'
    const lines = Math.max(1, Math.round(el.scrollHeight / LINE_H))
    el.style.height = ''
    el.style.paddingTop = `${Math.max(0, (BALLOON_H - lines * LINE_H) / 2)}px`
  }, [text])

  const append = (recognized: string) => {
    const current = useLobby.getState().balloonText
    setText((current + recognized).replace(/^\s+/, '').slice(0, MAX_LENGTH))
  }

  return (
    <>
      {!text && !focused && !writing && (
        <span className={styles.balloonText} data-light={light || undefined}>
          글씨 작성
        </span>
      )}
      <textarea
        ref={ref}
        className={styles.balloonInput}
        data-light={light || undefined}
        value={text}
        rows={1}
        maxLength={MAX_LENGTH}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="done"
        aria-label="풍선 글씨 작성"
        onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          // 줄바꿈 대신 입력 끝내기
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            e.currentTarget.blur()
          }
        }}
      />
      {/* 손글씨 칸 — 글자 칸 위에 겹쳐 둔다 */}
      <HandwritingPad
        className={styles.balloonPad}
        width={BALLOON_W}
        height={BALLOON_H}
        preContext={text}
        inkColor={light ? 'rgba(0, 0, 0, 0.75)' : 'rgba(0, 0, 0, 0.6)'}
        onText={append}
        onTap={() => {
          // 글이 있으면 풍선 고르기 (큰 화면을 누르면 붙음), 비어 있으면 키보드
          if (useLobby.getState().balloonText.trim()) useLobby.getState().toggleSelect({ kind: 'balloon' })
          else ref.current?.focus()
        }}
        onLongPress={() => ref.current?.focus()}
        onWritingChange={(w) => {
          setWriting(w)
          // 쓰기 시작하면 키보드는 닫는다
          if (w && document.activeElement === ref.current) ref.current?.blur()
        }}
      />
    </>
  )
}
