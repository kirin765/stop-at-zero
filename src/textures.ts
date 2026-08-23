import Phaser from 'phaser'
import { GAME_WIDTH, GAME_HEIGHT } from './config'

export const REEL_W = 280
export const REEL_H = 180

type G = Phaser.GameObjects.Graphics

function tex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: G) => void) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false)
  draw(g)
  g.generateTexture(key, w, h)
  g.destroy()
}

function starPoints(cx: number, cy: number, outer: number, inner: number, points = 5): number[] {
  const pts: number[] = []
  const step = Math.PI / points
  let a = -Math.PI / 2
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
    a += step
  }
  return pts
}

function toPoints(flat: number[]): Phaser.Math.Vector2[] {
  const out: Phaser.Math.Vector2[] = []
  for (let i = 0; i < flat.length; i += 2) out.push(new Phaser.Math.Vector2(flat[i], flat[i + 1]))
  return out
}

function softCircle(g: G, cx: number, cy: number, r: number, color: number, steps = 8) {
  for (let i = steps; i >= 1; i--) {
    g.fillStyle(color, 0.16 * (1 - i / (steps + 2)) + 0.04)
    g.fillCircle(cx, cy, (r * i) / steps)
  }
}

export function buildTextures(scene: Phaser.Scene) {
  // ---- background: deep arcade gradient with vignette ----
  tex(scene, 'bg', GAME_WIDTH, GAME_HEIGHT, (g) => {
    g.fillGradientStyle(0x2a1450, 0x2a1450, 0x140a23, 0x0c0617, 1)
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT)
  })

  // ---- marquee glow behind the reel ----
  tex(scene, 'glow', 360, 300, (g) => {
    softCircle(g, 180, 150, 170, 0xffb13f, 12)
  })

  // ---- slot reel frame (gold cabinet bezel with dark display window) ----
  tex(scene, 'reel', REEL_W, REEL_H, (g) => {
    // outer gold bezel
    g.fillStyle(0xffd23f, 1)
    g.fillRoundedRect(0, 0, REEL_W, REEL_H, 22)
    g.fillStyle(0xc9971c, 1)
    g.fillRoundedRect(6, 6, REEL_W - 12, REEL_H - 12, 18)
    g.fillStyle(0xffe680, 0.9)
    g.fillRoundedRect(6, 6, REEL_W - 12, 10, 8)
    // inner display window
    g.fillStyle(0x0a0614, 1)
    g.fillRoundedRect(16, 16, REEL_W - 32, REEL_H - 32, 12)
    g.lineStyle(3, 0x3a1f6b, 1)
    g.strokeRoundedRect(16, 16, REEL_W - 32, REEL_H - 32, 12)
    // horizontal scanline highlight bands of the reel
    g.fillStyle(0x6a3fb0, 0.18)
    g.fillRect(20, REEL_H / 2 - 34, REEL_W - 40, 68)
    // center payline
    g.lineStyle(2, 0xff4d6d, 0.85)
    g.lineBetween(22, REEL_H / 2, REEL_W - 22, REEL_H / 2)
    // bezel rivets
    g.fillStyle(0xfff4c2, 0.95)
    ;[[14, 14], [REEL_W - 14, 14], [14, REEL_H - 14], [REEL_W - 14, REEL_H - 14]].forEach(([x, y]) =>
      g.fillCircle(x, y, 4),
    )
  })

  // ---- particles ----
  tex(scene, 'spark', 16, 16, (g) => softCircle(g, 8, 8, 7, 0xffffff, 6))
  tex(scene, 'star', 22, 22, (g) => {
    g.fillStyle(0xffe680, 1)
    g.fillPoints(toPoints(starPoints(11, 11, 10, 4)), true)
  })
  tex(scene, 'conf', 12, 12, (g) => {
    g.fillStyle(0xffffff, 1)
    g.fillRect(2, 2, 8, 8)
  })

  // ---- mute / sound icons ----
  const speaker = (key: string, on: boolean) =>
    tex(scene, key, 40, 40, (g) => {
      g.fillStyle(0xffffff, 0.9)
      g.fillCircle(20, 20, 17)
      g.lineStyle(2, 0xffd23f, 0.95)
      g.strokeCircle(20, 20, 17)
      g.fillStyle(0x3a1f6b, 1)
      g.fillRect(11, 16, 5, 9)
      g.beginPath()
      g.moveTo(15, 16)
      g.lineTo(22, 10)
      g.lineTo(22, 30)
      g.lineTo(15, 24)
      g.closePath()
      g.fillPath()
      if (on) {
        g.lineStyle(2.4, 0x3a1f6b, 1)
        g.beginPath()
        g.arc(24, 20, 5, -0.7, 0.7)
        g.strokePath()
        g.beginPath()
        g.arc(24, 20, 9, -0.7, 0.7)
        g.strokePath()
      } else {
        g.lineStyle(2.8, 0xff4d6d, 1)
        g.lineBetween(26, 14, 33, 26)
        g.lineBetween(33, 14, 26, 26)
      }
    })
  speaker('speaker_on', true)
  speaker('speaker_off', false)
}
