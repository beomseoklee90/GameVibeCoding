# AGENTS.md — AI Agent Development Constitution for 〈PROTOCOL: ICARUS〉

이 프로젝트(`C:\GameVibeCoding\icarus-playable`)는 AI 에이전트와 인간 창작자(교수자/학생)가 함께 개발하는 **하드 SF 전술 수직 아레나 FPS 〈프로토콜: 이카루스〉**의 실제 실행 가능한 3D 게임 코드베이스다.

## 1. 원천 기획 문서 (Single Source of Truth)
코드를 수정하거나 기능을 확장할 때 반드시 상위 폴더의 SSOT 문서를 참조하라:
- 크리에이티브 비전: `../output/01_creative_concept.md`
- 게임 시스템 규칙 & 수치: `../output/02_game_design.md`
- 제품 요구사항(PRD) & 로드맵: `../output/03_product_spec.md`
- 기술 아키텍처 & 실증 보고서: `../output/04_architecture.md`, `../output/05_technical_validation.md`

## 2. 절대 훼손 금지 핵심 설계 불변식 (Design Invariants)
1. **점프대 금지 & 능동적 부스터 가변 하강**: 맵에 마법 같은 점프대를 넣지 마라. 오직 `Space` 도약(`15m` 고도, `-45 Fuel`), 공중 `Space` 홀드 완속 호버링(`-2.5 m/s`), `Space` 해제/`Ctrl` 스로틀 컷 급강하(`-22 m/s`, 연료 소모 0)만으로 3단 고도(`0m / 7m / 15m`)를 정복해야 한다.
2. **수평적 무기 진화 (TTK ±5% 가드레일)**: `src/data/weapons.ts` 수정 시 기본 총기(Tier 1)와 마스터 총기(Tier 3)의 기본 TTK 차이가 `±5%`를 절대 넘지 않도록 하라. 변경 후 반드시 `npm test`를 실행해 검증하라.
3. **영구 유도 치명타탄 카운터 물리**: 네메시스의 유도 미사일은 한 방 즉사(`200 DMG`)가 아닌 치명타(`110 DMG`)여야 하며, 물리 선회 각속도 한계(`72 deg/s`)와 `10.5m` 높이의 브레이커 필러(Breaker Pillar)가 유지되어 급강하로 벽에 박살 낼 수 있어야 한다.
4. **코어 하베스트(킬 드랍) 공격적 경제**: 자연 체력 회복은 `100 / 200 HP`까지만 허용한다. 적 처치 시 반드시 나노 리페어 포션(`+100 HP`, 초과분 최대 `+35` 오버실드)과 탄창(`+50%` 탄약 & `+30` 부스터 연료)을 드랍하라.

## 3. 모듈 구조 및 명령어
- `src/data/weapons.ts` — 5대 클래스 × 3티어(15종) 무기 및 특수 병기 카탈로그
- `src/physics/BoosterPhysics.ts` — 120Hz 이카루스 부스터 도약·호버링·급강하 및 AABB 지형 충돌 물리
- `src/audio/SynthAudio.ts` — Web Audio API 절차적 사운드 합성기 (외부 오디오 파일 의존성 제로)
- `src/arena/SkygridArena.ts` — 3단 고도(`0m/7m/15m`) 아레나 및 `10.5m` 브레이커 필러 절차적 3D 맵 빌더
- `src/main.ts` — 3D 렌더링(벽 투시 멀티패스 포함), 특수 병기 5종, 시냅스 AI 봇, 킬 드랍 및 HUD 루프

### 개발 및 검증 명령어
- 개발 서버 실행: `npm run dev`
- 타입스크립트 & 프로덕션 번들 빌드 검증: `npm run build`
- 물리 & 무기 TTK ±5% 밸런스 검증: `npm test`
