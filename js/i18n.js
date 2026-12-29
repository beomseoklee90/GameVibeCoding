// Shooting Gun Vibe — Complete Tri-Lingual Localization Engine (EN Default, KO, JA)
// - 100% Custom Hand-Crafted Inline SVG Flag Icons (Public-domain geometric flags, zero external image assets, crisp on Windows/macOS/iOS/Android!)
// - Covers Start Screen, Map & AI Selectors, Tactical Briefing, Live HUD, Touch Triggers, Killfeed/Announcer, Victory Screen, Cookie Banner & Legal Modal.

export const DEFAULT_LANG = 'en';
export const SUPPORTED_LANGS = ['en', 'ko', 'ja'];
const LANG_STORAGE_KEY = 'shootinggunvibe_lang_v1';

// Hand-crafted crisp 24x16 geometric SVG flags (royalty-free & OS-independent, since Windows browsers often render emoji flags as two-letter codes!)
export const FLAG_SVGS = {
  // United States Flag (ENG)
  en: `<svg class="flag-svg" viewBox="0 0 24 16" width="21" height="14" aria-hidden="true">
    <rect width="24" height="16" rx="2" fill="#ffffff"/>
    <path d="M0 0h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.47h24V16H0z" fill="#d92534"/>
    <rect width="10.4" height="8.62" rx="1" fill="#1e3a8a"/>
    <g fill="#ffffff">
      <circle cx="2.1" cy="1.8" r="0.55"/><circle cx="5.2" cy="1.8" r="0.55"/><circle cx="8.3" cy="1.8" r="0.55"/>
      <circle cx="3.65" cy="3.1" r="0.55"/><circle cx="6.75" cy="3.1" r="0.55"/>
      <circle cx="2.1" cy="4.4" r="0.55"/><circle cx="5.2" cy="4.4" r="0.55"/><circle cx="8.3" cy="4.4" r="0.55"/>
      <circle cx="3.65" cy="5.7" r="0.55"/><circle cx="6.75" cy="5.7" r="0.55"/>
      <circle cx="2.1" cy="7.0" r="0.55"/><circle cx="5.2" cy="7.0" r="0.55"/><circle cx="8.3" cy="7.0" r="0.55"/>
    </g>
  </svg>`,

  // South Korea Taegeukgi Flag (KOR)
  ko: `<svg class="flag-svg" viewBox="0 0 24 16" width="21" height="14" aria-hidden="true">
    <rect width="24" height="16" rx="2" fill="#ffffff"/>
    <circle cx="12" cy="8" r="3.8" fill="#cd2e3a"/>
    <path d="M8.71 6.1A3.8 3.8 0 0 0 15.29 9.9A1.9 1.9 0 0 1 12 8A1.9 1.9 0 0 0 8.71 6.1Z" fill="#0047a0"/>
    <g stroke="#111827" stroke-width="0.85" stroke-linecap="round">
      <line x1="5.2" y1="4.7" x2="7.0" y2="2.5"/><line x1="6.1" y1="5.4" x2="7.9" y2="3.2"/>
      <line x1="17.0" y1="2.5" x2="18.8" y2="4.7"/><line x1="16.1" y1="3.2" x2="17.9" y2="5.4"/>
      <line x1="5.2" y1="11.3" x2="7.0" y2="13.5"/><line x1="6.1" y1="10.6" x2="7.9" y2="12.8"/>
      <line x1="17.0" y1="13.5" x2="18.8" y2="11.3"/><line x1="16.1" y1="12.8" x2="17.9" y2="10.6"/>
    </g>
  </svg>`,

  // Japan Nisshoki Flag (JA)
  ja: `<svg class="flag-svg" viewBox="0 0 24 16" width="21" height="14" aria-hidden="true">
    <rect width="24" height="16" rx="2" fill="#ffffff"/>
    <circle cx="12" cy="8" r="4.3" fill="#bc002d"/>
  </svg>`,
};

export const I18N = {
  // ==========================================================================
  // 1. ENGLISH (DEFAULT)
  // ==========================================================================
  en: {
    htmlLang: 'en',
    pageTitle: 'Shooting Gun Vibe — 2D Tactical Arena Shooter',
    metaDesc: 'Shooting Gun Vibe — Hyper-vertical 4v4 Territory Conquest & Arcade 2D Arena Shooter',
    langLabel: 'LANGUAGE',

    // HUD & Controls
    hudVitality: 'VITALITY',
    hudShield: 'AEGIS SHIELD',
    hudThrust: 'RETRO-THRUST',
    hudAltitude: 'ALTITUDE',
    hudBlueTerritory: 'BLUE TERRITORY',
    hudRanking: 'RANKING',
    hudBlue: 'BLUE',
    hudRed: 'RED',
    hudAmmo: 'AMMO',
    hudInf: '∞ INF',
    hudAmmoUnit: '',
    hudFullscreenEnter: 'FULLSCREEN [F]',
    hudFullscreenExit: 'WINDOWED [F]',
    hudSfxOn: 'SFX: ON',
    hudSfxOff: 'SFX: OFF',
    hudMenu: 'MENU',
    hudTerminalVel: 'TERMINAL VELOCITY!',

    // Touch Overlay & Orientation Toast
    toastLandscape: 'Best experienced in Landscape & Fullscreen mode',
    toastFullscreenBtn: 'Fullscreen',
    touchMoveHint: 'MOVE / JUMP',
    touchAimHint: '360° AIM & FIRE',
    touchBoostMain: 'BOOST',
    touchBoostSub: 'RETRO',
    touchHighJumpMain: 'HI-JUMP',
    touchHighJumpSub: 'LEAP',
    touchAmmoSuffix: 'AMMO',

    // Scoreboard Mini
    sbSquadHeader: 'SQUAD // CONQUEST',
    sbFfaHeader: 'RANK // GLADIATOR',
    sbBlueAllies: '▲ BLUE ALLIES',
    sbRedEnemies: '◆ RED ENEMIES',
    sbSectorsUnit: 'SECTORS',
    sbYou: 'YOU',

    // Weapons
    weapons: [
      'Pulse Rifle',
      'Scatter Blaster',
      'Multi-Rocket',
      'Arc Lightning',
      'Homing Nova',
      'Hyper-Canon',
    ],

    // Maps
    maps: {
      conquest: {
        shortLabel: 'MODE: 4v4 CONQUEST',
        subTitle: '4v4 Team Territory Conquest (10m Outpost War)',
        gimmick:
          '4400×3400 6-Tier Arena · Hold 7 Outposts for 10s to Fortify (Leave = 0s Reset) · Enemy ◆ Marker + Friendly Fire ON',
        desc: '4400×3400 Grand Arena · Hold 7 Outposts for 10s · Stealth Reeds & Neon Spike Traps · Most Sectors at 10:00 Wins!',
      },
      trinity: {
        shortLabel: 'MAP 02: TRINITY FFA',
        subTitle: 'Trinity Crossroads (Spear vs Shield FFA)',
        gimmick:
          'Open-Ceiling Center Escape · ◀ Left [Ultimate HYPER-CANON] vs Right [30s Invincible Core] ▶',
        desc: 'Open Center Escape Shaft · Stealth Reeds & Ceiling Spikes · ◀ Left [HYPER-CANON] vs Right [30s Invincible Core] ▶',
      },
      coliseum: {
        shortLabel: 'MAP 03: COLISEUM FFA',
        subTitle: '5-Tier Vertical Coliseum (Classic FFA)',
        gimmick: 'Open 5-Tier High-Altitude Combat · Center 3F Unique 1-of-1 ARC Cannon Scramble',
        desc: 'Classic 5-Tier Open Arena · Stealth Reeds & Wall Spikes · Center 3F Unique 1-of-1 ARC Scramble',
      },
    },

    // Difficulty Presets
    difficulties: {
      easy: {
        name: 'EASY',
        sub: 'Rookie · Arcade',
        announce: 'EASY (ROOKIE)',
        desc: 'Bot Aim Lag 0.40s · Spread ±14° · Bot DMG 55% (Relaxed territory capture & high-octane action)',
      },
      normal: {
        name: 'NORMAL',
        sub: 'Standard · Best',
        announce: 'NORMAL (STANDARD)',
        desc: 'Bot Aim Lag 0.33s · Spread ±10.5° · Bot DMG 78% (Balanced 4v4 tactical combat · Recommended)',
      },
      hard: {
        name: 'HARD',
        sub: 'Veteran · Arena',
        announce: 'HARD (VETERAN)',
        desc: 'Bot Aim Lag 0.27s · Spread ±9° · Aggressive outpost pushes · Bot DMG 100%',
      },
      nightmare: {
        name: 'NIGHTMARE',
        sub: 'Pro Bot · Brutal',
        announce: 'NIGHTMARE (PRO)',
        desc: 'Bot Aim Lag 0.25s · Spread ±7.5° · Relentless territory war · Bot DMG 115%',
      },
    },

    // Start / Briefing Overlay
    heroEdition: 'TACTICAL VERTICAL ARENA SHOOTER // EDITION 3.0 CONQUEST',
    heroSubtitle: 'Explosive Arcade Gunplay × 4v4 Vertical Outpost Conquest & Hyper Arena Shooter',
    metric1Num: '7 BASES',
    metric1Lbl: '10s CAPTURE',
    metric2Num: '10:00',
    metric2Lbl: 'TIME LIMIT',
    metric3Num: '4 vs 4',
    metric3Lbl: 'BLUE vs RED',
    mapPanelTitle: 'ARENA MODE & MAP SELECT',
    diffPanelTitle: 'AI BOT DIFFICULTY',

    gimmickHeading: 'TACTICAL GIMMICKS // OUTPOSTS · STEALTH REEDS · NEON SPIKES',
    gimmickBullet1:
      '<strong>10s Outpost Capture &amp; 10-Min Territory Victory:</strong> Stay inside any Sector (<code>A~G</code>) for <strong>10.0s</strong> to fortify barriers &amp; supply pads; vacating early resets progress to <strong>0.0s</strong>. The team holding more Sectors when the 10:00 clock expires wins!',
    gimmickBullet2:
      '<strong>Stealth Field (Digital Reeds) &amp; Neon Spikes:</strong> Entering a <code>STEALTH FIELD</code> cloaks you semi-transparently and hides you completely from enemy AI (firing or taking damage reveals you for <strong>1.5s</strong>; AI fires 1~2 check shots at your last seen spot). Wall/ceiling <strong>Neon Spikes</strong> deal 18 fixed damage + bounce knockback (0.4s i-frame) and award <code>⚡ SPIKED!</code> knockback kills!',

    arsenalHeading: 'ARSENAL // WEAPONS & CONTROLS',
    w1Brief: '<span class="w-tag w1">01 PULSE RIFLE</span> Rapid-fire heavy MG + brass shell ejection',
    w2Brief: '<span class="w-tag w2">02 SCATTER</span> 8-pellet close burst shotgun + ring-out knockback',
    w3Brief: '<span class="w-tag w3">03 TRI-ROCKET</span> Heavy armor-shredding bazooka (1 hit: 0% armor + -20% HP) + rocket jump',
    w4Brief: '<span class="w-tag w4">04 ARC CANNON ★1x</span> 1-of-1 unique lightning gun (drops on death)',
    w5Brief: '<span class="w-tag w5">05 NOVA CORE</span> Auto-homing enemy seeker + wide blast',
    w6Brief: '<span class="w-tag w6">06 HYPER-CANON ★ULT</span> 1-of-1 ultimate · <strong>Pierces &amp; shatters 30s Invincible Shield!</strong>',
    controlsPc:
      '<strong>PC:</strong> <code>A/D</code> Move · <code>W/Space</code> Jump · <code>E/Q</code> Hi-Jump · <code>Shift/R-Click</code> Retro-Boost · <code>1~6/Wheel</code> Weapon · <code>F</code> Fullscreen',
    controlsMobile:
      '<strong>MOBILE:</strong> Left Stick Move/Jump · Right 360° Aim/Auto-Fire + Boost / Hi-Jump / Weapon Swap Triggers',

    btnRestart: 'RESET MATCH',
    btnStartFs: 'LAUNCH FULLSCREEN',
    btnResumeFs: 'RESUME FULLSCREEN',
    btnStart: 'START MATCH',
    btnResume: 'RESUME MATCH',

    // Victory Modal
    vicEdition: 'TOURNAMENT FINAL STANDINGS',
    btnVicFsEnter: 'FULLSCREEN [F]',
    btnVicFsExit: 'WINDOWED [F]',
    btnPlayAgain: 'PLAY AGAIN (REMATCH)',
    vicConquestWin: 'VICTORY // BLUE TEAM CONQUEST!',
    vicConquestLose: 'DEFEAT // RED TEAM DOMINATED',
    vicConquestDraw: 'DRAW // FRONTLINE STALEMATE',
    vicFfaWin: 'VICTORY // ARENA CHAMPION!',
    vicFfaBotWin: (name) => `${name} CLAIMS THE CROWN`,
    vicConquestSub: (b, r, n, tie) =>
      `10:00 Time Expired — BLUE ${b} Sectors vs RED ${r} Sectors (Neutral ${n})${tie}`,
    vicTieHold: (bh, rh) => ` · Tie-breaker Hold Time (${bh}s vs ${rh}s)`,
    vicTieKills: (bk, rk) => ` · Tie-breaker Team Kills (${bk}K vs ${rk}K)`,
    vicFfaSub: (limit, clock) => `Final Score — ${limit}-Frag Tournament Finished (${clock})`,
    thTeam: 'TEAM',
    thRank: 'RANK',
    thGladiator: 'PLAYER',
    thCaptures: 'CAPTURES',
    thKills: 'KILLS',
    thDeaths: 'DEATHS',
    thTeamkills: 'TEAMKILLS',
    thKd: 'K/D',
    thRingOut: 'RING-OUT',
    youPlayerRow: '★ YOU (PLAYER)',

    // Live Banners & Announcer
    engageAnnounce: 'SHOOTING GUN VIBE // ENGAGE!',
    resetAnnounce: 'ARENA RESET // FIGHT!',
    rematchAnnounce: 'NEW TOURNAMENT // FIGHT!',
    deployingIn: (sec) => `DEPLOYING IN ${sec}s...`,
    capContested: (id, name) => `⚔️ [${id}] ${name} CONTESTED! CLEAR ENEMIES!`,
    capFortified: (id, name) => `🛡️ [${id}] ${name} FORTIFIED (+HP/+ARMOR GARRISON)`,
    capProgress: (id, name, cur, max) => `🚩 CAPTURING [${id}] ${name} // ${cur}s / ${max}s (STAY INSIDE!)`,
    invSelf: (sec) => `🛡️ AEGIS INVINCIBLE // ${sec}s (NORMAL DMG 0)`,
    invEnemyHyper: (name, sec) => `☄️ FIRE HYPER-CANON TO SHATTER ${name}'S SHIELD (${sec}s)!`,
    invEnemyWarn: (name, sec) => `⚠️ ${name} INVINCIBLE (${sec}s) — GET ◀ HYPER-CANON!`,
    min60Warn: '⏱️ 60 SECONDS REMAINING! HOLD TERRITORIES!',
    sec10Warn: '⏱️ FINAL 10 SECONDS!!',

    // Legal Footer & Cookie Banner
    copyrightFull: '© 2026 <strong>Shooting Gun Vibe</strong>. All Rights Reserved. · <strong>AI-Assisted Game</strong> (Built with AI Coding Assistance · 100% Procedural Canvas &amp; Synth Audio)',
    copyrightShort: '© 2026 Shooting Gun Vibe. All Rights Reserved. · AI-Assisted Game',
    linkPrivacy: 'Privacy Policy',
    linkCookies: 'Cookie Policy & Settings',
    linkCookiesShort: 'Cookie Settings',
    linkCopyright: 'Copyright & AI Notice',
    linkCopyrightShort: 'Copyright & AI',

    cookieBadge: 'COOKIE & PRIVACY',
    cookieBannerMsg:
      'We use cookies for anonymous gameplay analytics (Google Analytics) to improve performance and prepare for future service support (such as ads). Choose your preference below.',
    cookieBtnCustomize: 'Settings & Policy',
    cookieBtnEssential: 'Essential Only',
    cookieBtnAccept: 'Accept All',

    // Legal Modal
    legalEdition: 'LEGAL, AI DISCLOSURE & PRIVACY COMPLIANCE',
    legalModalTitle: 'Privacy Policy · Cookie Preferences · Copyright & AI Disclosure',
    legalTabPrivacy: 'Privacy Policy',
    legalTabCookies: 'Cookie Policy & Settings',
    legalTabCopyright: 'Copyright, Fonts & AI Notice',
    legalCloseBtn: 'CLOSE',

    legalPrivacyHtml: `
      <h3>1. Purpose of Data Processing &amp; Collected Items</h3>
      <p><strong>Shooting Gun Vibe</strong> (&ldquo;the Game&rdquo;) is a browser arcade game playable immediately without account registration or sign-in. <strong>We do not directly collect or store personally identifiable information such as your name, email address, or phone number on our servers.</strong></p>
      <ul>
        <li><strong>Automatically Collected Analytics Data:</strong> Browser/OS type, screen resolution, approximate region/language, visit timestamps, interaction logs, and cookie identifiers (with IP anonymization enabled) may be processed via Google Analytics 4 (GA4) to optimize frame rates and gameplay balance.</li>
        <li><strong>Browser LocalStorage:</strong> Only your local preferences (map, AI difficulty, language, and cookie consent key <code>hyperdrop_cookie_consent_v1</code>) are stored inside your browser and are never transmitted to external servers.</li>
      </ul>
      <h3>2. Third-Party Services (Analytics &amp; Future Advertising)</h3>
      <ul>
        <li><strong>Web Analytics (Google Analytics 4):</strong> This site uses Google Analytics (Measurement ID: <code>G-SZ5TS4QT1S</code>, IP anonymization active) provided by Google LLC.</li>
        <li><strong>Future Advertising Support (Google AdSense, etc.):</strong> To keep the Game free to play, third-party ad networks such as Google AdSense may be introduced in the future. When enabled, Google and its partners may use advertising cookies (e.g., DoubleClick/AdSense cookies) to serve relevant ads based on prior visits. You can opt out of ad cookies anytime in <strong>[Cookie Policy &amp; Settings]</strong> or via <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.</li>
      </ul>
      <h3>3. Retention, Your Choices &amp; Contact</h3>
      <p>You may clear browser cookies or withdraw analytics/advertising consent at any time via the <strong>[Cookie Settings]</strong> link in the footer. Learn more at <a href="https://policies.google.com/technologies/partner-sites?hl=en" target="_blank" rel="noopener noreferrer">How Google uses information from partner sites</a>.</p>
      <p class="legal-meta">Effective &amp; Last Updated: Dec 29, 2026 &middot; Service &amp; Rights Holder: <strong>Shooting Gun Vibe</strong> &middot; Contact: <a href="mailto:brianfury90@naver.com">brianfury90@naver.com</a></p>
    `,

    cookieSectionHeading: 'Cookie &amp; LocalStorage Preferences',
    cookieSectionDesc:
      'Cookies are small text files stored by your browser. We implement Google Consent Mode v2 so your choices below immediately control analytics and future advertising storage.',
    cookieNecTitle: 'Strictly Necessary Storage',
    cookieAlwaysActive: 'ALWAYS ON',
    cookieNecDesc:
      'Required for core gameplay preferences (language, map, difficulty, audio state, and saving your cookie consent choice).',
    cookieAnaTitle: 'Performance &amp; Analytics Cookies (Google Analytics 4)',
    cookieAnaDesc:
      'Helps us measure anonymous visitor counts, mobile vs. desktop usage, and session duration to improve 60fps stability (<code>_ga</code>).',
    cookieAdsTitle: 'Advertising &amp; Personalization Cookies (For Future Ads)',
    cookieAdsDesc:
      'Ads are currently disabled. Pre-configures consent permissions (<code>ad_storage</code>, <code>ad_personalization</code>) for future Google AdSense integration.',
    btnCookieRejectOpt: 'Essential Only',
    btnCookieSavePrefs: 'Save Preferences',
    btnCookieAcceptModal: 'Accept All & Save',
    cookieStatusEssential: '✓ Saved: Essential cookies only (GA4 & Ad cookies disabled).',
    cookieStatusAcceptAll: '✓ Saved: All analytics and future advertising cookies enabled.',
    cookieStatusCustom: (ana, ads) =>
      `✓ Preferences saved (Analytics: ${ana ? 'ON' : 'OFF'} / Future Ads: ${ads ? 'ON' : 'OFF'}).`,

    legalCopyrightHtml: `
      <h3>1. Software &amp; Audiovisual Copyright</h3>
      <p><strong>&copy; 2026 Shooting Gun Vibe. All Rights Reserved.</strong></p>
      <p>All source code, original game mechanics (vertical retro-thrust mobility, 10-second outpost fortification, Digital Reeds stealth curtains, and Neon Spike traps), UI design, procedural HTML5 Canvas 2D vector art, and Web Audio API synthesizer sound code in <strong>Shooting Gun Vibe</strong> are protected works directed and curated by the creator.</p>
      <ul>
        <li>Personal gameplay, livestreaming, video content creation, and sharing links to this game are freely permitted.</li>
        <li>Unauthorized copying, reskinning, redistribution, or commercial exploitation of the source code, procedural graphics, or audio engine without prior permission is prohibited.</li>
      </ul>
      <h3>2. AI Usage Disclosure (Generative AI Transparency)</h3>
      <p><strong>This game was developed with the assistance of Generative AI tools.</strong></p>
      <ul>
        <li><strong>AI-Assisted Areas:</strong> Generative AI coding assistants were utilized under human creative direction for JavaScript gameplay programming, procedural HTML5 Canvas 2D vector rendering code, Web Audio API synthesizer sound code, and multilingual UI localization (English, Korean, Japanese).</li>
        <li><strong>No Live Generative AI Calls During Gameplay:</strong> Opponent bots run on deterministic client-side utility AI logic inside your browser; player inputs or gameplay data are never sent to external AI models.</li>
      </ul>
      <h3>3. Zero Third-Party Media &amp; Open Font License (OFL-1.1)</h3>
      <ul>
        <li><strong>Graphics &amp; Audio:</strong> 100% procedurally generated in real-time via code with zero external third-party image or audio sample files.</li>
        <li><strong>Typography (Google Fonts &mdash; SIL Open Font License 1.1):</strong> <code>Chakra Petch</code>, <code>Noto Sans KR</code>, <code>Noto Sans JP</code>, and <code>Russo One</code> are licensed under the <a href="https://openfontlicense.org" target="_blank" rel="noopener noreferrer">SIL Open Font License 1.1</a> for commercial and non-commercial web embedding.</li>
      </ul>
      <p class="legal-meta">Inquiries &amp; Contact: <a href="mailto:brianfury90@naver.com">brianfury90@naver.com</a></p>
    `,
  },

  // ==========================================================================
  // 2. KOREAN (한국어)
  // ==========================================================================
  ko: {
    htmlLang: 'ko',
    pageTitle: 'Shooting Gun Vibe — 2D 수직 전술 아레나 슈터',
    metaDesc: 'Shooting Gun Vibe — 하이퍼 수직 4vs4 거점 점령전 & 아케이드 2D 아레나 슈터',
    langLabel: '언어 선택',

    hudVitality: '체력 VITALITY',
    hudShield: '실드 SHIELD',
    hudThrust: '역분사 BOOST',
    hudAltitude: '고도 TIER',
    hudBlueTerritory: '아군 점령지',
    hudRanking: '현재 순위',
    hudBlue: '블루',
    hudRed: '레드',
    hudAmmo: '잔탄',
    hudInf: '∞ 무제한',
    hudAmmoUnit: '발',
    hudFullscreenEnter: '전체화면 [F]',
    hudFullscreenExit: '창모드 [F]',
    hudSfxOn: '효과음: 켜짐',
    hudSfxOff: '효과음: 꺼짐',
    hudMenu: '메뉴',
    hudTerminalVel: '추락 위험 속도!',

    toastLandscape: '가로 모드 & 전체화면에서 최고의 조작감을 제공합니다',
    toastFullscreenBtn: '전체화면 전환',
    touchMoveHint: '이동 / 점프',
    touchAimHint: '360° 조준 & 사격',
    touchBoostMain: 'BOOST',
    touchBoostSub: '역분사',
    touchHighJumpMain: 'HI-JUMP',
    touchHighJumpSub: '고공도약',
    touchAmmoSuffix: '발',

    sbSquadHeader: '분대 현황 // 점령전',
    sbFfaHeader: '순위 // 플레이어',
    sbBlueAllies: '▲ 블루 아군 팀',
    sbRedEnemies: '◆ 레드 적군 팀',
    sbSectorsUnit: '거점',
    sbYou: '나(YOU)',

    weapons: [
      '펄스 기관총',
      '산탄 블래스터',
      '멀티 로켓',
      '아크 라이트닝',
      '호밍 노바',
      '하이퍼 캐논',
    ],

    maps: {
      conquest: {
        shortLabel: '모드: 4v4 진지 점령전',
        subTitle: '4vs4 대형 팀 진지 점령전 (10분 땅따먹기)',
        gimmick:
          '4400×3400 6층 확장맵 · 7거점 10초 점령 & 요새 구축(이탈 시 0초 리셋) · 적 ◆마커 + 팀킬 ON(아군 무보복)',
        desc: '4400×3400 초대형 6층 전장 · 7개 진지 10초 체류 점령(이탈 시 0초 초기화) · 은신 커튼 & 네온 가시 · 10분 종료 시 최다 영토 팀 승리!',
      },
      trinity: {
        shortLabel: '맵 02: 삼거리 개인전',
        subTitle: '삼거리 공방전 (창 vs 방패 개인전)',
        gimmick: '중앙 천장개방 탈출구 · ◀좌측 [결전무기 HYPER-CANON] vs 우측 [30초 무적 코어]▶',
        desc: '중앙 개방형 탈출 통로 · 은신 커튼 & 천장 가시 함정 · ◀좌측 [HYPER-CANON] vs 우측 [30초 무적 코어]▶',
      },
      coliseum: {
        shortLabel: '맵 03: 콜로세움 개인전',
        subTitle: '5층 수직 콜로세움 (표준 개인전)',
        gimmick: '오픈 5층 고도전 · 중앙 3F 유니크 전기총(ARC) 1정 쟁탈전',
        desc: '표준 5층 오픈 아레나 · 은신 갈대밭 & 외벽 가시 함정 · 중앙 3F 유니크 ARC 1정 쟁탈전',
      },
    },

    difficulties: {
      easy: {
        name: 'EASY',
        sub: '입문 · 학살모드',
        announce: '입문 (EASY)',
        desc: '봇 조준 지연 0.40초 · 사격 오차 ±14° · 공격력 55% (편안하게 진지 점령 & 시원한 교전 가능)',
      },
      normal: {
        name: 'NORMAL',
        sub: '표준 · 추천',
        announce: '표준 (NORMAL)',
        desc: '봇 조준 지연 0.33초 · 사격 오차 ±10.5° · 공격력 78% (4v4 전술 교전 표준 밸런스 · 추천)',
      },
      hard: {
        name: 'HARD',
        sub: '숙련 · 아레나',
        announce: '숙련 (HARD)',
        desc: '봇 조준 지연 0.27초 · 사격 오차 ±9° · 적극적 거점 공략 · 공격력 100%',
      },
      nightmare: {
        name: 'NIGHTMARE',
        sub: '악몽 · 프로봇',
        announce: '악몽 (NIGHTMARE)',
        desc: '봇 조준 지연 0.25초 · 사격 오차 ±7.5° · 치열한 거점 쟁탈전 · 공격력 115%',
      },
    },

    heroEdition: 'TACTICAL VERTICAL ARENA SHOOTER // 에디션 3.0 컨퀘스트',
    heroSubtitle: '초고속 아케이드 타격감 × 4vs4 대형 수직 진지 점령전(땅따먹기) & 하이퍼 아레나 슈터',
    metric1Num: '7개 거점',
    metric1Lbl: '10초 체류 점령',
    metric2Num: '10:00',
    metric2Lbl: '제한 시간',
    metric3Num: '4 vs 4',
    metric3Lbl: '블루 vs 레드',
    mapPanelTitle: 'ARENA MODE & MAP SELECT // 전투 모드 및 맵 선택',
    diffPanelTitle: 'AI BOT DIFFICULTY // 인공지능 봇 난이도',

    gimmickHeading: 'TACTICAL GIMMICKS // 진지 구축 · 은신 커튼 · 네온 가시',
    gimmickBullet1:
      '<strong>전술 거점 10초 점령 &amp; 10분 영토 승부:</strong> 거점(<code>A~G</code>)에 <strong>10.0초</strong> 머물면 방벽·보급 진지가 구축되며, 비우면 즉시 <strong>0.0초 초기화</strong>됩니다. 10분 종료 시 최다 영토 보유 팀이 승리합니다.',
    gimmickBullet2:
      '<strong>은신 구역 (디지털 갈대밭) &amp; 네온 가시 함정:</strong> <code>STEALTH FIELD</code> 진입 시 반투명 은신되어 적 AI 시야에서 완전히 사라집니다(사격/피격 시 <strong>1.5초 발각</strong>, AI는 최후 위치에 견제 사격·수색). 벽면/천장 <strong>네온 가시</strong> 접촉 시 고정 데미지(18) + 반발 넉백(0.4초 무적) 및 넉백 처치 시 <code>⚡ SPIKED!</code> 킬이 인정됩니다!',

    arsenalHeading: 'ARSENAL // 아레나 무기 & 조작법',
    w1Brief: '<span class="w-tag w1">01 PULSE RIFLE</span> 고속 연사 중기관총 + 황동 탄피 배출',
    w2Brief: '<span class="w-tag w2">02 SCATTER</span> 근접 8발 폭딜 샷건 + 링아웃 강넉백',
    w3Brief: '<span class="w-tag w3">03 TRI-ROCKET</span> 3연발 마이크로 미사일 + 로켓 점프',
    w4Brief: '<span class="w-tag w4">04 ARC CANNON ★1정</span> 맵 내 1정 유니크 전격포 (사망 시 드롭)',
    w5Brief: '<span class="w-tag w5">05 NOVA CORE</span> 적군 전용 자동 추적 초광역 폭발탄',
    w6Brief: '<span class="w-tag w6">06 HYPER-CANON ★결전</span> 1정 한정 · <strong>30초 무적 관통 실드 브레이커!</strong>',
    controlsPc:
      '<strong>PC:</strong> <code>A/D</code> 이동 · <code>W/Space</code> 점프 · <code>E/Q</code> 고공도약 · <code>Shift/우클릭</code> 역분사 부스터 · <code>1~6/휠</code> 무기 · <code>F</code> 전체화면',
    controlsMobile:
      '<strong>모바일:</strong> 좌측 스틱 이동/점프 · 우측 360° 조준/자동사격 + 역분사 / 고공도약 / 무기교체 버튼',

    btnRestart: '매치 초기화 (RESET)',
    btnStartFs: '전체화면으로 출격 (FULLSCREEN)',
    btnResumeFs: '전체화면으로 복귀 (FULLSCREEN)',
    btnStart: '게임 시작 (START MATCH)',
    btnResume: '전투 복귀 (RESUME)',

    vicEdition: '최종 매치 결과 // FINAL STANDINGS',
    btnVicFsEnter: '전체화면 전환 [F]',
    btnVicFsExit: '창모드 전환 [F]',
    btnPlayAgain: '다음 라운드 출격 (REMATCH)',
    vicConquestWin: '승리 // 블루 팀 최종 영토 제압!',
    vicConquestLose: '패배 // 레드 팀 영토 우세',
    vicConquestDraw: '무승부 // 전선 교착 상태',
    vicFfaWin: '승리 // 아레나 챔피언 등극!',
    vicFfaBotWin: (name) => `${name} 아레나 우승!`,
    vicConquestSub: (b, r, n, tie) =>
      `10:00 제한시간 종료 최종 영토 — 블루 ${b}거점 vs 레드 ${r}거점 (중립 ${n})${tie}`,
    vicTieHold: (bh, rh) => ` · 동률 거점 누적 점유시간 우세 (${bh}s vs ${rh}s)`,
    vicTieKills: (bk, rk) => ` · 동률 팀 킬 우세 (${bk}K vs ${rk}K)`,
    vicFfaSub: (limit, clock) => `최종 스코어 — ${limit} 프랙 토너먼트 종료 (${clock})`,
    thTeam: '진영',
    thRank: '순위',
    thGladiator: '플레이어',
    thCaptures: '점령',
    thKills: '킬',
    thDeaths: '데스',
    thTeamkills: '팀킬',
    thKd: 'K/D',
    thRingOut: '링아웃',
    youPlayerRow: '★ 나 (YOU)',

    engageAnnounce: 'SHOOTING GUN VIBE // 전투 개시!',
    resetAnnounce: '아레나 초기화 // 전투 개시!',
    rematchAnnounce: '새 라운드 // 전투 개시!',
    deployingIn: (sec) => `재출격 대기 중 ${sec}초...`,
    capContested: (id, name) => `⚔️ [${id}] ${name} 교전 중! 구역 내 적을 소탕하세요!`,
    capFortified: (id, name) => `🛡️ [${id}] ${name} 요새화 완료 (+체력/+실드 보급)`,
    capProgress: (id, name, cur, max) => `🚩 [${id}] ${name} 점령 중 // ${cur}초 / ${max}초 (구역 유지!)`,
    invSelf: (sec) => `🛡️ 이지스 무적 보호막 // ${sec}초 (일반 무기 피해 0)`,
    invEnemyHyper: (name, sec) => `☄️ 하이퍼 캐논으로 ${name}의 무적 실드를 파쇄하세요 (${sec}초)!`,
    invEnemyWarn: (name, sec) => `⚠️ ${name} 무적 활성 (${sec}초) — ◀ 하이퍼 캐논을 확보하세요!`,
    min60Warn: '⏱️ 종료 60초 전! 아군 영토를 사수하세요!',
    sec10Warn: '⏱️ 종료 10초 전!!',

    copyrightFull: '© 2026 <strong>Shooting Gun Vibe</strong>. All Rights Reserved. · <strong>AI 활용 제작 게임</strong> (AI 코딩 지원 · 100% 자체 프로시저럴 그래픽 & 신시사이저 사운드)',
    copyrightShort: '© 2026 Shooting Gun Vibe. All Rights Reserved. · AI 활용 제작 게임',
    linkPrivacy: '개인정보처리방침',
    linkCookies: '쿠키 정책 및 설정',
    linkCookiesShort: '쿠키 설정',
    linkCopyright: '저작권 & AI 활용 고지',
    linkCopyrightShort: '저작권 & AI 고지',

    cookieBadge: '쿠키 & 개인정보',
    cookieBannerMsg:
      '본 게임은 쾌적한 플레이 환경 개선을 위한 익명 방문 통계(Google Analytics) 및 향후 서비스 운영(광고 게재 등)을 위해 쿠키를 사용합니다. 원하시는 쿠키 범위를 선택하실 수 있습니다.',
    cookieBtnCustomize: '상세 설정 · 정책',
    cookieBtnEssential: '필수만 허용',
    cookieBtnAccept: '모두 동의',

    legalEdition: 'LEGAL, AI DISCLOSURE & PRIVACY // 서비스 정책 · AI 활용 및 권리 고지',
    legalModalTitle: '개인정보처리방침 · 쿠키 정책 · 저작권 및 AI 활용 고지',
    legalTabPrivacy: '개인정보처리방침',
    legalTabCookies: '쿠키 정책 & 동의 설정',
    legalTabCopyright: '저작권 · 오픈폰트 · AI 활용 고지',
    legalCloseBtn: '확인 및 닫기 (CLOSE)',

    legalPrivacyHtml: `
      <h3>1. 개인정보의 처리 목적 및 수집 항목</h3>
      <p><strong>Shooting Gun Vibe</strong>(이하 &ldquo;본 게임&rdquo;)는 별도의 회원가입이나 로그인 절차 없이 즉시 플레이할 수 있는 웹 아케이드 게임으로, 이름·이메일·전화번호 등 <strong>개인을 직접 식별할 수 있는 민감 개인정보를 직접 입력받거나 서버에 저장하지 않습니다.</strong></p>
      <ul>
        <li><strong>자동 수집 항목(통계·품질 개선):</strong> 서비스 이용 과정에서 접속 브라우저/OS 종류, 화면 해상도, 접속 국가/언어, 방문 일시, 페이지 이용 기록 및 쿠키 식별자(익명화 IP 기반)가 Google Analytics 4(GA4)를 통해 자동 생성·수집될 수 있습니다.</li>
        <li><strong>브라우저 로컬 저장소(LocalStorage):</strong> 이용자의 언어·맵·난이도 및 쿠키 동의 설정값(<code>hyperdrop_cookie_consent_v1</code>)만 이용자 기기 브라우저 내부에 저장되며 외부 서버로 전송되지 않습니다.</li>
      </ul>
      <h3>2. 제3자 서비스(분석 및 향후 광고 게재) 안내</h3>
      <ul>
        <li><strong>방문 통계 분석 (Google Analytics 4):</strong> 본 게임은 접속 통계 및 게임 플레이 환경 최적화를 위해 Google LLC가 제공하는 웹 분석 서비스인 Google Analytics(측정 ID: <code>G-SZ5TS4QT1S</code>, IP 익명화 적용)를 사용합니다.</li>
        <li><strong>향후 맞춤형/비맞춤형 광고 서비스(Google AdSense 등):</strong> 본 게임은 무료 서비스 운영을 위해 추후 Google AdSense 등 제3자 광고 플랫폼을 도입할 수 있습니다. 광고 도입 시 Google 및 제휴 광고 사업자는 쿠키(예: DoubleClick/AdSense 쿠키)를 사용하여 이용자의 이전 방문 기록에 기반한 광고를 게재할 수 있으며, 이용자는 본 게임 내 <strong>[쿠키 정책 &amp; 동의 설정]</strong> 또는 <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google 광고 설정</a>에서 언제든지 맞춤형 광고 쿠키를 거부할 수 있습니다.</li>
      </ul>
      <h3>3. 보유 기간 및 이용자 권리·문의처</h3>
      <p>이용자는 언제든지 브라우저 쿠키를 삭제하거나 본 게임 하단의 <strong>[쿠키 설정]</strong>에서 분석·광고 쿠키 수집 동의를 철회할 수 있습니다. Google의 데이터 처리 방식은 <a href="https://policies.google.com/technologies/partner-sites?hl=ko" target="_blank" rel="noopener noreferrer">Google 파트너 사이트 데이터 사용 정책</a>에서 확인하실 수 있습니다.</p>
      <p class="legal-meta">시행일 및 최종 업데이트: 2026년 12월 29일 &middot; 서비스 및 권리 고지: <strong>Shooting Gun Vibe</strong> &middot; 연락처(문의): <a href="mailto:brianfury90@naver.com">brianfury90@naver.com</a></p>
    `,

    cookieSectionHeading: '쿠키(Cookie) 및 로컬 스토리지 사용 안내',
    cookieSectionDesc:
      '쿠키는 웹사이트 접속 시 브라우저에 저장되는 작은 텍스트 파일입니다. 본 게임은 Google Consent Mode v2 표준을 준수하여 아래 선택에 따라 분석 및 향후 광고 쿠키의 저장 여부를 즉시 반영합니다.',
    cookieNecTitle: '필수 기능 저장소 (Strictly Necessary)',
    cookieAlwaysActive: '항상 활성',
    cookieNecDesc:
      '언어·사운드·난이도·맵 선택 및 쿠키 동의 상태 저장 등 게임의 기본 실행에 반드시 필요한 브라우저 로컬 저장소입니다.',
    cookieAnaTitle: '성능 및 통계 분석 쿠키 (Google Analytics 4)',
    cookieAnaDesc:
      '익명화된 방문자 수, 기기 비율(모바일/PC), 체류 시간 등을 집계하여 게임 밸런스와 프레임 최적화에 활용합니다 (<code>_ga</code> 등).',
    cookieAdsTitle: '광고 및 맞춤형 마케팅 쿠키 (향후 광고 도입 대비)',
    cookieAdsDesc:
      '현재 게임 내 광고는 비활성 상태이며, 추후 Google AdSense 등 광고 게재 시 관련성 높은 광고 제공 및 빈도 제한에 사용되는 쿠키 권한(<code>ad_storage</code>, <code>ad_personalization</code>)을 미리 설정합니다.',
    btnCookieRejectOpt: '필수 쿠키만 허용',
    btnCookieSavePrefs: '선택 설정 저장',
    btnCookieAcceptModal: '모두 동의 및 저장',
    cookieStatusEssential: '✓ 필수 쿠키만 허용되도록 저장되었습니다 (GA4·광고 쿠키 비활성화).',
    cookieStatusAcceptAll: '✓ 모든 쿠키(통계 분석 및 향후 광고) 허용으로 저장되었습니다.',
    cookieStatusCustom: (ana, ads) =>
      `✓ 쿠키 설정이 저장되었습니다 (통계 분석: ${ana ? '허용' : '거부'} / 향후 광고: ${ads ? '허용' : '거부'}).`,

    legalCopyrightHtml: `
      <h3>1. 게임 소프트웨어 및 시청각 창작물 저작권</h3>
      <p><strong>&copy; 2026 Shooting Gun Vibe. All Rights Reserved.</strong></p>
      <p>본 게임(<strong>Shooting Gun Vibe</strong>)의 소스 코드, 게임 규칙 설계(수직 역분사 기동, 10초 거점 요새화, 디지털 갈대밭 은신 커튼 및 네온 스파이크 시스템 등), UI 레이아웃, 프로시저럴 Canvas 2D 그래픽 렌더러 및 Web Audio API 신시사이저 사운드 코드는 창작 디렉션 하에 제작·검수된 보호 대상 저작물입니다.</p>
      <ul>
        <li>개인적인 플레이, 스트리밍 방송·영상 콘텐츠 제작 및 링크 공유는 자유롭게 허용됩니다.</li>
        <li>권리자의 사전 허가 없는 소스 코드·그래픽·사운드 로직의 무단 복제, 리스킨 재배포 및 상업적 도용을 금지합니다.</li>
      </ul>
      <h3>2. 인공지능(AI) 활용 제작 고지 (AI Usage Disclosure)</h3>
      <p><strong>본 게임은 생성형 AI 도구를 활용하여 제작된 게임입니다.</strong></p>
      <ul>
        <li><strong>AI 활용 범위:</strong> 창작자의 기획 및 디렉션 하에 JavaScript 게임플레이 프로그래밍, HTML5 Canvas 2D 프로시저럴 그래픽 렌더링 코드, Web Audio API 신시사이저 효과음 코드 및 다국어(영어·한국어·일본어) UI 번역 작업에 생성형 AI 코딩 어시스턴트가 사용되었습니다.</li>
        <li><strong>플레이 중 외부 AI 미연동:</strong> 게임 내 상대 봇(Bot)은 브라우저 내부에서 동작하는 클라이언트 유틸리티 알고리즘으로 작동하며, 이용자의 조작이나 플레이 데이터가 외부 AI 모델로 전송되지 않습니다.</li>
      </ul>
      <h3>3. 제3자 에셋 미사용 및 오픈폰트 라이선스(OFL-1.1) 고지</h3>
      <ul>
        <li><strong>그래픽 &amp; 오디오:</strong> 외부 상용/무료 이미지 및 음원 샘플을 일절 사용하지 않고, 100% 자체 수학·프로시저럴 코드로 실시간 생성합니다.</li>
        <li><strong>타이포그래피 (Google Fonts &mdash; SIL Open Font License 1.1):</strong> 화면 표시에 사용된 <code>Chakra Petch</code>, <code>Noto Sans KR</code>, <code>Noto Sans JP</code>, <code>Russo One</code> 글꼴은 <a href="https://openfontlicense.org" target="_blank" rel="noopener noreferrer">SIL Open Font License 1.1</a>에 따라 상업적·비상업적 웹 임베딩이 정식 허용된 오픈소스 글꼴입니다.</li>
      </ul>
      <p class="legal-meta">문의 및 연락처: <a href="mailto:brianfury90@naver.com">brianfury90@naver.com</a></p>
    `,
  },

  // ==========================================================================
  // 3. JAPANESE (日本語)
  // ==========================================================================
  ja: {
    htmlLang: 'ja',
    pageTitle: 'Shooting Gun Vibe — 2D 垂直タクティカル・アリーナシューター',
    metaDesc: 'Shooting Gun Vibe — ハイパー垂直機動 4vs4 拠点制圧戦 & アーケード 2D アリーナシューター',
    langLabel: '言語設定',

    hudVitality: '体力 VITALITY',
    hudShield: 'シールド SHIELD',
    hudThrust: '逆噴射 BOOST',
    hudAltitude: '高度 TIER',
    hudBlueTerritory: '味方制圧エリア',
    hudRanking: '現在順位',
    hudBlue: 'ブルー',
    hudRed: 'レッド',
    hudAmmo: '残弾',
    hudInf: '∞ 無限',
    hudAmmoUnit: '発',
    hudFullscreenEnter: '全画面 [F]',
    hudFullscreenExit: 'ウィンドウ [F]',
    hudSfxOn: '効果音: ON',
    hudSfxOff: '効果音: OFF',
    hudMenu: 'メニュー',
    hudTerminalVel: '落下危険速度！',

    toastLandscape: '横画面＆フルスクリーンモードで最高の操作感を楽しめます',
    toastFullscreenBtn: '全画面表示',
    touchMoveHint: '移動 / ジャンプ',
    touchAimHint: '360° 照準 & 射撃',
    touchBoostMain: 'BOOST',
    touchBoostSub: '逆噴射',
    touchHighJumpMain: 'HI-JUMP',
    touchHighJumpSub: '高空跳躍',
    touchAmmoSuffix: '発',

    sbSquadHeader: '部隊状況 // 拠点制圧戦',
    sbFfaHeader: '順位 // プレイヤー',
    sbBlueAllies: '▲ ブルー味方部隊',
    sbRedEnemies: '◆ レッド敵部隊',
    sbSectorsUnit: '拠点',
    sbYou: '自分(YOU)',

    weapons: [
      'パルスライフル',
      'スキャッター砲',
      'マルチロケット',
      'アーク電撃砲',
      'ホーミングノヴァ',
      'ハイパーキャノン',
    ],

    maps: {
      conquest: {
        shortLabel: 'モード: 4v4 拠点制圧戦',
        subTitle: '4vs4 大型チーム拠点制圧戦 (10分陣取り合戦)',
        gimmick:
          '4400×3400 6層巨大戦場 · 7拠点を10秒維持で要塞化(離脱で0秒リセット) · 敵◆マーカー + 味方誤射ON(報復なし)',
        desc: '4400×3400 拡張戦場 · 7拠点を10秒滞在で制圧(離脱時0秒リセット) · ステルス草むら＆ネオンスパイク · 10分終了時に最多領土チームが勝利！',
      },
      trinity: {
        shortLabel: 'マップ02: 三叉路 FFA',
        subTitle: 'トリニティ三叉路攻防戦 (矛 vs 盾 個人戦)',
        gimmick: '中央天井開放ルート · ◀左 [決戦兵器 HYPER-CANON] vs 右 [30秒無敵コア]▶',
        desc: '中央吹き抜け脱出路 · ステルス草むら＆天井スパイク罠 · ◀左 [HYPER-CANON] vs 右 [30秒無敵コア]▶',
      },
      coliseum: {
        shortLabel: 'マップ03: コロシアム FFA',
        subTitle: '5層垂直コロシアム (スタンダード個人戦)',
        gimmick: 'オープン5層高度バトル · 中央3F ユニーク電撃砲(ARC) 1丁争奪戦',
        desc: '標準5層オープンアリーナ · ステルス草むら＆外壁スパイク罠 · 中央3F ユニークARC 1丁争奪戦',
      },
    },

    difficulties: {
      easy: {
        name: 'EASY',
        sub: '入門 · 爽快無双',
        announce: '入門 (EASY)',
        desc: 'AI照準遅延 0.40秒 · 射撃誤差 ±14° · 攻撃力 55% (気軽に拠点制圧＆爽快バトル)',
      },
      normal: {
        name: 'NORMAL',
        sub: '標準 · おすすめ',
        announce: '標準 (NORMAL)',
        desc: 'AI照準遅延 0.33秒 · 射撃誤差 ±10.5° · 攻撃力 78% (4v4 タクティカル標準バランス · 推奨)',
      },
      hard: {
        name: 'HARD',
        sub: '熟練 · アリーナ',
        announce: '熟練 (HARD)',
        desc: 'AI照準遅延 0.27秒 · 射撃誤差 ±9° · 積極的な拠点攻略 · 攻撃力 100%',
      },
      nightmare: {
        name: 'NIGHTMARE',
        sub: '悪夢 · プロAI',
        announce: '悪夢 (NIGHTMARE)',
        desc: 'AI照準遅延 0.25秒 · 射撃誤差 ±7.5° · 熾烈な領土争奪戦 · 攻撃力 115%',
      },
    },

    heroEdition: 'TACTICAL VERTICAL ARENA SHOOTER // エディション 3.0 コンクエスト',
    heroSubtitle: '爽快アーケード撃ち合い × 4vs4 大型垂直拠点制圧戦(陣取り) & ハイパーアリーナシューター',
    metric1Num: '7 拠点',
    metric1Lbl: '10秒滞在で制圧',
    metric2Num: '10:00',
    metric2Lbl: '制限時間',
    metric3Num: '4 vs 4',
    metric3Lbl: 'ブルー vs レッド',
    mapPanelTitle: 'ARENA MODE & MAP SELECT // 戦闘モード＆マップ選択',
    diffPanelTitle: 'AI BOT DIFFICULTY // AIボット難易度設定',

    gimmickHeading: 'TACTICAL GIMMICKS // 拠点要塞化 · ステルスカーテン · ネオンスパイク',
    gimmickBullet1:
      '<strong>10秒拠点制圧 &amp; 10分間領土決戦:</strong> 拠点(<code>A~G</code>)に<strong>10.0秒</strong>留まると防壁・補給陣地が構築され、離れると即座に<strong>0.0秒にリセット</strong>されます。10分終了時点で最も多くの拠点を保持するチームが勝利します。',
    gimmickBullet2:
      '<strong>ステルス領域 (デジタル草むら) &amp; ネオンスパイク罠:</strong> <code>STEALTH FIELD</code>に入ると半透明になり敵AIの視界から完全に消えます(射撃・被弾で<strong>1.5秒間露出</strong>、AIは最終目撃地点へ牽制射撃・捜索を実施)。壁・天井の<strong>ネオンスパイク</strong>接触で固定18ダメージ＋反発ノックバック(0.4秒無敵)、吹き飛ばし撃破で<code>⚡ SPIKED!</code>キル成立！',

    arsenalHeading: 'ARSENAL // アリーナ武器 & 操作方法',
    w1Brief: '<span class="w-tag w1">01 PULSE RIFLE</span> 高速連射ヘビーMG + 薬莢排出エフェクト',
    w2Brief: '<span class="w-tag w2">02 SCATTER</span> 近距離8発高火力ショットガン + 強ノックバック',
    w3Brief: '<span class="w-tag w3">03 TRI-ROCKET</span> アーマー粉砕重火力バズーカ (直撃でシールド0%＋HP-20%) + ロケットジャンプ',
    w4Brief: '<span class="w-tag w4">04 ARC CANNON ★1丁</span> マップ内1丁限定ユニーク電撃砲 (死亡時ドロップ)',
    w5Brief: '<span class="w-tag w5">05 NOVA CORE</span> 敵自動追尾ホーミング超広域炸裂弾',
    w6Brief: '<span class="w-tag w6">06 HYPER-CANON ★決戦</span> 1丁限定 · <strong>30秒無敵シールド貫通・粉砕兵器！</strong>',
    controlsPc:
      '<strong>PC:</strong> <code>A/D</code> 移動 · <code>W/Space</code> ジャンプ · <code>E/Q</code> 高空跳躍 · <code>Shift/右クリック</code> 逆噴射ブースト · <code>1~6/ホイール</code> 武器切替 · <code>F</code> 全画面',
    controlsMobile:
      '<strong>モバイル:</strong> 左スティック移動/ジャンプ · 右360°照準/自動射撃 + 逆噴射 / 高空跳躍 / 武器切替ボタン',

    btnRestart: 'マッチ初期化 (RESET)',
    btnStartFs: '全画面で出撃 (FULLSCREEN)',
    btnResumeFs: '全画面で復帰 (FULLSCREEN)',
    btnStart: 'ゲーム開始 (START MATCH)',
    btnResume: '戦闘に復帰 (RESUME)',

    vicEdition: '最終マッチ結果 // FINAL STANDINGS',
    btnVicFsEnter: '全画面切替 [F]',
    btnVicFsExit: 'ウィンドウ切替 [F]',
    btnPlayAgain: '次のラウンドへ出撃 (REMATCH)',
    vicConquestWin: '勝利 // ブルーチーム領土制圧！',
    vicConquestLose: '敗北 // レッドチーム領土優勢',
    vicConquestDraw: '引き分け // 前線膠着',
    vicFfaWin: '勝利 // アリーナチャンピオン！',
    vicFfaBotWin: (name) => `${name} が王座を獲得！`,
    vicConquestSub: (b, r, n, tie) =>
      `10:00 タイムアップ最終領土 — ブルー ${b}拠点 vs レッド ${r}拠点 (中立 ${n})${tie}`,
    vicTieHold: (bh, rh) => ` · 同数判定：累計保持時間優勢 (${bh}s vs ${rh}s)`,
    vicTieKills: (bk, rk) => ` · 同数判定：チーム総キル優勢 (${bk}K vs ${rk}K)`,
    vicFfaSub: (limit, clock) => `最終スコア — ${limit}フラッグ・トーナメント終了 (${clock})`,
    thTeam: '陣営',
    thRank: '順位',
    thGladiator: 'プレイヤー',
    thCaptures: '制圧数',
    thKills: 'キル',
    thDeaths: 'デス',
    thTeamkills: '誤射TK',
    thKd: 'K/D',
    thRingOut: '場外撃破',
    youPlayerRow: '★ 自分 (YOU)',

    engageAnnounce: 'SHOOTING GUN VIBE // 戦闘開始！',
    resetAnnounce: 'アリーナリセット // 戦闘開始！',
    rematchAnnounce: '新ラウンド // 戦闘開始！',
    deployingIn: (sec) => `再出撃まで ${sec}秒...`,
    capContested: (id, name) => `⚔️ [${id}] ${name} 交戦中！エリア内の敵を排除せよ！`,
    capFortified: (id, name) => `🛡️ [${id}] ${name} 要塞化完了 (+HP/+シールド補給)`,
    capProgress: (id, name, cur, max) => `🚩 [${id}] ${name} 制圧中 // ${cur}秒 / ${max}秒 (エリア内維持！)`,
    invSelf: (sec) => `🛡️ イージス無敵シールド // ${sec}秒 (通常武器ダメージ 0)`,
    invEnemyHyper: (name, sec) => `☄️ ハイパーキャノンで ${name} の無敵を粉砕せよ (${sec}秒)！`,
    invEnemyWarn: (name, sec) => `⚠️ ${name} 無敵発動中 (${sec}秒) — ◀ ハイパーキャノンを入手せよ！`,
    min60Warn: '⏱️ 残り60秒！味方拠点を死守せよ！',
    sec10Warn: '⏱️ 残り10秒！！',

    copyrightFull: '© 2026 <strong>Shooting Gun Vibe</strong>. All Rights Reserved. · <strong>AI活用制作ゲーム</strong> (AIコーディング支援 · 100% プロシージャル描画 & シンセ音響)',
    copyrightShort: '© 2026 Shooting Gun Vibe. All Rights Reserved. · AI活用制作ゲーム',
    linkPrivacy: 'プライバシーポリシー',
    linkCookies: 'Cookieポリシーと設定',
    linkCookiesShort: 'Cookie設定',
    linkCopyright: '著作権とAI利用表記',
    linkCopyrightShort: '著作権・AI表記',

    cookieBadge: 'COOKIE & プライバシー',
    cookieBannerMsg:
      '本ゲームでは快適なプレイ環境改善のための匿名アクセス解析(Google Analytics)および将来のサービス運営(広告配信等)のためにCookieを使用します。ご希望の範囲を選択してください。',
    cookieBtnCustomize: '詳細設定・規約',
    cookieBtnEssential: '必須のみ許可',
    cookieBtnAccept: 'すべて同意',

    legalEdition: 'LEGAL, AI DISCLOSURE & PRIVACY // サービス規約・AI利用・権利表記',
    legalModalTitle: 'プライバシーポリシー · Cookie設定 · 著作権およびAI利用表記',
    legalTabPrivacy: 'プライバシーポリシー',
    legalTabCookies: 'Cookieポリシー & 同意設定',
    legalTabCopyright: '著作権 · フォント · AI利用表記',
    legalCloseBtn: '確認して閉じる (CLOSE)',

    legalPrivacyHtml: `
      <h3>1. 個人情報の利用目的および取得項目</h3>
      <p><strong>Shooting Gun Vibe</strong>（以下「本ゲーム」）は会員登録やログイン不要ですぐに遊べるWebアーケードゲームであり、氏名・メールアドレス・電話番号など<strong>個人を直接特定できる機微な個人情報を入力させたりサーバーに保存したりすることはありません。</strong></p>
      <ul>
        <li><strong>自動取得項目（統計・品質改善）:</strong> ご利用時のブラウザ/OS種別、画面解像度、国・言語設定、アクセス日時、利用ログおよびCookie識別子（IP匿名化適用）が Google Analytics 4（GA4）を通じて自動収集される場合があります。</li>
        <li><strong>ブラウザローカルストレージ（LocalStorage）:</strong> 言語・マップ・難易度およびCookie同意設定値（<code>hyperdrop_cookie_consent_v1</code>）のみがお使いの端末ブラウザ内に保存され、外部サーバーへ送信されることはありません。</li>
      </ul>
      <h3>2. 第三者サービス（アクセス解析および将来の広告配信）について</h3>
      <ul>
        <li><strong>アクセス解析（Google Analytics 4）:</strong> 本ゲームは利用統計とパフォーマンス最適化のため、Google LLCが提供する Google Analytics（測定ID: <code>G-SZ5TS4QT1S</code>、IP匿名化有効）を使用しています。</li>
        <li><strong>将来の広告配信（Google AdSense 等）:</strong> 無料サービス維持のため、将来 Google AdSense 等の第三者広告プラットフォームを導入する場合があります。広告導入時、Googleおよび提携パートナーはCookie（DoubleClick/AdSense Cookie等）を使用して過去のアクセス情報に基づく広告を表示することがあります。ユーザーは本ゲーム内の<strong>[Cookieポリシー &amp; 同意設定]</strong>または<a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google 広告設定</a>からいつでもパーソナライズ広告を無効化できます。</li>
      </ul>
      <h3>3. 保持期間・ユーザーの権利およびお問い合わせ先</h3>
      <p>ユーザーはいつでもブラウザのCookie削除や画面下部の<strong>[Cookie設定]</strong>から解析・広告Cookieの同意を撤回できます。詳細は<a href="https://policies.google.com/technologies/partner-sites?hl=ja" target="_blank" rel="noopener noreferrer">Google パートナーサイトにおけるデータ利用規約</a>をご確認ください。</p>
      <p class="legal-meta">施行日・最終更新日: 2026年12月29日 &middot; サービス・権利表記: <strong>Shooting Gun Vibe</strong> &middot; お問い合わせ先: <a href="mailto:brianfury90@naver.com">brianfury90@naver.com</a></p>
    `,

    cookieSectionHeading: 'Cookieおよびローカルストレージの利用設定',
    cookieSectionDesc:
      'CookieはWebサイト訪問時にブラウザへ保存される小さなテキストファイルです。本ゲームは Google Consent Mode v2 に準拠し、以下の選択に応じて解析・将来の広告Cookie権限を即座に反映します。',
    cookieNecTitle: '必須機能ストレージ (Strictly Necessary)',
    cookieAlwaysActive: '常時有効',
    cookieNecDesc:
      '言語・音声・難易度・マップ選択およびCookie同意状態の保存など、ゲームの基本動作に不可欠なローカルストレージです。',
    cookieAnaTitle: 'パフォーマンス・統計解析 Cookie (Google Analytics 4)',
    cookieAnaDesc:
      '匿名化された訪問者数、デバイス比率（モバイル/PC）、滞在時間などを集計し、ゲームバランスと60fps最適化に活用します（<code>_ga</code> 等）。',
    cookieAdsTitle: '広告・パーソナライズ Cookie (将来の広告導入向け)',
    cookieAdsDesc:
      '現在ゲーム内広告は無効です。将来 Google AdSense 等の広告を掲載する際に関連性の高い広告表示や頻度制限に使われる権限（<code>ad_storage</code>, <code>ad_personalization</code>）を事前設定します。',
    btnCookieRejectOpt: '必須Cookieのみ許可',
    btnCookieSavePrefs: '選択した設定を保存',
    btnCookieAcceptModal: 'すべて同意して保存',
    cookieStatusEssential: '✓ 必須Cookieのみ許可として保存しました（GA4・広告Cookie無効）。',
    cookieStatusAcceptAll: '✓ すべてのCookie（統計解析および将来の広告）を許可として保存しました。',
    cookieStatusCustom: (ana, ads) =>
      `✓ Cookie設定を保存しました（統計解析: ${ana ? '許可' : '拒否'} / 将来の広告: ${ads ? '許可' : '拒否'}）。`,

    legalCopyrightHtml: `
      <h3>1. ゲームソフトウェアおよび視聴覚著作物の著作権</h3>
      <p><strong>&copy; 2026 Shooting Gun Vibe. All Rights Reserved.</strong></p>
      <p>本ゲーム（<strong>Shooting Gun Vibe</strong>）のソースコード、ゲームシステム設計（垂直逆噴射機動、10秒拠点要塞化、デジタル草むらステルスカーテン、ネオンスパイク罠など）、UIデザイン、プロシージャル HTML5 Canvas 2D グラフィックス、および Web Audio API シンセサイザー音響コードは、制作者の企画・ディレクションのもと制作・監修された著作物です。</p>
      <ul>
        <li>個人のプレイ、配信・動画制作、およびリンク共有は自由に行っていただけます。</li>
        <li>権利者の事前の許可なくソースコード・グラフィック・音響ロジックを無断複製、再配布、または商用流用することを禁じます。</li>
      </ul>
      <h3>2. 生成AI利用に関する表記（AI Usage Disclosure）</h3>
      <p><strong>本ゲームは生成AIツールを活用して開発されたゲームです。</strong></p>
      <ul>
        <li><strong>AI活用範囲:</strong> 人間の企画・ディレクションのもと、JavaScriptゲームプレイ実装、HTML5 Canvas 2D プロシージャル描画コード、Web Audio API シンセサイザー効果音コード、および多言語UI翻訳（英語・韓国語・日本語）に生成AIコーディングアシスタントを活用しています。</li>
        <li><strong>プレイ中の外部AI通信なし:</strong> 対戦ボットはブラウザ内で動作するクライアント側ユーティリティアルゴリズムで制御されており、プレイヤーの操作やプレイデータが外部AIモデルへ送信されることはありません。</li>
      </ul>
      <h3>3. 第三者アセット不使用およびオープンフォントライセンス（OFL-1.1）表記</h3>
      <ul>
        <li><strong>グラフィック &amp; オーディオ:</strong> 外部の画像や音源ファイルを一切使用せず、100%独自の数学・プロシージャルコードでリアルタイム生成しています。</li>
        <li><strong>タイポグラフィ（Google Fonts &mdash; SIL Open Font License 1.1）:</strong> 表示に使用している <code>Chakra Petch</code>、<code>Noto Sans KR</code>、<code>Noto Sans JP</code>、<code>Russo One</code> フォントは <a href="https://openfontlicense.org" target="_blank" rel="noopener noreferrer">SIL Open Font License 1.1</a> に基づき商用・非商用Web利用が許諾されたオープンソースフォントです。</li>
      </ul>
      <p class="legal-meta">お問い合わせ・連絡先: <a href="mailto:brianfury90@naver.com">brianfury90@naver.com</a></p>
    `,
  },
};

let currentLang = DEFAULT_LANG;

export function loadSavedLang() {
  try {
    const params = new URLSearchParams(window.location.search);
    const qLang = (params.get('lang') || '').toLowerCase();
    if (SUPPORTED_LANGS.includes(qLang)) {
      currentLang = qLang;
      return currentLang;
    }
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && SUPPORTED_LANGS.includes(saved)) {
      currentLang = saved;
      return currentLang;
    }
  } catch {
    // Fallback to English default
  }
  currentLang = DEFAULT_LANG;
  return currentLang;
}

export function getLang() {
  return currentLang;
}

export function setLang(langCode) {
  const next = SUPPORTED_LANGS.includes(langCode) ? langCode : DEFAULT_LANG;
  currentLang = next;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch {
    // Ignore storage restrictions
  }
  return I18N[currentLang];
}

export function getDict(langCode = currentLang) {
  return I18N[langCode] || I18N[DEFAULT_LANG];
}

export const COMBAT_EVENTS = {
  en: {
    blueTeam: 'BLUE TEAM',
    redTeam: 'RED TEAM',
    you: 'YOU',
    ally: 'ALLY',
    sectorFeed: (team, id, name, actor) => `🚩 [${team} FORTIFIED [${id}] ${name}!] (${actor})`,
    sectorPlayerAnn: (id, name) => `🚩 SECTOR [${id}] ${name} FORTIFIED!`,
    sectorBlueAnn: (id, name) => `🚩 BLUE CAPTURED [${id}] ${name}!`,
    sectorRedAnn: (id, name) => `⚠️ RED CAPTURED [${id}] ${name}!`,
    shieldBreakFeed: (atk, vic) => `💥 [SHIELD BREAKER!] ${atk} ➔ ${vic}`,
    shieldBreakAnn: '💥 SHIELD BREAKER!! INVINCIBILITY SHATTERED!',
    invPickFeed: (tag) => `🛡️ [${tag} CLAIMED 30s INVINCIBLE CORE!]`,
    invSelfAnn: '🛡️ 30s INVINCIBLE SHIELD ACTIVE!',
    invEnemyAnn: (name) => `⚠️ ${name} IS INVINCIBLE! GET ◀ HYPER-CANON!`,
    invAllyAnn: (name) => `🛡️ ALLY ${name} ACTIVATED 30s AEGIS!`,
    invSpawnFeed: '🛡️ [30s INVINCIBLE CORE READY!]',
    hyperPickFeed: (tag) => `☄️ [${tag} PICKED UP HYPER-CANON!]`,
    hyperSelfAnn: '☄️ [HYPER-CANON EQUIPPED!] SHIELD BREAKER READY!',
    hyperOtherAnn: (name) => `☄️ [${name} CLAIMED HYPER-CANON!]`,
    hyperDropFeed: '☄️ [HYPER-CANON DROPPED!]',
    hyperDropAnn: '☄️ [HYPER-CANON DROPPED!] SCRAMBLE!',
    hyperReturn: '☄️ [HYPER-CANON RETURNED TO SHRINE!]',
    hyperReady: '☄️ [HYPER-CANON READY AT WEST SHRINE!]',
    hyperDepleted: '☄️ [HYPER-CANON DEPLETED // RECHARGING]',
    arcDropFeed: '⚡ [ARC DROPPED!]',
    arcDropAnn: '⚡ [ARC DROPPED!] SCRAMBLE!',
    arcReturn: '⚡ [ARC RETURNED TO 3F CENTER!]',
    arcPickFeed: (tag) => `⚡ [${tag} PICKED UP ARC!]`,
    arcSelfAnn: '⚡ [YOU PICKED UP ARC!]',
    arcSpawn: '⚡ [ARC SPAWNED AT 3F HUB!]',
    arcDepleted: '⚡ [ARC DEPLETED // 3F RECHARGING]',
    teamkillLabel: 'TEAMKILL',
    tkSelfAnn: '⚠️ TEAMKILL! WATCH FRIENDLY FIRE!',
    tkByAllyAnn: (tag) => `⚠️ FRIENDLY FIRE BY ${tag}!`,
    spikeKillAnn: '⚡ SPIKED! +1 FRAG',
    doubleFrag: 'DOUBLE FRAG!',
    multiFrag: 'MULTI FRAG!!',
    rampage: 'RAMPAGE!!',
    godlike: 'UNSTOPPABLE VIBE!!!',
    ringOutFrag: 'RING-OUT! +1 FRAG',
    spikedVictimAnn: '⚡ SPIKED! WATCH THE NEON TRAPS!',
    ringOutVictimAnn: 'RING OUT! WATCH THE LEDGE!',
  },
  ko: {
    blueTeam: '블루 팀',
    redTeam: '레드 팀',
    you: '나(YOU)',
    ally: '아군',
    sectorFeed: (team, id, name, actor) => `🚩 [${team} 거점 [${id}] ${name} 요새화!] (${actor})`,
    sectorPlayerAnn: (id, name) => `🚩 거점 [${id}] ${name} 점령 및 요새화 완료!`,
    sectorBlueAnn: (id, name) => `🚩 블루 팀 [${id}] ${name} 점령!`,
    sectorRedAnn: (id, name) => `⚠️ 레드 팀 [${id}] ${name} 점령!`,
    shieldBreakFeed: (atk, vic) => `💥 [실드 브레이커!] ${atk} ➔ ${vic}`,
    shieldBreakAnn: '💥 실드 브레이커!! 무적 보호막 파쇄!',
    invPickFeed: (tag) => `🛡️ [${tag} 30초 무적 코어 획득!]`,
    invSelfAnn: '🛡️ 30초 이지스 무적 보호막 가동!',
    invEnemyAnn: (name) => `⚠️ ${name} 무적 상태! ◀ 하이퍼 캐논을 확보하세요!`,
    invAllyAnn: (name) => `🛡️ 아군 ${name} 30초 무적 보호막 가동!`,
    invSpawnFeed: '🛡️ [30초 무적 코어 생성 완료!]',
    hyperPickFeed: (tag) => `☄️ [${tag} 하이퍼 캐논 획득!]`,
    hyperSelfAnn: '☄️ [하이퍼 캐논 장착!] 무적 관통 준비 완료!',
    hyperOtherAnn: (name) => `☄️ [${name} 하이퍼 캐논 획득!]`,
    hyperDropFeed: '☄️ [하이퍼 캐논 드롭!]',
    hyperDropAnn: '☄️ [하이퍼 캐논 드롭!] 쟁탈전 시작!',
    hyperReturn: '☄️ [하이퍼 캐논 서쪽 제단 복귀!]',
    hyperReady: '☄️ [서쪽 제단 하이퍼 캐논 생성!]',
    hyperDepleted: '☄️ [하이퍼 캐논 에너지 소진 // 재충전 중]',
    arcDropFeed: '⚡ [아크 전격포 드롭!]',
    arcDropAnn: '⚡ [아크 전격포 드롭!] 지금 확보하세요!',
    arcReturn: '⚡ [아크 전격포 3F 중앙 복귀!]',
    arcPickFeed: (tag) => `⚡ [${tag} 아크 전격포 획득!]`,
    arcSelfAnn: '⚡ [아크 전격포 장착 완료!]',
    arcSpawn: '⚡ [3F 중앙 아크 전격포 생성!]',
    arcDepleted: '⚡ [아크 전격포 방전 // 3F 재충전 중]',
    teamkillLabel: '팀킬',
    tkSelfAnn: '⚠️ 아군 오사(팀킬)! 사격에 주의하세요!',
    tkByAllyAnn: (tag) => `⚠️ 아군 ${tag}의 오사 피해!`,
    spikeKillAnn: '⚡ 네온 가시 처치! +1 킬',
    doubleFrag: '더블 킬!',
    multiFrag: '멀티 킬!!',
    rampage: '폭주 중(RAMPAGE)!!',
    godlike: '언스토퍼블 바이브!!!',
    ringOutFrag: '장외 링아웃! +1 킬',
    spikedVictimAnn: '⚡ 가시 함정 피격! 벽면 네온 가시를 조심하세요!',
    ringOutVictimAnn: '장외 추락! 발판 끝을 주의하세요!',
  },
  ja: {
    blueTeam: 'ブルー部隊',
    redTeam: 'レッド部隊',
    you: '自分(YOU)',
    ally: '味方',
    sectorFeed: (team, id, name, actor) => `🚩 [${team}が拠点 [${id}] ${name} を要塞化！] (${actor})`,
    sectorPlayerAnn: (id, name) => `🚩 拠点 [${id}] ${name} の制圧・要塞化完了！`,
    sectorBlueAnn: (id, name) => `🚩 ブルーが [${id}] ${name} を制圧！`,
    sectorRedAnn: (id, name) => `⚠️ レッドが [${id}] ${name} を制圧！`,
    shieldBreakFeed: (atk, vic) => `💥 [シールドブレイカー！] ${atk} ➔ ${vic}`,
    shieldBreakAnn: '💥 シールドブレイカー！！ 無敵シールド粉砕！',
    invPickFeed: (tag) => `🛡️ [${tag} が30秒無敵コアを獲得！]`,
    invSelfAnn: '🛡️ 30秒イージス無敵シールド発動！',
    invEnemyAnn: (name) => `⚠️ ${name} が無敵化！ ◀ ハイパーキャノンを入手せよ！`,
    invAllyAnn: (name) => `🛡️ 味方 ${name} が30秒無敵シールド発動！`,
    invSpawnFeed: '🛡️ [30秒無敵コア出現！]',
    hyperPickFeed: (tag) => `☄️ [${tag} がハイパーキャノンを獲得！]`,
    hyperSelfAnn: '☄️ [ハイパーキャノン装備！] 無敵貫通スタンバイ！',
    hyperOtherAnn: (name) => `☄️ [${name} がハイパーキャノンを獲得！]`,
    hyperDropFeed: '☄️ [ハイパーキャノン落下！]',
    hyperDropAnn: '☄️ [ハイパーキャノン落下！] 争奪戦開始！',
    hyperReturn: '☄️ [ハイパーキャノンが西の祭壇へ復帰！]',
    hyperReady: '☄️ [西の祭壇にハイパーキャノン出現！]',
    hyperDepleted: '☄️ [ハイパーキャノン弾切れ // 再充填中]',
    arcDropFeed: '⚡ [アーク電撃砲ドロップ！]',
    arcDropAnn: '⚡ [アーク電撃砲ドロップ！] 奪取せよ！',
    arcReturn: '⚡ [アーク電撃砲が3F中央へ復帰！]',
    arcPickFeed: (tag) => `⚡ [${tag} がアーク電撃砲を獲得！]`,
    arcSelfAnn: '⚡ [アーク電撃砲を装備！]',
    arcSpawn: '⚡ [3F中央にアーク電撃砲が出現！]',
    arcDepleted: '⚡ [アーク電撃砲エネルギー切れ // 3F再充填中]',
    teamkillLabel: '味方誤射',
    tkSelfAnn: '⚠️ 味方誤射(チームキル)！ 射線に注意！',
    tkByAllyAnn: (tag) => `⚠️ 味方 ${tag} の誤射！`,
    spikeKillAnn: '⚡ スパイク撃破！ +1 キル',
    doubleFrag: 'ダブルキル！',
    multiFrag: 'マルチキル！！',
    rampage: 'ランペイジ！！',
    godlike: 'アンストッパブル・ヴァイブ！！！',
    ringOutFrag: 'リングアウト！ +1 キル',
    spikedVictimAnn: '⚡ スパイク罠に接触！ 壁の罠に注意！',
    ringOutVictimAnn: '場外落下！ 足場の端に注意！',
  },
};

export function getCombatStrings(langCode = currentLang) {
  return COMBAT_EVENTS[langCode] || COMBAT_EVENTS[DEFAULT_LANG];
}

