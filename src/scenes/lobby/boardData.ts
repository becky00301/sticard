import type { CardId } from '../../cards/cards'
import type { FigmaCrop } from '../../stickers'

/**
 * Figma "본체 - 메인로비" (1500:9782, 639×750) 의 콜라주 값.
 * 위치는 모두 요소 "중심" 좌표 (design px), rotate 는 CSS 각도(시계 방향 +).
 */

export interface BoardCard {
  id: CardId
  /** 카드 흰 바탕 너비 — 큰 카드(437)를 이만큼 줄여서 쓴다 */
  width: number
  cx: number
  cy: number
  rotate: number
}

export interface BoardSticker {
  stickerId: string
  crop: FigmaCrop
  /** 회전 전 이미지 상자 크기 */
  w: number
  h: number
  cx: number
  cy: number
  rotate: number
}

export interface BoardBalloon {
  text: string
  color: string
  textColor: string
  /** 뾰족한 모서리 — 'bl' 왼쪽 아래 / 'br' 오른쪽 아래 */
  tail: 'bl' | 'br'
  w: number
  h: number
  cx: number
  cy: number
  rotate: number
  fontSize: number
  fontWeight: number
  shadow: string
}

export const BOARD_CARDS: Record<'keycap' | 'butter' | 'rabbit', BoardCard> = {
  keycap: { id: 'keycap', width: 202.61, cx: 587.32, cy: 170.01, rotate: 12.13 },
  butter: { id: 'butter', width: 243.03, cx: 314.17, cy: 405.33, rotate: -2.93 },
  rabbit: { id: 'rabbit', width: 269, cx: -13.13, cy: 231.99, rotate: 9.55 },
}

export const BOARD_STICKERS: Record<'crush' | 'dizzy' | 'oops' | 'hyped' | 'sleepy', BoardSticker> = {
  crush: {
    stickerId: 'rabbit-crush',
    crop: { tx: 0.3379, ty: 0, sx: 0.2864, sy: 0.3011 },
    w: 143.66,
    h: 201.41,
    cx: -4.71,
    cy: 667.4,
    rotate: 18.67,
  },
  dizzy: {
    stickerId: 'emotion-dizzy',
    crop: { tx: 0.3887, ty: 0.5279, sx: 0.2212, sy: 0.166 },
    w: 238.47,
    h: 238.66,
    cx: 403.45,
    cy: 708.52,
    rotate: -14.59,
  },
  oops: {
    stickerId: 'emotion-oops',
    crop: { tx: 0.6979, ty: 0.544, sx: 0.2413, sy: 0.1377 },
    w: 172.1,
    h: 130.93,
    cx: 255.51,
    cy: 40.53,
    rotate: 9.32,
  },
  hyped: {
    stickerId: 'typo-so-hyped',
    crop: { tx: 0.2638, ty: 0.0729, sx: 0.2412, sy: 0.1884 },
    w: 101.17,
    h: 79.04,
    cx: 60.22,
    cy: 642.64,
    rotate: 0,
  },
  sleepy: {
    stickerId: 'emotion-sleepy',
    crop: { tx: 0.0799, ty: 0.5399, sx: 0.1936, sy: 0.1398 },
    w: 89,
    h: 86,
    cx: 613.5,
    cy: 331,
    rotate: 0,
  },
}

const COLOR_SHADOW = '0 0 4px rgba(0, 0, 0, 0.25)'

export const BOARD_BALLOONS: Record<'bro' | 'record' | 'best' | 'sweet', BoardBalloon> = {
  bro: {
    text: '정말 멋져 Bro',
    color: '#606060',
    textColor: '#ffffff',
    tail: 'bl',
    w: 133.98,
    h: 36,
    cx: 168.51,
    cy: 180.92,
    rotate: -6.01,
    fontSize: 14.5,
    fontWeight: 600,
    shadow: COLOR_SHADOW,
  },
  record: {
    text: '11.28의 기록',
    color: '#ff4db6',
    textColor: '#ffffff',
    tail: 'bl',
    w: 133.98,
    h: 36,
    cx: 472.33,
    cy: 383.57,
    rotate: 3.51,
    fontSize: 14.5,
    fontWeight: 600,
    shadow: COLOR_SHADOW,
  },
  best: {
    text: '이날은 최고였어!',
    color: '#484aff',
    textColor: '#ffffff',
    tail: 'bl',
    w: 133.98,
    h: 36,
    cx: 543.31,
    cy: 553.24,
    rotate: -1.06,
    fontSize: 14.5,
    fontWeight: 500,
    shadow: '0 0 8px rgba(0, 0, 0, 0.4)',
  },
  sweet: {
    text: '달달한게 땡기던 날',
    color: '#ffffff',
    textColor: '#404040',
    tail: 'br',
    w: 165,
    h: 40,
    cx: 488.5,
    cy: 421,
    rotate: 0,
    fontSize: 15.5,
    fontWeight: 600,
    shadow: '0 4px 4px rgba(0, 0, 0, 0.25)',
  },
}

/** 보라 카드 (Rectangle 1954138871) */
export const BOARD_PURPLE = { w: 228, h: 240, cx: 633.47, cy: 599.24, rotate: -10.8, color: '#abacff', radius: 19 }

/** 사용자가 붙이는 요소 크기 */
export const PLACE_SIZE = {
  /** 스티커: 잘라낸 원본 픽셀 × 이 값 (Figma 본체 스티커들과 비슷한 크기) */
  stickerScale: 0.62,
  /** 카드 흰 바탕 너비 */
  cardWidth: 230,
  /** 붙일 때 살짝 기울이는 최대 각도 (콜라주 느낌) */
  tilt: { sticker: 12, card: 8, balloon: 6 },
} as const
