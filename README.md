# Sticard — 듀얼 스크린 아이패드 프로토타입

원래는 **작은 화면(위) + 큰 화면(아래)** 두 개가 달린 전용 기기용 앱.
아이패드 한 대에 두 화면을 위아래로 쌓아 보여 주는 웹앱(PWA)으로 만든다.
홈 화면에 추가하면 주소창 없이 전체 화면 앱처럼 실행된다.

- 디자인: Figma `제디스4` → 페이지 `최종 UI 클로드 연결` (node 1483:14246)
- 스택: Vite + React + TypeScript, motion(애니메이션), zustand(상태), CSS Modules

## 실행

```bash
npm install
npm run dev          # http://localhost:5173 (같은 Wi‑Fi 의 아이패드에서는 터미널에 나오는 Network 주소로)
npm run dev:https    # 마이크·카메라 테스트용 HTTPS (아이패드에서 인증서 경고 → "방문" 허용)
npm run build        # 타입 검사 + 빌드 (dist/)
npm run ios          # 아이패드 앱(Capacitor)으로 빌드하고 Xcode 열기 — Xcode 필요
```

## 배포 링크

**https://becky00301.github.io/sticard/** — `main` 브랜치에 push 하면 GitHub Actions 가 자동으로 빌드·배포한다
(`.github/workflows/deploy.yml`, 1~2분). 저장소 Settings → Pages → Source 는 **GitHub Actions**.

## 맥에서 테스트 (마우스·트랙패드)

손가락 제스처마다 마우스 대체 조작이 있다. 마우스가 있는 기기에서만 보이는 안내·버튼이 뜬다.

| 손가락 (아이패드) | 마우스·트랙패드 (맥) |
|---|---|
| 탭 / 길게 누르기 | 클릭 / 꾹 누르고 있기 |
| 가로 목록 넘기기 | 끌어서 넘기기, 휠, 트랙패드 두 손가락 |
| 작은 화면 → 큰 화면 끌어다 놓기 | 아래로 끌기 |
| 스티커 두 손가락 확대 | 휠 / 트랙패드 핀치 |
| 스티커 두 손가락 회전 | ⌥(Option) + 휠 / 트랙패드 회전(Safari) |
| 본체 판 두 손가락 끌기 (옆·위아래로 이동) | 트랙패드 두 손가락 쓸기 / 휠, 빈 곳 끌기 |
| 본체 판 두 손가락 벌리기 (확대·축소) | 트랙패드 핀치 / `ctrl` + 휠 |
| 본체 빈 곳 두 번 탭 (원래 보기) | 빈 곳 더블클릭 |
| 세 손가락 탭 → 개발 도구 | 오른쪽 아래 **DEV** 버튼, 키보드 `` ` ``, `Esc` 닫기 |
| 손가락·펜슬 손글씨 (풍선 글씨) | 마우스로 끌어서 쓰기, 또는 클릭 후 키보드 |

키보드 `→` 다음 화면, `←` 뒤로.

## 메인 로비 — 골라서 붙이기

작은 화면(모듈)에서 요소를 누르면 골라지고, 큰 화면(본체)을 누르면 그 자리에 붙는다 (살짝 기울어져 붙음).

| 작은 화면에서 | 골랐을 때 |
|---|---|
| 스티커 누르기 | 고른 스티커가 커지고, 나머지는 흐려짐 |
| 카드 누르기 | 고른 카드는 위로, 나머지는 아래로 살짝 내려가며 흐려짐 |
| 글이 있는 풍선 누르기 | 풍선이 살짝 떠오름 |

- 같은 것을 다시 누르면 고르기 취소, 보기를 바꿔도 취소
- 붙인 것은 **끌어서 옮기기**, **두 손가락을 같은 요소 위에 두고 크기·회전** (맥: 요소 위에서 핀치·`ctrl`+휠 / ⌥+휠),
  **길게 누르면 × 버튼 → 누르면 지우기**. × 는 빈 곳을 누르면 닫힌다
- **본체는 Figma 캔버스처럼 움직인다**: 두 손가락으로 끌면 판 전체가 옆·위아래로 이동, 벌리면 확대(0.5~2.5배),
  빈 곳을 두 번 누르면 원래 보기로. 두 손가락이 같은 요소 위가 아니면(한 손가락만 요소 위여도) 판 이동이 우선.
  판을 옮긴 뒤 붙여도 누른 자리에 정확히 붙는다. 아래쪽 흐림·버튼은 화면에 고정. 로비를 나갔다 오면 원래 보기로
- 움직임 숫자: `src/scenes/lobby/lobbyMotion.ts` 의 `select`, 붙이는 크기·기울기: `boardData.ts` 의 `PLACE_SIZE`,
  카메라 한계(확대 범위·이동 범위): `boardCamera.ts` 의 `CAMERA_LIMIT`

## 손글씨 입력 (메인 로비 Balloon)

풍선 위에 **손가락이나 Apple Pencil 로 쓰면** 잉크가 보이고, 잠깐(0.9초) 멈추면 글자로 바뀌어 풍선에 이어 붙는다.
풍선을 **꾹 누르면** 키보드가 떠서 고치거나 직접 입력할 수 있다 (비어 있을 때는 짧게 눌러도 키보드).

- 구현: `src/components/HandwritingPad.tsx` (어디서나 재사용 가능), 인식: `src/lib/handwriting.ts`
- 인식 엔진: Google 손글씨 입력 엔진에 **획 좌표**만 보낸다 (이미지 아님, API 키 불필요, 한국어 지원).
  공식 문서가 있는 API 가 아니라 프로토타입용이며, **인터넷 연결이 필요**하다.
- 아이패드 설정 → Apple Pencil → 손글씨 입력(Scribble)은 꺼도 켜도 상관없다 (풍선은 앱이 직접 인식)

## 아이패드 앱으로 만들기

웹으로 만든 프로토타입을 아이패드 앱으로 만드는 방법은 크게 세 가지이고, 이 프로젝트는 **1 → 2** 순서로 간다.
화면 코드는 하나(웹)로 유지하고 포장만 바꾸는 방식이라 다시 만들 필요가 없다.

| | 방법 | 설치 | 필요한 것 | 언제 |
|---|---|---|---|---|
| 1 | **PWA** (지금) | Safari → 공유 → 홈 화면에 추가 | 배포 링크만 | 프로토타입 테스트·시연. 전체 화면, 오프라인 동작 |
| 2 | **Capacitor** (준비 완료) | Xcode 로 아이패드에 직접 설치 / TestFlight | Xcode, Apple ID (TestFlight 는 개발자 계정 연 $99) | 진짜 앱 아이콘·앱으로 배포, 상태 표시줄 숨김·세로 고정, 네이티브 기능(파일 저장 등) |
| 3 | 네이티브 재작성 (SwiftUI / React Native) | App Store | 화면 전부 다시 개발 | 제품 출시 단계. 프로토타입에는 과함 |

### 1. PWA로 설치

아이패드 Safari 에서 배포 링크 열기 → 공유 버튼 → **홈 화면에 추가**.
주소창 없이 전체 화면으로 열리고, 한 번 열면 오프라인에서도 동작한다. 새 버전은 앱을 껐다 켜면 반영된다.

### 2. Capacitor 앱으로 설치 (Xcode 필요)

웹 빌드를 iOS 앱(`ios/`) 안에 그대로 담는다. 아이패드 전용·세로 고정·상태 표시줄 숨김으로 설정되어 있다.

1. App Store 에서 **Xcode** 설치 (처음 한 번)
2. `npm run ios` — 웹 빌드 → `ios/` 에 복사 → Xcode 열림
3. Xcode: 아이패드를 케이블로 연결 → Signing & Capabilities 에서 Team 에 Apple ID 선택 → ▶ 실행
   - 무료 Apple ID 는 7일마다 다시 설치해야 한다. 오래 쓰려면 Apple Developer 계정 + TestFlight
4. 코드를 고친 뒤에는 `npm run ios:sync` 후 Xcode 에서 다시 ▶

### 시연(전시)할 때

아이패드 설정 → 손쉬운 사용 → **사용법 유도된 접근(Guided Access)** 을 켜면 앱 밖으로 못 나가게 잠글 수 있다.
설정 → 디스플레이 → 자동 잠금 **안 함** 도 함께.

## 개발 도구 (아이패드에서)

- **세 손가락으로 탭** 또는 **왼쪽 위 모서리 길게 누르기** → 개발 도구 패널
  - 아무 화면으로나 이동, 뒤로/처음으로
  - 터치 위치 표시(시연 녹화용), 화면 경계 표시, 화면 꺼짐 방지
- 주소 뒤 `#/scene-id` 로 특정 화면 바로 열기 (예: `#/touch-lab`)
- **터치 실험실**(`#/touch-lab`): 드래그·핀치·회전·스와이프·길게 누르기를 실제 기기에서 확인하는 화면

## 구조

```
src/
  device/        기기 틀 — 두 화면 배치, 아이패드 크기에 맞춰 확대/축소, iOS 기본 동작 막기
    spec.ts        화면 크기 (small 639×252, main 639×750 — Figma 프레임 그대로)
  flow/          화면 이동 (useFlow().go / back / reset), 전환 애니메이션
  scenes/        화면들
    registry.ts    전체 화면 목록 ← 새 화면은 여기에 등록
    _placeholder/  아직 구현 전 화면의 임시 표시
    touch-lab/     터치 실험실
  touch/         터치 인터랙션 도구 (아래 표)
  components/    공통 UI (격자 배경, 알약 버튼)
  styles/        디자인 토큰(색·서체), iOS 기본 스타일
  dev/           개발 도구 패널, 터치 표시
```

### 좌표 규칙

화면 코드는 **Figma 의 px 값을 그대로** 쓴다 (작은 화면 639×252, 큰 화면 639×750).
아이패드 화면에 맞추는 확대·축소는 `DeviceStage` 가 통째로 처리하므로 신경 쓰지 않아도 된다.
제스처에서 좌표가 필요하면 `useStage().clientToStage()` / `getScale()` 로 보정한다 (아래 도구들은 이미 처리됨).

### 터치 도구 (`src/touch`)

| 하고 싶은 것 | 쓰는 것 |
|---|---|
| 버튼 / 탭 / 길게 누르기 | `<Pressable onPress onLongPress>` |
| 좌우·상하 넘기기 | `useSwipe({ onSwipe })` |
| 작은 화면 → 큰 화면으로 끌어다 놓기 | `<Draggable>` + `useDropZone()` |
| 스티커 이동·확대·회전 (두 손가락) | `<TransformCanvas>` + `<TransformItem>` |
| 판 전체 이동·확대 (Figma 캔버스처럼) | 본체 카메라 `useCamera()` (`src/scenes/lobby/boardCamera.ts`) + `<TransformCanvas pinch="same-item" plainWheel="ignore">` |
| 스크롤 목록 | `className="scroll-x"` / `"scroll-y"` |

`<Draggable activation={{ axis: 'y' }}>` 처럼 두면 가로 스크롤 목록 안에서도
좌우는 스크롤, 아래로 끌면 드래그로 구분된다. `activation={{ delay: 400 }}` 은 길게 눌러 집기.

### 스티커 (`src/stickers`)

Figma 에 있는 스티커 이미지를 **그대로** 쓴다. 원본 시트 3장에서 한 장씩 잘라낸 40종.

| 묶음 | Figma 원본 | 개수 | id 예 |
|---|---|---|---|
| `emotion` | 여유롭게 배치된 12가지 감정 스티커 | 12 | `emotion-finally`, `emotion-ugh` |
| `typo` | 형광 감정 타이포 스티커 16종 | 16 | `typo-so-hyped`, `typo-nervous` |
| `rabbit` | 네온 그래픽 감정 토끼 스티커 12종 | 12 | `rabbit-lets-go`, `rabbit-whew` |

```tsx
import { StickerImage, STICKERS, type StickerDrag } from '../../stickers'
<StickerImage id="rabbit-lets-go" height={120} />   // width 나 height 하나만 주면 비율 유지
```

- 전체 목록·이름: `src/stickers/stickers.generated.ts` (터치 실험실 작은 화면에서 전부 볼 수 있다)
- 원본 시트: `design/sticker-sheets/`. 시트가 바뀌면 `python3 scripts/slice-stickers.py` 로 다시 자른다
  (픽셀은 그대로, 잘라내기만 함. 옆 스티커 조각이 모서리에 걸리면 그 부분만 투명 처리)

### 새 화면 구현하기

1. `src/scenes/<화면>/` 에 `XxxSmall.tsx`, `XxxMain.tsx` 작성
2. `src/scenes/registry.ts` 에서 해당 화면의 placeholder 를 새 컴포넌트로 교체
3. 다른 화면으로 이동: `const go = useFlow((s) => s.go); go('story-intro')`
4. 작은 화면이 따로 없는 화면은 `Small` 을 비워 두면 직전 화면의 작은 화면이 유지된다

## 아이패드 제약

- 아이패드는 진동(햅틱) 모터가 없어 진동 피드백은 불가 → 눌림 애니메이션·소리로 대신
- 마이크·카메라는 HTTPS 에서만 동작 (GitHub Pages 또는 `npm run dev:https`)
- Safari 탭으로 열면 가장자리 스와이프(뒤로 가기) 등이 끼어들 수 있으니 시연은 홈 화면 앱으로
