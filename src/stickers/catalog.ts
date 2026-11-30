import { STICKER_SOURCES } from './stickers.generated'
import type { Sticker, StickerPack } from './types'

/**
 * 스티커 목록 — Figma 원본 시트에서 잘라낸 이미지 그대로 사용한다.
 *   emotion : 여유롭게 배치된 12가지 감정 스티커
 *   typo    : 형광 감정 타이포 스티커 16종
 *   rabbit  : 네온 그래픽 감정 토끼 스티커 12종
 */
const urls = import.meta.glob<string>('./images/*.png', { eager: true, query: '?url', import: 'default' })

export const STICKERS: Sticker[] = STICKER_SOURCES.map((s) => ({ ...s, src: urls[`./images/${s.file}`] }))

export const PACK_LABEL: Record<StickerPack, string> = {
  emotion: '감정 스티커',
  typo: '타이포 스티커',
  rabbit: '토끼 스티커',
}

const byId = new Map(STICKERS.map((s) => [s.id, s]))

export function getSticker(id: string): Sticker | undefined {
  return byId.get(id)
}

export function stickersInPack(pack: StickerPack): Sticker[] {
  return STICKERS.filter((s) => s.pack === pack)
}

if (import.meta.env.DEV) {
  const missing = STICKERS.filter((s) => !s.src).map((s) => s.file)
  if (missing.length) console.warn('[stickers] 이미지 파일이 없습니다:', missing)
}
