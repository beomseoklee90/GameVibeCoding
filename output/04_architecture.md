# 04. Game Architecture & Production Scenarios — 〈PROTOCOL: ICARUS〉

> **기반 원천 문서**: `output/01_creative_concept.md`, `output/02_game_design.md`, `output/03_product_spec.md`  
> **문서 목적**: 〈프로토콜: 이카루스〉의 목표 경험(점프대 없는 이카루스 부스터 가변 하강, 6초 벽 투시 오클루전 쉐이더, 영구 추적 치명타 유도탄 물리, 킬 드랍 연쇄 경제, PvE/PvP 통합 아레나)을 **학생 학습 레퍼런스 가치**와 **Steam 상용 출시 품질** 양면에서 극대화할 수 있는 복수의 기술 제작 시나리오를 설계·비교하고 검증 과제를 도출한다.

---

## 1. 기술 요구사항 해부 및 제작 환경 판단 기준 (Technical Capability Analysis)

선행 기획을 분석한 결과, 기술 아키텍처는 단순한 3D 렌더링을 넘어 다음 **5대 핵심 엔지니어링 역량**을 충족해야 한다.

1. **가변 중력 & 비선형 3D 캐릭터 물리 제어**: `Space` 단일 입력 상태에 따라 상승 임펄스(15m 도약), 호버링 감속(`2.5m/s`), 스로틀 컷 급강하(`22m/s`) 및 착지 슬라이드를 프레임 지연 없이 전환하는 커스텀 고정 타임스텝(Fixed Timestep, 60~120Hz) 물리 루프.
2. **선회각 제한 3D 유도 투사체 & 공간 요격 쿼리**: 네메시스의 영구 유도 미사일이 표적을 무한 추적하되 최대 선회 각속도(`deg/s`) 한계를 가져 브레이커 필러(기둥) 콜라이더에 충돌 폭발하는 강체/레이캐스트 복합 시뮬레이션 및 이지스의 반경 10m 자동 요격 공간 탐색.
3. **멀티패스 커스텀 쉐이더 (Custom Render Passes)**:
   - 호크아이 6초 벽 투시: `Depth Test Greater/Always` 패스를 활용한 벽 너머 적 열상 실루엣 렌더링.
   - 스펙터 광학 미채: 프레넬(Fresnel) 기반 반투명 윤곽 왜곡 쉐이더.
4. **AI 바이브 코딩(Vibe Coding) & 교육 접근성**:
   - 바이너리 씬 파일 충돌 없이 **AI 에이전트가 100% 텍스트 코드만으로 맵·물리·무기 데이터·UI·쉐이더를 생성·수정·자동 검증**할 수 있는가?
   - 학생들의 저사양 노트북(내장 그래픽, 6~8GB RAM, 여유 디스크 10GB 내외)부터 고사양 게이밍 PC까지 어디서든 즉시 실행 가능한가?
5. **Steam 상용 패키징 & 멀티플레이 확장성**: Steamworks SDK(업적, 로비, P2P Datagram Relay / Dedicated Server) 연동 및 독립 실행형 데스크톱 바이너리(`.exe`) 배포 파이프라인.

---

## 2. 서로 다른 제작 전략을 가진 3대 기술 시나리오 설계

도구 이름만 바꾼 비교가 아니라, **제작 패러다임 자체가 완전히 다른 3가지 아키텍처 시나리오**를 설계했다.

---

### 🟦 시나리오 A: [Code-First WebGPU/Three.js + Rapier3D + Electron/Steamworks.js]
> **"100% AI 네이티브 코드 기반 경량 하이퍼 FPS & Steam 데스크톱 패키징 전략"**

- **핵심 기술 스택**:
  - **언어 & 빌드**: `TypeScript` + `Vite` (초고속 HMR 핫 리로드)
  - **3D 렌더링 & 쉐이더**: `Three.js` (WebGL2 / WebGPU 듀얼 렌더러 + GLSL/TSL 커스텀 Depth-Ignore 벽 투시 쉐이더 + Post-Processing Bloom)
  - **3D 물리 엔진**: `@dimforge/rapier3d-compat` (Rust로 작성되어 WebAssembly로 구동되는 결정론적 고속 3D 강체·캡슐 물리 엔진) 또는 경량 커스텀 Swept-AABB/Capsule 물리 코어
  - **사운드 & 에셋**: `Web Audio API` 절차적 신디사이저(외부 유료 효과음 없이 부스터 분사음, 유도탄 비프음, 총성 실시간 합성) + `glTF/GLB` 모듈형 하드 SF 메쉬 (Blender CLI/스크립트 연동)
  - **네트워킹 & Steam 배포**: `WebRTC / WebSocket` (P1 멀티플레이) + `Electron` (또는 `Tauri`) & `steamworks.js` (Steam 오버레이, 업적, Steam P2P 로비 네이티브 바인딩)
- **제작 파이프라인 특징**:
  - **에디터 GUI 의존도 0%**: 맵 지형(3단 고도 + 브레이커 필러), 무기 스탯 JSON, TTK `±5%` 자동 단위 테스트(`Vitest`), 물리 컨트롤러, HUD(HTML/CSS 하드웨어 가속)가 **모두 순수 TypeScript 텍스트 코드**로 존재한다.
  - AI 에이전트가 코드를 수정하는 즉시 0.2초 만에 화면에 반영되며, 학생들은 무거운 엔진 설치 없이 `npm install && npm run dev` 한 줄로 학습을 시작하고 `electron-builder`로 Steam 업로드용 `.exe`를 빌드한다.

---

### 🟩 시나리오 B: [Lightweight Open-Source Native Engine — Godot 4.3/4.4 + GDScript + GodotSteam]
> **"텍스트 친화적 경량 네이티브 엔진 & 내장 멀티플레이어 동기화 전략"**

- **핵심 기술 스택**:
  - **게임 엔진**: `Godot Engine 4.3 / 4.4` (실행 파일 약 130MB, MIT 완전 무료 오픈소스, 로열티 0%)
  - **언어 & 데이터**: `GDScript` (AI 코드 생성 친화도가 높은 파이썬 유사 문법) + 텍스트 기반 `.tscn` / `.tres` 리소스
  - **3D 물리 & AI**: `Jolt Physics` (Godot 4.4 통합 고성능 3D 물리) + `NavigationRegion3D` & `NavigationLink3D` (수직 부스터 점프 AI 경로 탐색)
  - **렌더링**: `Forward+` (Vulkan) 및 저사양용 `Compatibility` (OpenGL 3.3) 렌더러 + Spatial Shader (`depth_test_disabled` 벽 투시 패스)
  - **네트워킹 & Steam 배포**: Godot 내장 `ENetMultiplayerPeer` (로컬/데디케이티드 서버) ↔ `SteamMultiplayerPeer` / `GodotSteam` GDExtension (포트포워딩 없는 Steam Datagram Relay P2P 매치메이킹)
- **제작 파이프라인 특징**:
  - 비주얼 레벨 에디터(CSGBox3D 그레이박싱)와 AI의 텍스트 스크립트 생성을 균형 있게 결합한다.
  - Steam 인디 히트작(*Brotato, Buckshot Roulette, Halls of Torment* 등)으로 상업적 안정성이 검증되었으며, 네이티브 C++ 코어 덕분에 중규모 3D 씬에서도 메모리 점유율(약 500MB~1GB)이 매우 낮다.

---

### 🟧 시나리오 C: [AAA Industry Standard — Unity 6 (URP) + Netcode for Entities / NGO + Unity MCP]
> **"상용 멀티플레이 템플릿 및 대형 에셋 생태계 활용 정통파 전략"**

- **핵심 기술 스택**:
  - **게임 엔진**: `Unity 6 (6000.0 LTS)` + `Universal Render Pipeline (URP)`
  - **언어 & 아키텍처**: `C#` (.NET) + `ScriptableObject` 무기 모듈 아키텍처
  - **렌더링 & VFX**: URP `Render Objects` Renderer Feature (스텐실/뎁스 오버라이드 기반 무코딩 6초 벽 투시 구현) + `VFX Graph` 플라즈마 부스터 파티클
  - **네트워킹 & AI**: Unity 6 `Competitive Action Multiplayer Template` (`Netcode for Entities` / `Netcode for GameObjects` 서버 권한 예측·지연 보상 내장) + `NavMeshLinks`
  - **AI 자동화 연동**: `Unity MCP Server` (에디터 씬 오브젝트 배치 및 Play Mode 제어 브리지) + `Facepunch.Steamworks`
- **제작 파이프라인 특징**:
  - 상용 경쟁 FPS에 필요한 서버 권한 지연 보상(Lag Compensation, 히트스캔 되감기 판정)과 하이엔드 하드 SF 그래픽 파이프라인이 공식 패키지로 준비되어 있다.
  - 단, 에디터 및 템플릿 설치에만 **15GB~20GB 이상의 여유 디스크 공간과 최소 8GB~권장 16GB RAM**이 요구되며, C# 도메인 리로드 시간과 바이너리/YAML 프리팹 복잡도로 인해 저사양 환경에서는 AI 반복 이터레이션 속도가 급감한다.

---

## 3. 인간 창작자 vs AI 에이전트 역할 분담 매트릭스 (Human-AI Division of Labor)

| 제작 영역 | 🤖 AI 에이전트 & 자동화 위임 범위 (80~85%) | 🧑‍🎨 인간 창작자(교수자/학생/디렉터) 핵심 역할 (15~20%) |
| :--- | :--- | :--- |
| **코어 물리 & 특수 병기 코드** | 부스터 상태 머신, 가변 중력 수식, 유도 미사일 선회 벡터 연산, 중력건 슬램, 킬 드랍 스폰 코드 전체 작성 | 실제 마우스로 도약·호버링·급강하를 조작하며 **"손맛(Game Feel)"과 체공 속도감 최종 승인** |
| **밸런스 & TTK 불변식 관리** | 5클래스 × 3티어 무기 JSON/리소스 생성 및 **TTK `±5%` 위반 자동 검증 CLI 테스트** 실행 | 6:4 소프트 상성이 실제 교전에서 재미있게 느껴지는지 플레이테스트 피드백 반영 |
| **3D 맵 & 하드 SF 에셋** | 절차적 3단 고도 아레나 지오메트리 코드 생성, Blender Python 스크립트 기반 하드 SF 모듈 프롭/총기 블록아웃 생성 | 주요 랜드마크 시야각(Sightline) 및 브레이커 필러 위치의 전술적 재미 검수 |
| **사운드 & VFX** | 절차적 WebAudio/신디사이저 사운드 파라미터 합성, 벽 투시/광학 은신 쉐이더 코드 작성 | 호버링음 vs 급강하음의 청각적 변별력 및 피격 타격감 최종 조율 |
| **빌드 & Steam 패키징** | 자동 빌드 스크립트, 봇 매치 시뮬레이션 회귀 테스트, Steamworks API 래퍼 연동 | Steam 상점 페이지 캡처, 트레일러 명장면 연출 및 출시 의사결정 |

---

## 4. 3대 기술 시나리오 다차원 비교 분석

| 평가 기준 | 🟦 시나리오 A: WebGPU/Three.js + Rapier + Electron | 🟩 시나리오 B: Godot 4.4 + Jolt + GodotSteam | 🟧 시나리오 C: Unity 6 (URP) + Netcode + MCP |
| :--- | :--- | :--- | :--- |
| **AI 바이브 코딩 자동화율** | **최상 (95%+)** — 씬·UI·물리·쉐이더·테스트 전부 순수 TS 코드 | **상 (80%)** — GDScript & 텍스트 `.tscn` 우수 (일부 에디터 조작 필요) | **중 (60%)** — C# 코드는 우수하나 URP/프리팹 설정에 MCP·GUI 의존 큼 |
| **하드웨어/디스크 요구사양** | **초경량** (~350MB 디스크, 4GB+ RAM, 내장 GPU 60FPS 구동) | **경량** (~500MB 디스크, 4~8GB RAM, 내장 GPU 호환 우수) | **중~고** (**15~20GB+ 디스크**, **16GB RAM 권장**, 전용 GPU 권장) |
| **학생 학습 레퍼런스 가치** | **최상** — 엔진 블랙박스 없이 3D 벡터·물리·쉐이더 원리를 직관적 학습 + 클릭 즉시 실행 | **최상** — 무료 오픈소스 정통 게임 엔진 구조 학습에 최적 | **상** — 국내외 대형 게임사 취업 포트폴리오 표준 |
| **Steam 상용 출시 & 그래픽 상한** | **중상** — 스타일리시/클린 하드 SF에 강점, 초대형 오픈월드엔 불리하나 아레나 FPS엔 충분 (`steamworks.js`) | **상** — 인디~AA급 하드 SF 그래픽 및 검증된 `SteamMultiplayerPeer` | **최상** — AAA급 PBR 그래픽 및 e스포츠급 서버 권한 넷코드 템플릿 |
| **라이선스 & 비용** | **완전 무료 (MIT/Apache)** | **완전 무료 (MIT, 로열티 0%)** | 매출 $200k 이하 무료(Personal), 초과 시 구독 라이선스 |
| **통합 난이도 & 유지보수성** | 단일 `package.json`으로 의존성 완벽 고정, Git 충돌 제로 | 단일 실행 파일 엔진으로 버전 관리 깔끔 | 패키지 버전·에디터 캐시 관리 부담 큼 |

---

## 5. 잠정 추천 아키텍처 및 하이브리드 전략 (Architect's Recommendation)

### 🏆 잠정 1순위 추천: **시나리오 A (TypeScript + Three.js + Rapier3D/Custom Physics + Vite/Electron)** 로 P0 버티컬 슬라이스 즉시 구축 ➔ 필요 시 시나리오 B(Godot 4) 병행/확장

1. **현실적 환경 및 교육 목적과의 완벽한 부합**:
   - 사전 환경 점검 결과, 현재 호스트 개발 머신은 **Node.js (v24.21.0), npm (11.19.0), Git이 이미 완벽히 설치**되어 있는 반면, **C 드라이브 여유 공간이 약 12.9GB, 시스템 가용 RAM이 약 6GB(Ryzen 5 3500U / Vega 8 내장 그래픽)** 수준이며 Unity/Godot/Unreal/.NET SDK는 설치되어 있지 않다.
   - 이 환경에서 15~20GB 디스크와 16GB RAM을 요구하는 **시나리오 C(Unity 6)**를 강행하면 디스크 포화와 메모리 스왑으로 정상적인 개발이 불가능하다.
   - 반면 **시나리오 A**는 **추가 대형 프로그램 설치 없이 현재 설치된 Node.js만으로 즉시 100% 작동하는 3D 수직 아레나 FPS 프로젝트를 구축**할 수 있으며, 학생들 역시 어떤 저사양 노트북에서도 브라우저나 경량 데스크톱 앱으로 60+ FPS 플레이와 코드 실습이 가능하다!
2. **Steam 1위 게임성 검증 속도 극대화**:
   - Steam 탑셀러 인디 FPS(*ULTRAKILL, SUPERHOT, Krunker, Devil Daggers* 등)의 핵심 성공 요인은 무거운 텍스처 용량이 아니라 **칼 같은 60~120FPS 프레임, 즉각적인 물리 조작감(부스터 도약 & 급강하), 선명한 색채 가독성, 그리고 독창적인 메커니즘(유도탄 기둥 파훼 & 킬 드랍 연쇄)**이다.
   - 시나리오 A는 Three.js의 커스텀 쉐이더/머티리얼과 물리 루프를 통해 **6초 벽 투시, 중력건 대공 슬램, 영구 추적 치명타 유도탄, 킬 드랍 포션·탄창 루프, 시냅스 AI 봇 데스매치**를 지금 당장 코드로 완벽히 구현하고 플레이할 수 있다.

*(※ 주의: 본 추천은 아키텍트의 잠정 결론이며, 다음 단계인 **05. Technical Validator**의 실제 환경 실증 실험 결과에 따라 최종 확정한다.)*

---

## 6. 후속 Technical Validator(@05_Technical_Validator.md)를 위한 핵심 실증 과제

문서상의 주장이 아니라 실제 호스트 머신(`C:\GameVibeCoding\validation\`)에서 코드로 실행하여 증명해야 할 **4대 기술 검증 과제**를 인계한다.

1. **[검증 과제 1 — 호스트 환경 & 디스크/메모리 적합성 실측]**: 현재 Windows 11 / Ryzen 5 3500U (6GB RAM, 12.9GB 여유 공간) 환경에서 시나리오 A, B, C 각각의 실제 구동 가능 여부와 병목 지점을 실측 데이터로 판정할 것.
2. **[검증 과제 2 — 이카루스 부스터 물리 & 영구 유도 미사일 기둥 충돌 시뮬레이션 실증]**: 120Hz/60Hz 고정 타임스텝 3D 공간에서 `부스터 도약(15m) ➔ 완속 호버링(2.5m/s) ➔ 스로틀 컷 급강하(22m/s)` 물리 수식이 설계대로 작동하는지, 그리고 **선회 각속도가 제한된 영구 유도 미사일이 브레이커 필러(기둥 AABB/캡슐) 뒤로 급강하하는 플레이어를 쫓다가 기둥에 정확히 충돌 폭파되는지** 실제 시뮬레이션 스크립트를 실행해 수치로 증명할 것.
3. **[검증 과제 3 — TTK ±5% 불변식 자동 검증 파이프라인 실증]**: 5클래스 × 3티어(총 15종) 무기 스탯 데이터를 입력받아 Tier 1과 Tier 2/3 사이의 이론상 TTK 편차가 `±5%` 이내임을 자동으로 검증하는 테스트 스크립트가 정상 작동하는지 검증할 것.
4. **[검증 과제 4 — Three.js 벽 투시(Depth-Test Ignore) 렌더링 & WebAudio 절차적 사운드 통합 가능성 확인]**: 외부 상용 에셋 없이도 호크아이 6초 벽 투시 머티리얼(`depthTest: false` 멀티패스 렌더링)과 부스터 스로틀 사운드 합성이 단일 파이프라인에서 충돌 없이 동작하는지 검증할 것.

---

## 7. 조사 출처 및 기술 레퍼런스 (References)
- **Three.js WebGL/WebGPU & Custom Depth Rendering**: Three.js Official Documentation (`Material.depthTest`, `renderOrder`, `WebGPURenderer` fallback architecture).
- **Rapier3D Deterministic Physics**: Dimforge Rapier Official Docs (`@dimforge/rapier3d-compat`, Wasm 3D kinematic/dynamic character controller).
- **Steam Desktop Packaging for JS/TS Games**: `steamworks.js` (Rust napi-rs bindings for Valve Steamworks SDK v1.58~1.62 with Electron/Tauri).
- **Godot 4 Multiplayer & Steam**: Godot 4.3/4.4 Docs (`MultiplayerPeer`, `ENetMultiplayerPeer`) & `GodotSteam` / `SteamMultiplayerPeer` GDExtension specs.
- **Unity 6 Competitive FPS Specs**: Unity 6000.0 LTS System Requirements & Competitive Action Multiplayer Template (`Netcode for Entities` disk/RAM footprint).
