# Sticard — 작업 규칙

듀얼 스크린 전용 기기(작은 화면 위 639×252 + 큰 화면 아래 639×750)를 아이패드 한 대에서 흉내 내는 PWA 프로토타입.
사용자가 화면별 인터랙션을 설명하면 그 화면을 하나씩 구현한다. 기능이 불분명하면 구현 전에 물어본다.

- Figma: file `25Lxgwh8atE09t8Cc07MMJ`, 페이지 node `1483:14246`. 각 화면의 small/main node ID 는 `src/scenes/registry.ts` 에 있다.
- 화면 코드는 Figma px 를 그대로 쓴다. 스케일은 `DeviceStage` 가 처리. Tailwind 는 쓰지 않는다 — CSS Modules + `src/styles/tokens.css` 변수.
- 터치는 반드시 `src/touch` 도구를 쓴다 (click 이벤트 금지 — 터치 지연·스케일 보정 문제). 새 제스처가 필요하면 `src/touch` 에 추가하고 `#/touch-lab` 에서 확인할 수 있게 한다.
- 사용자는 맥(마우스·트랙패드)에서도 테스트한다. 모든 제스처에 마우스 대체 조작을 둔다 (README "맥에서 테스트" 표). 마우스 전용 안내는 `mouse-only` 클래스.
- 배포: `main` push → GitHub Pages (https://becky00301.github.io/sticard/). 아이패드 앱은 Capacitor(`ios/`, `npm run ios`) — 웹 코드 하나로 PWA·앱 둘 다 만든다. `ios/` 의 Info.plist(세로 고정·상태 표시줄 숨김·아이패드 전용)를 유지할 것.
- 스티커는 새로 그리지 말고 Figma 이미지를 그대로 쓴다: `<StickerImage id="…" />` (`src/stickers`, 40종). Figma 화면에서 시트를 크롭해 쓴 자리는 해당 id 로 바꿔 끼운다. 새 시트가 생기면 `design/sticker-sheets/` 에 넣고 `scripts/slice-stickers.py` 의 PACKS 에 추가.
- 스크롤 영역에는 `scroll-x` / `scroll-y` 클래스 (body 는 touch-action: none).
- 화면 이동은 `useFlow` (`src/flow/flowStore.ts`). 새 화면 ID 는 `src/flow/sceneIds.ts` 와 `registry.ts` 양쪽에 추가.
- 확인: `npm run build` (타입 검사 포함), 브라우저 820×1180(세로 아이패드)에서 확인.
