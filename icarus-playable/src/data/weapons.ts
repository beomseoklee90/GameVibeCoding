export type ClassId = 'hawkeye' | 'gravity' | 'nemesis' | 'aegis' | 'spectre';

export interface WeaponTierSpec {
  tier: 1 | 2 | 3;
  name: string;
  damage: number;
  rpm: number;
  pellets: number;
  magSize: number;
  reserveMax: number;
  spreadRad: number;
  perkSummary: string;
  hoverStabilizer?: boolean;
  diveTightSpread?: boolean;
  coreMagnet8m?: boolean;
  killHalfReload?: boolean;
  gunShield?: boolean;
}

export interface ClassSpec {
  id: ClassId;
  keyNum: number;
  displayName: string;
  specialName: string;
  specialCooldownSec: number;
  tiers: [WeaponTierSpec, WeaponTierSpec, WeaponTierSpec];
}

export const CLASSES: ClassSpec[] = [
  {
    id: 'hawkeye',
    keyNum: 1,
    displayName: '1. HAWKEYE (호크아이 · 투시 정찰)',
    specialName: '펄스 바이저 건 (6초 벽 투시)',
    specialCooldownSec: 16,
    tiers: [
      { tier: 1, name: 'MK-1 스카우트 DMR', damage: 52, rpm: 225, pellets: 1, magSize: 14, reserveMax: 56, spreadRad: 0.004, perkSummary: '기본 정밀 반자동 소총 (TTK 0.80s)' },
      { tier: 2, name: 'MK-2 에어로 DMR', damage: 52, rpm: 225, pellets: 1, magSize: 14, reserveMax: 56, spreadRad: 0.004, perkSummary: '+호버링 하강 중 공중 탄퍼짐 70% 억제', hoverStabilizer: true },
      { tier: 3, name: 'MK-3 이카루스 프라임', damage: 52, rpm: 228, pellets: 1, magSize: 16, reserveMax: 64, spreadRad: 0.003, perkSummary: '+호버링 자이로 + 8m 포션/탄창 자력 흡입 (TTK 편차 -1.3%)', hoverStabilizer: true, coreMagnet8m: true }
    ]
  },
  {
    id: 'gravity',
    keyNum: 2,
    displayName: '2. GRAVITY (그래비티 · 중력건 브리처)',
    specialName: '그래비티 매니퓰레이터 (중력건 대공 슬램)',
    specialCooldownSec: 10,
    tiers: [
      { tier: 1, name: 'SG-1 브리처 샷건', damage: 14, rpm: 110, pellets: 8, magSize: 8, reserveMax: 32, spreadRad: 0.065, perkSummary: '대구경 8펠릿 근접 산탄총 (TTK 0.55s)' },
      { tier: 2, name: 'SG-2 미티어 샷건', damage: 14, rpm: 110, pellets: 8, magSize: 8, reserveMax: 32, spreadRad: 0.065, perkSummary: '+급강하(Dive) 도중 탄착군 45% 중앙 응축', diveTightSpread: true },
      { tier: 3, name: 'SG-3 싱귤래리티', damage: 14, rpm: 112, pellets: 8, magSize: 8, reserveMax: 36, spreadRad: 0.06, perkSummary: '+급강하 탄착 응축 + 코어 자력 회수 (TTK 편차 -1.8%)', diveTightSpread: true, coreMagnet8m: true }
    ]
  },
  {
    id: 'nemesis',
    keyNum: 3,
    displayName: '3. NEMESIS (네메시스 · 영구 유도탄)',
    specialName: '헌터-킬러 유도 런처 (영구 추적 110 치명타)',
    specialCooldownSec: 12,
    tiers: [
      { tier: 1, name: 'AR-1 밴가드 라이플', damage: 26, rpm: 560, pellets: 1, magSize: 30, reserveMax: 120, spreadRad: 0.014, perkSummary: '밸런스형 표준 돌격소총 (TTK 0.75s)' },
      { tier: 2, name: 'AR-2 트래커 카빈', damage: 26, rpm: 560, pellets: 1, magSize: 30, reserveMax: 120, spreadRad: 0.011, perkSummary: '+체공 이동 사격 명중 보정', hoverStabilizer: true },
      { tier: 3, name: 'AR-3 프레데터', damage: 26, rpm: 570, pellets: 1, magSize: 30, reserveMax: 120, spreadRad: 0.011, perkSummary: '+적 처치 시 탄창 50% 즉시 자동 급탄 (TTK 편차 -1.8%)', hoverStabilizer: true, killHalfReload: true }
    ]
  },
  {
    id: 'aegis',
    keyNum: 4,
    displayName: '4. AEGIS (이지스 · 유도탄 요격 방호)',
    specialName: 'A.D.S 트로피 디스럽터 (유도탄 자동 격추 & EMP)',
    specialCooldownSec: 14,
    tiers: [
      { tier: 1, name: 'LMG-1 배스천', damage: 30, rpm: 460, pellets: 1, magSize: 55, reserveMax: 165, spreadRad: 0.018, perkSummary: '55발 대용량 제압 경기관총 (TTK 0.78s)' },
      { tier: 2, name: 'LMG-2 앵커 볼트', damage: 30, rpm: 460, pellets: 1, magSize: 55, reserveMax: 165, spreadRad: 0.008, perkSummary: '+지상 사격 시 반동·탄퍼짐 대폭 억제' },
      { tier: 3, name: 'LMG-3 시타델', damage: 30, rpm: 455, pellets: 1, magSize: 60, reserveMax: 180, spreadRad: 0.008, perkSummary: '+지상 안정화 + 사격 중 전면 방호막 (+1.1% TTK)', gunShield: true }
    ]
  },
  {
    id: 'spectre',
    keyNum: 5,
    displayName: '5. SPECTRE (스펙터 · 은신 & 급강하)',
    specialName: '광학 미채 & 공중 벡터 대시',
    specialCooldownSec: 9,
    tiers: [
      { tier: 1, name: 'SMG-1 바이퍼', damage: 19, rpm: 880, pellets: 1, magSize: 36, reserveMax: 144, spreadRad: 0.024, perkSummary: '초고연사 근접 침투 기관단총 (TTK 0.68s)' },
      { tier: 2, name: 'SMG-2 벨로시티', damage: 19, rpm: 880, pellets: 1, magSize: 36, reserveMax: 144, spreadRad: 0.014, perkSummary: '+급강하 중 탄퍼짐 제거', diveTightSpread: true },
      { tier: 3, name: 'SMG-3 팬텀 아킴보', damage: 19, rpm: 900, pellets: 1, magSize: 40, reserveMax: 160, spreadRad: 0.015, perkSummary: '+급강하 무탄퍼짐 + 처치 시 즉시 급탄 (TTK 편차 -2.2%)', diveTightSpread: true, killHalfReload: true }
    ]
  }
];
