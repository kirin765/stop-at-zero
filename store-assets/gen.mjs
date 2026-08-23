import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const OUT = new URL('./out/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })

// ---- exact palette from src/textures.ts + GameScene.ts ----
const C = {
  bgTop: '#2a1450',
  bgMid: '#140a23',
  bgBot: '#0c0617',
  gold: '#ffd23f',
  goldMid: '#c9971c',
  goldHi: '#ffe680',
  rivet: '#fff4c2',
  window: '#0a0614',
  windowEdge: '#3a1f6b',
  payline: '#ff4d6d',
  numGold: '#ffd23f',
  numGreen: '#7cff8a',
  target: '#ff4d6d',
  combo: '#7cff8a',
  sub: '#b69ce0',
  amber: '#ffb13f',
  panelBg: '#21143b',
  scoreVal: '#ffe680',
  restart: '#7a3fd0',
  cont: '#2ec27e',
}

// Inner game screen: 360x640 logical. The phone .screen is 724px wide => scale 2.011.
// We author the inner markup in *logical* px and let the .game wrapper scale it,
// so coordinates match GameScene.ts exactly (REEL_Y = 640*0.42 = 268.8, reel 280x180).
function gameScreen({ number, numColor, target, combo, hud, best, dimNumber = false, panel = null }) {
  const SCALE = 724 / 360
  const reelW = 280, reelH = 180
  const reelY = 640 * 0.42 // 268.8 center
  const cx = 180
  const comboHtml = combo
    ? `<div class="combo" style="top:${reelY - reelH / 2 - 28}px">${combo}</div>` : ''
  const targetHtml = target
    ? `<div class="target" style="top:${reelY + reelH / 2 + 34}px">${target}</div>` : ''
  const panelHtml = panel ? `
    <div class="goPanel">
      <div class="goTitle">게임 오버</div>
      <div class="goScore">${panel.score}</div>
      <div class="goRound">라운드 ${panel.round}</div>
      <div class="goBest">최고 ${panel.best}</div>
      ${panel.record ? '<div class="goBadge">신기록!</div>' : ''}
      <div class="goCont">광고 보고 1회 부활</div>
      <div class="goRestart">탭하여 재시작</div>
    </div>` : ''
  return `<div class="game">
    <div class="scaler" style="transform:scale(${SCALE});transform-origin:top left;width:360px;height:640px;position:relative">
      <div class="mute"></div>
      ${hud ? `<div class="hud">${hud}</div>` : ''}
      <div class="best">최고 ${best}</div>
      <div class="glow" style="left:${cx}px;top:${reelY}px"></div>
      ${comboHtml}
      <div class="reel" style="left:${cx - reelW / 2}px;top:${reelY - reelH / 2}px;width:${reelW}px;height:${reelH}px">
        <div class="band"></div>
        <div class="payline"></div>
        <div class="rivet" style="left:8px;top:8px"></div>
        <div class="rivet" style="right:8px;top:8px"></div>
        <div class="rivet" style="left:8px;bottom:8px"></div>
        <div class="rivet" style="right:8px;bottom:8px"></div>
        <div class="num" style="color:${numColor};${dimNumber ? 'opacity:.92' : ''}">${number}</div>
      </div>
      ${targetHtml}
      ${panelHtml}
    </div>
  </div>`
}

const GAME_CSS = `
.game{position:absolute;inset:0;background:linear-gradient(160deg,${C.bgTop} 0%,${C.bgMid} 60%,${C.bgBot} 100%);font-family:'Arial Black',Arial,sans-serif;overflow:hidden}
.game .mute{position:absolute;right:26px;top:14px;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.9);border:2px solid ${C.gold}}
.game .mute::before{content:'';position:absolute;left:9px;top:11px;width:5px;height:9px;background:${C.windowEdge}}
.game .mute::after{content:'';position:absolute;left:12px;top:9px;border-left:7px solid ${C.windowEdge};border-top:6px solid transparent;border-bottom:6px solid transparent}
.game .hud{position:absolute;left:0;right:0;top:48px;text-align:center;font-size:30px;color:#fff;font-weight:900;-webkit-text-stroke:1.5px ${C.window}}
.game .best{position:absolute;left:0;right:0;top:92px;text-align:center;font-size:16px;color:${C.sub};font-family:Arial,sans-serif}
.game .glow{position:absolute;transform:translate(-50%,-50%);width:340px;height:300px;border-radius:50%;
  background:radial-gradient(closest-side, ${C.amber}cc 0%, ${C.amber}55 38%, ${C.amber}00 72%);opacity:.5}
.game .combo{position:absolute;left:0;right:0;text-align:center;font-size:26px;color:${C.combo};font-weight:900;-webkit-text-stroke:1px ${C.window}}
.game .reel{position:absolute;border-radius:22px;
  background:linear-gradient(180deg,${C.goldHi} 0%, ${C.gold} 14%, ${C.goldMid} 100%);
  box-shadow:0 10px 34px rgba(0,0,0,.55), inset 0 0 0 6px ${C.goldMid};padding:16px}
.game .reel::before{content:'';position:absolute;inset:16px;border-radius:12px;background:${C.window};border:3px solid ${C.windowEdge}}
.game .band{position:absolute;left:20px;right:20px;top:50%;transform:translateY(-50%);height:68px;background:rgba(106,63,176,.18);border-radius:4px}
.game .payline{position:absolute;left:22px;right:22px;top:50%;height:2px;background:${C.payline};opacity:.85}
.game .rivet{position:absolute;width:8px;height:8px;border-radius:50%;background:${C.rivet}}
.game .num{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font-size:92px;font-weight:900;-webkit-text-stroke:8px ${C.window};paint-order:stroke fill;letter-spacing:2px}
.game .target{position:absolute;left:0;right:0;text-align:center;font-size:30px;color:${C.target};font-weight:900;-webkit-text-stroke:3px ${C.window};paint-order:stroke fill}
.game .goPanel{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);width:290px;height:234px;background:${C.panelBg};border:3px solid ${C.gold};border-radius:22px;box-shadow:0 14px 30px rgba(0,0,0,.5)}
.game .goTitle{position:absolute;left:0;right:0;top:22px;text-align:center;font-size:30px;color:${C.target};font-weight:900;-webkit-text-stroke:2px #fff;paint-order:stroke fill}
.game .goScore{position:absolute;left:0;right:0;top:64px;text-align:center;font-size:48px;color:${C.scoreVal};font-weight:900}
.game .goRound{position:absolute;left:0;right:0;top:122px;text-align:center;font-size:16px;color:${C.sub};font-family:Arial,sans-serif}
.game .goBest{position:absolute;left:0;right:0;top:146px;text-align:center;font-size:15px;color:${C.sub};font-family:Arial,sans-serif}
.game .goBadge{position:absolute;right:14px;top:14px;background:${C.target};color:#fff;font-size:16px;font-weight:900;padding:3px 8px;border-radius:6px;transform:rotate(-12deg)}
.game .goRestart{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);background:${C.restart};color:#fff;font-size:18px;font-weight:900;padding:8px 16px;border-radius:8px;white-space:nowrap}
.game .goCont{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);background:${C.cont};color:#fff;font-size:16px;font-weight:900;padding:6px 14px;border-radius:8px;white-space:nowrap}
`

const W = 1242, H = 2208
function frame({ headTop, headBot, sub, inner, theme }) {
  return `<!doctype html><meta charset=utf-8><style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;font-family:'Apple SD Gothic Neo','Pretendard',sans-serif;-webkit-font-smoothing:antialiased}
.wrap{width:${W}px;height:${H}px;position:relative;overflow:hidden;background:${theme}}
.spark{position:absolute;inset:0;background-image:radial-gradient(circle, rgba(255,209,63,.18) 1.5px, transparent 2px);background-size:60px 60px;opacity:.5}
.copy{position:absolute;left:0;right:0;top:108px;text-align:center;padding:0 70px;z-index:2}
.title{color:#fff;font-weight:900;font-size:96px;line-height:1.1;letter-spacing:-3px;text-shadow:0 6px 30px rgba(0,0,0,.45)}
.title b{color:${C.gold}}
.sub{color:#e7d6ff;font-weight:700;font-size:42px;margin-top:26px;text-shadow:0 3px 16px rgba(0,0,0,.4)}
.phone{position:absolute;left:50%;bottom:-150px;transform:translateX(-50%);
 width:760px;background:#05030c;border-radius:62px;padding:18px;box-shadow:0 50px 100px rgba(0,0,0,.55), 0 0 0 3px ${C.goldMid}66}
.screen{width:724px;height:1287px;border-radius:48px;overflow:hidden;position:relative;background:${C.bgBot}}
.notch{position:absolute;top:34px;left:50%;transform:translateX(-50%);width:150px;height:30px;background:#05030c;border-radius:0 0 18px 18px;z-index:9}
${GAME_CSS}
</style><div class=wrap><div class=spark></div>
 <div class=copy><div class=title>${headTop}<br><b>${headBot}</b></div><div class=sub>${sub}</div></div>
 <div class=phone><div class=notch></div><div class=screen>${inner}</div></div>
</div>`
}

const T1 = `radial-gradient(120% 80% at 50% -10%, #6a3fb0 0%, #2a1450 45%, #0c0617 100%)`
const T2 = `radial-gradient(120% 80% at 50% -10%, #ffb13f 0%, #7a3fd0 40%, #140a23 100%)`
const T3 = `radial-gradient(120% 80% at 50% -10%, #7cff8a 0%, #2a8a52 38%, #0c2018 100%)`
const T4 = `radial-gradient(120% 80% at 50% -10%, #ff4d6d 0%, #7a2440 40%, #0c0617 100%)`

const SCREENS = [
  // 1) slot spinning fast — number mid-spin, gold, target shown, HUD round 3
  { headTop: '숫자가', headBot: '미친 듯이 돈다', sub: '0과 100 사이를 빠르게', theme: T1,
    inner: gameScreen({ number: '73', numColor: C.numGold, target: '목표 41', combo: '', hud: '라운드 3  ·  280', best: 1240 }) },
  // 2) near-target stop — number green, target dimmed, "탭!" feeling
  { headTop: '목표에서', headBot: '딱 멈춰라', sub: '단 한 번의 탭', theme: T2,
    inner: gameScreen({ number: '41', numColor: C.numGreen, target: '목표 41', combo: '', hud: '라운드 5  ·  620', best: 1240 }) },
  // 3) PERFECT combo burst
  { headTop: '퍼펙트!', headBot: '콤보 폭발', sub: '정확히 맞히면 보너스 최대 10배', theme: T3,
    inner: gameScreen({ number: '58', numColor: C.numGreen, target: '목표 58', combo: '퍼펙트! 4 콤보  +400', hud: '라운드 8  ·  1860', best: 1240 }) },
  // 4) best record / game over panel
  { headTop: '최고기록에', headBot: '도전', sub: '어제의 나를 이겨라', theme: T4,
    inner: gameScreen({ number: '92', numColor: C.target, target: '', combo: '', hud: '', best: 1240, dimNumber: true,
      panel: { score: 2150, round: 11, best: 2150, record: true } }) },
]

// ---- Feature graphic 1024x500 ----
const FEATURE = `<!doctype html><meta charset=utf-8><style>
*{margin:0;box-sizing:border-box}
body{width:1024px;height:500px;overflow:hidden;font-family:'Apple SD Gothic Neo',sans-serif;
 background:radial-gradient(120% 130% at 18% 0%, #6a3fb0 0%, #2a1450 42%, #0c0617 100%);position:relative;color:#fff}
.spark{position:absolute;inset:0;background-image:radial-gradient(circle, rgba(255,209,63,.16) 1.4px, transparent 2px);background-size:54px 54px;opacity:.55}
.t{position:absolute;left:78px;top:50%;transform:translateY(-50%);z-index:2}
.title{font-size:96px;font-weight:900;letter-spacing:-2px;line-height:1}
.title .g{color:${C.gold}}
.sub{font-size:30px;color:${C.sub};margin-top:18px;font-weight:700}
.reel{position:absolute;right:88px;top:50%;transform:translateY(-50%);width:300px;height:200px;border-radius:24px;
 background:linear-gradient(180deg,${C.goldHi} 0%, ${C.gold} 14%, ${C.goldMid} 100%);box-shadow:0 14px 40px rgba(0,0,0,.5), inset 0 0 0 6px ${C.goldMid};
 z-index:2}
.win{position:absolute;inset:16px;border-radius:14px;background:${C.window};border:3px solid ${C.windowEdge};display:flex;align-items:center;justify-content:center}
.win .n{font-size:104px;font-weight:900;color:${C.numGreen};-webkit-text-stroke:8px ${C.window};paint-order:stroke fill;font-family:'Arial Black',sans-serif}
.pl{position:absolute;left:22px;right:22px;top:50%;height:3px;background:${C.payline};opacity:.85}
.glow{position:absolute;right:60px;top:50%;transform:translate(40%,-50%);width:420px;height:420px;border-radius:50%;
 background:radial-gradient(closest-side,${C.amber}55,${C.amber}00 70%);z-index:1}
</style><div class=spark></div>
<div class=glow></div>
<div class=t><div class=title><span class=g>숫자</span> 멈추기<br>챌린지</div><div class=sub>목표에서 딱 멈추는 반응속도 게임</div></div>
<div class=reel><div class=win><div class=n>0</div><div class=pl></div></div></div>`

// ---- Icon 512 ----
const ICON = `<!doctype html><meta charset=utf-8><style>
*{margin:0;box-sizing:border-box}
body{width:512px;height:512px;overflow:hidden}
.bg{width:512px;height:512px;background:radial-gradient(80% 80% at 50% 32%, #3a1f6b 0%, #140a23 60%, #0c0617 100%);
 display:flex;align-items:center;justify-content:center;position:relative}
.glow{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);width:380px;height:380px;border-radius:50%;
 background:radial-gradient(closest-side,${C.amber}66,${C.amber}00 70%)}
.reel{position:relative;width:360px;height:240px;border-radius:40px;
 background:linear-gradient(180deg,${C.goldHi} 0%, ${C.gold} 14%, ${C.goldMid} 100%);
 box-shadow:0 16px 40px rgba(0,0,0,.5), inset 0 0 0 9px ${C.goldMid}}
.win{position:absolute;inset:22px;border-radius:22px;background:${C.window};border:4px solid ${C.windowEdge};display:flex;align-items:center;justify-content:center}
.n{font-size:150px;font-weight:900;color:${C.numGreen};font-family:'Arial Black',sans-serif;-webkit-text-stroke:10px ${C.window};paint-order:stroke fill;line-height:1}
.pl{position:absolute;left:30px;right:30px;top:50%;height:5px;background:${C.payline};opacity:.9;border-radius:3px}
.rivet{position:absolute;width:14px;height:14px;border-radius:50%;background:${C.rivet}}
</style><div class=bg><div class=glow></div>
<div class=reel>
 <div class=win><div class=n>0</div><div class=pl></div></div>
 <div class=rivet style="left:16px;top:16px"></div>
 <div class=rivet style="right:16px;top:16px"></div>
 <div class=rivet style="left:16px;bottom:16px"></div>
 <div class=rivet style="right:16px;bottom:16px"></div>
</div></div>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
for (let i = 0; i < SCREENS.length; i++) {
  await page.setContent(frame(SCREENS[i]), { waitUntil: 'load' })
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${OUT}screen-${i + 1}.png`, clip: { x: 0, y: 0, width: W, height: H } })
}
await page.setViewportSize({ width: 1024, height: 500 })
await page.setContent(FEATURE, { waitUntil: 'load' }); await page.waitForTimeout(150)
await page.screenshot({ path: `${OUT}feature-1024x500.png`, clip: { x: 0, y: 0, width: 1024, height: 500 } })
await page.setViewportSize({ width: 512, height: 512 })
await page.setContent(ICON, { waitUntil: 'load' }); await page.waitForTimeout(150)
await page.screenshot({ path: `${OUT}icon-512.png`, clip: { x: 0, y: 0, width: 512, height: 512 } })
await browser.close()
console.log('DONE assets in', OUT)
