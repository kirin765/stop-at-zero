import Phaser from 'phaser'
import { GAME_WIDTH, GAME_HEIGHT } from '../config'
import { buildTextures, REEL_H } from '../textures'
import {
  initAudio,
  resumeAudio,
  isMuted,
  toggleMute,
  playFlap,
  playScore,
  playMilestone,
  playCrash,
  playSwoosh,
  playButton,
} from '../audio'
import { initAds, onGameOver as adGameOver, showRewarded } from '../ads'
import { t as tr } from '../i18n'
import { Capacitor } from '@capacitor/core'

const BEST_KEY = 'stopatzero.best'
const CENTER_X = GAME_WIDTH / 2
const REEL_Y = GAME_HEIGHT * 0.42
const MAX_VAL = 100
// Allowed error to survive a round; tighter as rounds rise (handled in get tolerance()).
const BASE_TOLERANCE = 6

export class GameScene extends Phaser.Scene {
  private reel!: Phaser.GameObjects.Image
  private glow!: Phaser.GameObjects.Image
  private numberText!: Phaser.GameObjects.Text
  private targetText!: Phaser.GameObjects.Text
  private hudText!: Phaser.GameObjects.Text
  private comboText!: Phaser.GameObjects.Text
  private muteBtn!: Phaser.GameObjects.Image
  private titleGroup!: Phaser.GameObjects.Container

  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter
  private confetti!: Phaser.GameObjects.Particles.ParticleEmitter

  private tickEvent?: Phaser.Time.TimerEvent

  private state: 'ready' | 'rolling' | 'dead' = 'ready'
  private current = 0
  private dir = 1
  private target = 0
  private round = 0
  private score = 0
  private combo = 0
  private best = 0
  private deadAt = 0
  private reviveUsed = false
  private settling = false

  constructor() {
    super('game')
  }

  preload() {
    buildTextures(this)
  }

  create() {
    initAudio()
    this.state = 'ready'
    this.round = 0
    this.score = 0
    this.combo = 0
    this.reviveUsed = false
    this.best = Number(localStorage.getItem(BEST_KEY) || 0)

    this.add.image(CENTER_X, GAME_HEIGHT / 2, 'bg').setDepth(0)
    this.cameras.main.fadeIn(300, 10, 6, 20)

    this.glow = this.add.image(CENTER_X, REEL_Y, 'glow').setDepth(1).setAlpha(0.5)
    this.tweens.add({ targets: this.glow, alpha: 0.25, scale: 0.92, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' })

    this.reel = this.add.image(CENTER_X, REEL_Y, 'reel').setDepth(4)

    this.numberText = this.add
      .text(CENTER_X, REEL_Y, '0', {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '92px',
        color: '#ffd23f',
        stroke: '#0a0614',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(6)

    this.targetText = this.add
      .text(CENTER_X, REEL_Y + REEL_H / 2 + 34, '', {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '30px',
        color: '#ff4d6d',
        stroke: '#0a0614',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(6)
      .setAlpha(0)

    this.sparks = this.add
      .particles(0, 0, 'spark', {
        speed: { min: 80, max: 240 },
        scale: { start: 0.9, end: 0 },
        lifespan: 520,
        blendMode: 'ADD',
        emitting: false,
      })
      .setDepth(9)
    this.confetti = this.add
      .particles(0, 0, 'conf', {
        speed: { min: 160, max: 420 },
        angle: { min: 200, max: 340 },
        scale: { start: 1, end: 0.2 },
        rotate: { min: 0, max: 360 },
        tint: [0xff4d6d, 0x4dd2ff, 0xffd23f, 0x7cff8a],
        lifespan: 1100,
        gravityY: 520,
        emitting: false,
      })
      .setDepth(10)

    this.buildHud()
    this.buildReadyScreen()
    this.buildMuteButton()

    this.input.on('pointerdown', this.onPointer, this)

    void initAds()
  }

  private buildHud() {
    this.hudText = this.add
      .text(CENTER_X, 64, '', {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '30px',
        color: '#ffffff',
        stroke: '#0a0614',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setAlpha(0)
    this.add
      .text(CENTER_X, 100, tr.best(this.best), {
        fontFamily: 'Arial, sans-serif',
        fontSize: '16px',
        color: '#b69ce0',
      })
      .setOrigin(0.5)
      .setDepth(20)
    this.comboText = this.add
      .text(CENTER_X, REEL_Y - REEL_H / 2 - 28, '', {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '26px',
        color: '#7cff8a',
        stroke: '#0a0614',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setAlpha(0)
  }

  private buildReadyScreen() {
    this.titleGroup = this.add.container(0, 0).setDepth(21)
    const title = this.add
      .text(CENTER_X, GAME_HEIGHT * 0.2, tr.title, {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '44px',
        color: '#ffd23f',
        stroke: '#0a0614',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
    const hint = this.add
      .text(CENTER_X, GAME_HEIGHT * 0.74, tr.tapToStart, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '22px',
        color: '#ffffff',
        stroke: '#0a0614',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
    const sub = this.add
      .text(CENTER_X, GAME_HEIGHT * 0.8, tr.tapToStop, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '17px',
        color: '#b69ce0',
      })
      .setOrigin(0.5)
    this.titleGroup.add([title, hint, sub])
    this.tweens.add({ targets: title, y: title.y - 10, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    this.tweens.add({ targets: hint, alpha: 0.25, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
  }

  private buildMuteButton() {
    this.muteBtn = this.add
      .image(GAME_WIDTH - 26, 28, isMuted() ? 'speaker_off' : 'speaker_on')
      .setDepth(30)
      .setInteractive({ useHandCursor: true })
    this.muteBtn.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event?.stopPropagation?.()
      const m = toggleMute()
      this.muteBtn.setTexture(m ? 'speaker_off' : 'speaker_on')
      if (!m) {
        resumeAudio()
        playButton()
      }
      this.tweens.add({ targets: this.muteBtn, scale: 0.85, duration: 80, yoyo: true })
    })
  }

  // ----- input -----

  private onPointer(pointer: Phaser.Input.Pointer) {
    if (this.muteBtn.getBounds().contains(pointer.x, pointer.y)) return
    resumeAudio()
    if (this.state === 'dead') {
      if (this.time.now - this.deadAt > 500) this.restart()
      return
    }
    if (this.state === 'ready') {
      this.startGame()
      return
    }
    if (this.state === 'rolling' && !this.settling) this.stopReel()
  }

  private startGame() {
    this.state = 'rolling'
    this.round = 0
    this.score = 0
    this.combo = 0
    this.tweens.add({
      targets: this.titleGroup,
      alpha: 0,
      y: -30,
      duration: 220,
      onComplete: () => this.titleGroup.destroy(),
    })
    this.tweens.add({ targets: this.hudText, alpha: 1, duration: 200 })
    this.nextRound()
  }

  // ----- difficulty curve -----

  // ms between number ticks — faster (smaller) each round.
  private get tickDelay() {
    return Math.max(34, 120 - this.round * 6)
  }
  // step size the reel jumps each tick — grows so the number "flickers" harder.
  private get tickStep() {
    return 1 + Math.min(Math.floor(this.round / 3), 4)
  }
  private get tolerance() {
    return Math.max(2, BASE_TOLERANCE - Math.floor(this.round / 4))
  }

  private nextRound() {
    this.settling = false
    this.round++
    this.target = Phaser.Math.Between(8, MAX_VAL - 8)
    this.current = Phaser.Math.Between(0, MAX_VAL)
    this.dir = Math.random() < 0.5 ? 1 : -1

    this.targetText.setText(tr.target(this.target)).setAlpha(0)
    this.tweens.add({ targets: this.targetText, alpha: 1, duration: 180 })
    this.hudText.setText(`${tr.round(this.round)}  ·  ${this.score}`)

    this.tickEvent?.remove()
    this.tickEvent = this.time.addEvent({
      delay: this.tickDelay,
      loop: true,
      callback: this.tick,
      callbackScope: this,
    })
    this.state = 'rolling'
  }

  private tick() {
    this.current += this.dir * this.tickStep
    if (this.current >= MAX_VAL) {
      this.current = MAX_VAL
      this.dir = -1
    } else if (this.current <= 0) {
      this.current = 0
      this.dir = 1
    }
    this.numberText.setText(String(this.current))
    // proximity color cue: warmer as it nears the target
    const off = Math.abs(this.current - this.target)
    this.numberText.setColor(off <= this.tolerance ? '#7cff8a' : '#ffd23f')
  }

  private stopReel() {
    this.tickEvent?.remove()
    this.tickEvent = undefined
    playFlap()

    const off = Math.abs(this.current - this.target)
    this.targetText.setAlpha(0.5)

    // number-stop snap pop
    this.tweens.add({ targets: this.numberText, scale: 1.25, duration: 90, yoyo: true, ease: 'Quad.out' })
    this.tweens.add({ targets: this.reel, scale: 1.04, duration: 90, yoyo: true })

    if (off > this.tolerance) {
      this.die(off)
      return
    }

    // survived — award points
    if (off === 0) {
      this.combo++
      const bonus = 100 * Math.min(this.combo, 10)
      this.score += bonus
      this.flashPerfect(bonus)
    } else {
      this.combo = 0
      const gained = Math.max(5, (this.tolerance - off + 1) * 10)
      this.score += gained
      playScore(0)
      this.sparks.explode(8, CENTER_X, REEL_Y)
      this.showCombo('')
    }

    this.hudText.setText(`${tr.round(this.round)}  ·  ${this.score}`)
    // settle gap: ignore taps until the next round arms
    this.settling = true
    this.time.delayedCall(460, () => {
      if (this.state !== 'dead') this.nextRound()
    })
  }

  private flashPerfect(bonus: number) {
    playMilestone()
    this.cameras.main.flash(160, 255, 210, 80)
    this.sparks.explode(18, CENTER_X, REEL_Y)
    this.confetti.explode(28, CENTER_X, REEL_Y - REEL_H / 2)
    const label = this.combo > 1 ? `${tr.perfect} ${tr.combo(this.combo)}` : tr.perfect
    this.showCombo(`${label}  +${bonus}`)
    this.tweens.add({ targets: this.numberText, scale: 1.5, duration: 140, yoyo: true, ease: 'Back.out' })
  }

  private showCombo(text: string) {
    if (!text) {
      this.comboText.setAlpha(0)
      return
    }
    this.comboText.setText(text).setAlpha(1).setScale(0.6)
    this.tweens.add({ targets: this.comboText, scale: 1, duration: 220, ease: 'Back.out' })
    this.tweens.add({ targets: this.comboText, alpha: 0, delay: 700, duration: 300 })
  }

  // ----- death & game over -----

  private die(off: number) {
    if (this.state === 'dead') return
    this.state = 'dead'
    this.deadAt = this.time.now
    this.tickEvent?.remove()
    this.tickEvent = undefined
    this.combo = 0
    playCrash()
    this.cameras.main.shake(240, 0.014)
    this.cameras.main.flash(150, 255, 60, 90)
    this.numberText.setColor('#ff4d6d')
    this.showCombo(tr.off(off))
    this.showGameOver()
  }

  private showGameOver() {
    playSwoosh()
    void adGameOver()

    const isRecord = this.score > this.best
    if (isRecord) {
      this.best = this.score
      localStorage.setItem(BEST_KEY, String(this.best))
    }

    const canRevive = !this.reviveUsed && Capacitor.isNativePlatform()
    const panel = this.add.container(CENTER_X, GAME_HEIGHT * 0.46).setDepth(25).setScale(0)

    const w = 290
    const h = canRevive ? 280 : 234
    const g = this.add.graphics()
    g.fillStyle(0x000000, 0.3)
    g.fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, 22)
    g.fillStyle(0x21143b, 1)
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 22)
    g.lineStyle(3, 0xffd23f, 1)
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 22)

    const over = this.add
      .text(0, -h / 2 + 34, tr.gameOver, {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '30px',
        color: '#ff4d6d',
        stroke: '#ffffff',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
    const scoreVal = this.add
      .text(0, -h / 2 + 88, String(this.score), {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '48px',
        color: '#ffe680',
      })
      .setOrigin(0.5)
    const detail = this.add
      .text(0, -h / 2 + 124, tr.round(this.round), {
        fontFamily: 'Arial, sans-serif',
        fontSize: '16px',
        color: '#b69ce0',
      })
      .setOrigin(0.5)
    const bestLabel = this.add
      .text(0, -h / 2 + 150, tr.best(this.best), { fontFamily: 'Arial, sans-serif', fontSize: '15px', color: '#b69ce0' })
      .setOrigin(0.5)

    panel.add([g, over, scoreVal, detail, bestLabel])

    if (isRecord) {
      const badge = this.add
        .text(w / 2 - 40, -h / 2 + 30, tr.newRecord, {
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: '18px',
          color: '#ffffff',
          backgroundColor: '#ff4d6d',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setAngle(-12)
      panel.add(badge)
      this.tweens.add({ targets: badge, scale: 1.15, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
      this.confetti.explode(36, CENTER_X, GAME_HEIGHT * 0.3)
    }

    const restartY = canRevive ? h / 2 - 28 : h / 2 - 34
    const restart = this.add
      .text(0, restartY, tr.restart, {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '20px',
        color: '#ffffff',
        backgroundColor: '#7a3fd0',
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
    panel.add(restart)
    this.tweens.add({ targets: restart, scale: 1.06, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' })

    if (canRevive) {
      const cont = this.add
        .text(0, h / 2 - 74, tr.continueAd, {
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: '18px',
          color: '#ffffff',
          backgroundColor: '#2ec27e',
          padding: { x: 14, y: 7 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
      cont.on('pointerdown', async (p: Phaser.Input.Pointer) => {
        p.event?.stopPropagation?.()
        playButton()
        const ok = await showRewarded()
        if (ok) this.revive(panel)
      })
      panel.add(cont)
    }

    this.tweens.add({ targets: panel, scale: 1, duration: 380, ease: 'Back.out' })
  }

  private revive(panel: Phaser.GameObjects.Container) {
    this.reviveUsed = true
    panel.destroy()
    this.numberText.setColor('#ffd23f')
    this.nextRound()
  }

  private restart() {
    playButton()
    playFlap()
    this.cameras.main.fadeOut(200, 10, 6, 20)
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart())
  }
}
