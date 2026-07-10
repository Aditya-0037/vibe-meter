import Phaser from 'phaser';
import { FONT, TEXT, TOKENS, TYPE, prefersReducedMotion } from '../config';

export type DialMode = 'interactive' | 'locked' | 'readonly';

export class DialGauge extends Phaser.GameObjects.Container {
  private arcGfx: Phaser.GameObjects.Graphics;
  private gapGfx: Phaser.GameObjects.Graphics;
  private needleGfx: Phaser.GameObjects.Graphics;
  private crowdNeedleGfx: Phaser.GameObjects.Graphics;
  private tipGlow: Phaser.GameObjects.Arc;
  private connectorGfx: Phaser.GameObjects.Graphics;
  private valueText: Phaser.GameObjects.Text;
  private cx: number;
  private cy: number;
  private radius: number;
  private value = 50;
  private crowdValue: number | null = null;
  private mode: DialMode = 'interactive';
  private betIntensity = 1;
  private pulseTween: Phaser.Tweens.Tween | undefined;
  private jitterEvent: Phaser.Time.TimerEvent | undefined;
  private dragZone: Phaser.GameObjects.Zone;

  constructor(scene: Phaser.Scene, x: number, y: number, radius: number, mode: DialMode = 'interactive') {
    super(scene, x, y);
    this.cx = 0;
    this.cy = radius * 0.15;
    this.radius = radius;
    this.mode = mode;

    this.arcGfx = scene.add.graphics();
    this.gapGfx = scene.add.graphics();
    this.connectorGfx = scene.add.graphics();
    this.needleGfx = scene.add.graphics();
    this.crowdNeedleGfx = scene.add.graphics();
    this.tipGlow = scene.add.circle(0, 0, 8, TOKENS.hiveAmber, 0);
    this.valueText = scene.add
      .text(0, radius * 0.55, '50', {
        fontFamily: FONT.mono,
        fontSize: TYPE.dialReading,
        color: TEXT.high,
        fontStyle: '500',
      })
      .setOrigin(0.5);

    this.dragZone = scene.add.zone(0, this.cy - radius * 0.4, radius * 2.5, radius * 1.6);
    // connectorGfx sits below needleGfx/tipGlow so the needle's pivot always
    // renders on top of the stem linking it down to valueText.
    this.add([this.arcGfx, this.gapGfx, this.connectorGfx, this.needleGfx, this.crowdNeedleGfx, this.tipGlow, this.valueText, this.dragZone]);

    if (mode === 'interactive') {
      this.dragZone.setInteractive({ draggable: true, useHandCursor: true });
      scene.input.setDraggable(this.dragZone);
      
      this.dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.setValueFromPoint(pointer.x - this.x, pointer.y - this.y);
      });
      
      this.dragZone.on('drag', (pointer: Phaser.Input.Pointer) => {
        this.setValueFromPoint(pointer.x - this.x, pointer.y - this.y);
      });
    }

    this.redraw();
    scene.add.existing(this);
  }

  setBetIntensity(mult: number) {
    this.betIntensity = mult;
    this.redraw();
  }

  setMode(mode: DialMode) {
    this.mode = mode;
    if (mode === 'locked') this.startPulse();
    else this.stopPulse();
    this.redraw();
  }

  getValue() {
    return this.value;
  }

  setValue(v: number, updateLabel = true) {
    this.value = Phaser.Math.Clamp(Math.round(v), 0, 100);
    if (updateLabel) this.valueText.setText(String(this.value));
    this.redraw();
  }

  setValueFromPoint(localX: number, localY: number) {
    const dx = localX - this.cx;
    const dy = localY - this.cy;
    let angle = Math.atan2(dy, dx);
    if (angle > 0) angle = 0;
    if (angle < -Math.PI) angle = -Math.PI;
    this.setValue(((angle + Math.PI) / Math.PI) * 100);
  }

  valueToAngle(v: number) {
    return -Math.PI + (v / 100) * Math.PI;
  }

  angleToPoint(angle: number, len = this.radius) {
    return { x: this.cx + Math.cos(angle) * len, y: this.cy + Math.sin(angle) * len };
  }

  startPulse() {
    this.stopPulse();
    if (prefersReducedMotion()) return;
    this.pulseTween = this.scene.tweens.add({
      targets: this.tipGlow,
      alpha: { from: 0.35, to: 1 },
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  stopPulse() {
    this.pulseTween?.stop();
    this.pulseTween = undefined;
    this.tipGlow.setAlpha(0);
  }

  startJitter() {
    this.stopJitter();
    if (prefersReducedMotion()) return;
    this.jitterEvent = this.scene.time.addEvent({
      delay: 60,
      loop: true,
      callback: () => {
        const jitter = (Math.random() - 0.5) * 4;
        this.drawNeedle(this.needleGfx, this.value + jitter * 0.5, TOKENS.hiveAmber, 2.5);
      },
    });
  }

  stopJitter() {
    this.jitterEvent?.destroy();
    this.jitterEvent = undefined;
    this.redraw();
  }

  sweepCrowdNeedle(toValue: number, duration = 600): Promise<void> {
    this.crowdValue = 0;
    const proxy = { v: 0 };
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: proxy,
        v: toValue,
        duration: prefersReducedMotion() ? 200 : duration,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          this.crowdValue = proxy.v;
          this.drawNeedle(this.crowdNeedleGfx, proxy.v, 0xedeaf6, 2, 0xffffff);
          this.redrawArc();
        },
        onComplete: () => resolve(),
      });
    });
  }

  fillGap(color: number) {
    if (this.crowdValue == null) return;
    const v1 = Math.min(this.value, this.crowdValue);
    const v2 = Math.max(this.value, this.crowdValue);
    this.gapGfx.clear();
    for (let i = 0; i <= 40; i++) {
      const v = v1 + ((v2 - v1) * i) / 40;
      const p1 = this.angleToPoint(this.valueToAngle(v), this.radius - 14);
      const p2 = this.angleToPoint(this.valueToAngle(v + 0.5), this.radius - 14);
      this.gapGfx.lineStyle(6, color, 0.85);
      this.gapGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
    }
  }

  private drawNeedle(g: Phaser.GameObjects.Graphics, v: number, color: number, width: number, tipColor?: number) {
    g.clear();
    const angle = this.valueToAngle(v);
    const inner = this.angleToPoint(angle, 18);
    const outer = this.angleToPoint(angle, this.radius - 8);
    g.lineStyle(width, color, 1);
    g.lineBetween(inner.x, inner.y, outer.x, outer.y);
    g.fillStyle(tipColor ?? color, 1);
    g.fillCircle(outer.x, outer.y, width + 1);
  }

  /**
   * Colored fill always stops at the current value (0-60 segment index maps
   * to 0-100) and is a gradient from cool violet (low readings) to hot amber
   * (high readings) — the fill's length AND its color both track the needle,
   * in every mode. The `mode === 'interactive'` guard used to gate this on
   * interactive mode only, so locked/readonly dials always rendered the full
   * 0-100 rainbow regardless of value; that's fixed by applying the same
   * value-cutoff everywhere and only using mode to control line thickness.
   */
  private redrawArc() {
    this.arcGfx.clear();
    const dim = this.mode === 'locked' ? 0.55 : 1;
    for (let i = 0; i <= 60; i++) {
      const v = (i / 60) * 100;
      if (v > this.value) continue;
      const a1 = this.valueToAngle(v);
      const a2 = this.valueToAngle(v + 100 / 60);
      const p1 = this.angleToPoint(a1, this.radius - 10);
      const p2 = this.angleToPoint(a2, this.radius - 10);
      const t = v / 100;
      const inten = Math.min(1, 0.4 + this.betIntensity * 0.2);
      const r = Math.floor(0x1e + (0xf5 - 0x1e) * t * inten);
      const g = Math.floor(0x1b + (0xa6 - 0x1b) * t * inten);
      const b = Math.floor(0x2e + (0x23 - 0x2e) * t * 0.3);
      this.arcGfx.lineStyle(7 * dim, (r << 16) | (g << 8) | b, 0.9);
      this.arcGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
    }
    this.arcGfx.lineStyle(2, TOKENS.hairline, 0.9);
    this.arcGfx.beginPath();
    this.arcGfx.arc(this.cx, this.cy, this.radius - 10, -Math.PI, 0, false);
    this.arcGfx.strokePath();
  }

  /**
   * Thin stem from the needle's pivot hub straight down to valueText, so the
   * big numeric readout reads as "coming from" the needle instead of floating
   * as an unrelated label below the dial. The needle only ever sweeps through
   * the upper hemisphere (angle in [-PI, 0]), so a straight vertical drop from
   * the hub never crosses the needle itself at any value.
   */
  private drawConnector() {
    this.connectorGfx.clear();
    const dim = this.mode === 'locked' ? 0.55 : 1;
    const color = TOKENS.hiveAmber;
    const hubR = 3;
    const lineTop = this.cy + hubR + 2;
    const lineBottom = this.valueText.y - this.valueText.height / 2 - 4;
    this.connectorGfx.fillStyle(color, 0.9 * dim);
    this.connectorGfx.fillCircle(this.cx, this.cy, hubR);
    if (lineBottom > lineTop) {
      this.connectorGfx.lineStyle(1.5, color, 0.45 * dim);
      this.connectorGfx.lineBetween(this.cx, lineTop, this.cx, lineBottom);
    }
  }

  redraw() {
    this.redrawArc();
    this.drawNeedle(this.needleGfx, this.value, TOKENS.hiveAmber, 2.5);
    if (this.crowdValue != null) {
      this.drawNeedle(this.crowdNeedleGfx, this.crowdValue, 0xedeaf6, 2, 0xffffff);
    } else {
      this.crowdNeedleGfx.clear();
    }
    const tip = this.angleToPoint(this.valueToAngle(this.value), this.radius - 8);
    this.tipGlow.setPosition(tip.x, tip.y);
    this.drawConnector();
  }
}
