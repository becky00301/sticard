import { DEFAULT_SCENE, SCENE_IDS, type SceneId } from '../flow/sceneIds'
import { PlaceholderMain, PlaceholderSmall } from './_placeholder/Placeholder'
import { LobbyMain } from './lobby/LobbyMain'
import { LobbySmall } from './lobby/LobbySmall'
import { TouchLabMain, TouchLabSmall } from './touch-lab/TouchLab'
import type { SceneDef } from './types'

const placeholder = { Small: PlaceholderSmall, Main: PlaceholderMain }

/**
 * 전체 화면 목록.
 * 화면을 구현할 때는 placeholder 를 실제 컴포넌트로 바꿔 끼운다.
 *   예) { ..., Small: LobbySmall, Main: LobbyMain }
 *
 * Figma 노드 ID: 1500:* 는 최신. 1483:* 는 Figma 정리 전 ID 라 해당 화면을 만들 때 새로 찾아 바꾼다.
 */
export const SCENES: SceneDef[] = [
  // ── Sticker ─────────────────────────────────────────
  {
    id: 'lobby',
    title: '메인 로비',
    section: 'sticker',
    // 작은 화면 3종: Sticker 1500:5961 / Card 1500:17547 / Balloon 1500:18020, 토글 1500:17457
    figma: { small: '1500:5961', main: '1500:9782' },
    next: 'calendar',
    Small: LobbySmall,
    Main: LobbyMain,
  },
  {
    id: 'calendar',
    title: '달력뷰',
    section: 'sticker',
    figma: { small: '1500:6327', main: '1500:11731' },
    next: 'keywords',
    ...placeholder,
  },

  // ── Today's Keyword ─────────────────────────────────
  {
    id: 'keywords',
    title: '오늘의 키워드 정리',
    section: 'keyword',
    figma: { small: '1500:6662', main: '1500:13254' },
    next: 'keyword-detail',
    ...placeholder,
  },
  {
    id: 'keyword-detail',
    title: '오늘의 키워드 정리 – 확대',
    section: 'keyword',
    figma: { small: '1500:9485', main: '1500:13623' },
    next: 'prequestion',
    ...placeholder,
  },

  // ── Today's Episode ─────────────────────────────────
  {
    id: 'prequestion',
    title: '사전질문',
    section: 'episode',
    figma: { small: '1483:15324', main: '1483:19516' },
    next: 'prequestion-done',
    ...placeholder,
  },
  {
    id: 'prequestion-done',
    title: '사전질문 완료',
    section: 'episode',
    figma: { main: '1483:19844' },
    next: 'prequestion-done-2',
    Main: PlaceholderMain,
  },
  {
    id: 'prequestion-done-2',
    title: '사전질문 완료 (2)',
    section: 'episode',
    figma: { main: '1483:20191' },
    next: 'card-flip',
    Main: PlaceholderMain,
  },
  {
    id: 'card-flip',
    title: '카드 뒤집기',
    section: 'episode',
    figma: { small: '1483:15920', main: '1483:20523' },
    next: 'story-intro',
    ...placeholder,
  },
  {
    id: 'story-intro',
    title: '이야기 소개',
    section: 'episode',
    figma: { small: '1483:15625', main: '1483:23677' },
    next: 'story-news',
    ...placeholder,
  },
  {
    id: 'story-news',
    title: '이야기 뉴스',
    section: 'episode',
    figma: { small: '1483:16223', main: '1483:21556' },
    next: 'story-voice',
    ...placeholder,
  },
  {
    id: 'story-voice',
    title: '이야기 – 음성 답하기',
    section: 'episode',
    figma: { small: '1483:16518', main: '1483:21877' },
    next: 'sticker-making',
    ...placeholder,
  },
  {
    id: 'sticker-making',
    title: '스티커 만드는 중',
    section: 'episode',
    figma: { main: '1483:22575' },
    next: 'sticker-result',
    Main: PlaceholderMain,
  },
  {
    id: 'sticker-result',
    title: '오늘의 스티커',
    section: 'episode',
    figma: { small: '1483:16817', main: '1483:22253' },
    next: 'lobby',
    ...placeholder,
  },

  // ── 개발용 ──────────────────────────────────────────
  {
    id: 'touch-lab',
    title: '터치 실험실',
    section: 'dev',
    figma: {},
    Small: TouchLabSmall,
    Main: TouchLabMain,
  },
]

const byId = new Map(SCENES.map((s) => [s.id, s]))

if (import.meta.env.DEV) {
  const missing = SCENE_IDS.filter((id) => !byId.has(id))
  if (missing.length) console.warn('[scenes] registry 에 없는 화면:', missing)
}

export function getScene(id: SceneId): SceneDef {
  return byId.get(id) ?? byId.get(DEFAULT_SCENE)!
}

/**
 * 작은 화면에 보여 줄 씬을 찾는다.
 * 현재 씬에 Small 이 없으면 지나온 화면 중 가장 최근의 Small 을 쓰고,
 * 그것도 없으면(주소로 바로 들어온 경우) Figma 순서상 앞쪽 화면의 Small 을 쓴다.
 */
export function resolveSmallScene(history: SceneId[]): SceneDef {
  for (let i = history.length - 1; i >= 0; i--) {
    const def = getScene(history[i])
    if (def.Small) return def
  }
  const idx = SCENES.findIndex((s) => s.id === history[history.length - 1])
  for (let i = idx; i >= 0; i--) {
    if (SCENES[i].Small) return SCENES[i]
  }
  return SCENES[0]
}
