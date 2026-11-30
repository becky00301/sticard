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
| 세 손가락 탭 → 개발 도구 | 오른쪽 아래 **DEV** 버튼, 키보드 `` ` ``, `Esc` 닫기 |

키보드 `→` 다음 화면, `←` 뒤로.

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
