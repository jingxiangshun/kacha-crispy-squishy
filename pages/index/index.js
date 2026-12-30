const { ITEMS, CRACK_FREQ } = require('../../utils/data.js')
const store = require('../../utils/store.js')
const sound = require('../../utils/sound.js')

// 脆皮爆浆：图片本身就是脆皮外观。整图切成 5x5 碎片块，
// 按压 → 裂纹放射 + 咔嚓声震动 → 碎块剥落飞散露馅 → 爆浆流心 → 软芯慢回弹
// 「恢复原样」无限重玩；换款自动恢复。
const GRID = 5
const STAGE = 520 // rpx，与 index.wxss .crispy 尺寸一致
const TILE = STAGE / GRID
const MAX_POPPED = 6

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeShards(seed) {
  const rand = mulberry32(seed)
  const shards = []
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      const cx = (col + 0.5) / GRID * 100
      const cy = (row + 0.5) / GRID * 100
      const vx = cx - 50, vy = cy - 50
      const len = Math.hypot(vx, vy) || 1
      shards.push({
        id: row * GRID + col, col, row, cx, cy,
        left: col * TILE, top: row * TILE,
        imgLeft: -col * TILE, imgTop: -row * TILE,
        ux: vx / len, uy: vy / len,
        dx: (vx / len) * (120 + rand() * 90),
        dy: (vy / len) * (100 + rand() * 70) + 90,
        rot: Math.round(rand() * 80 - 40),
        popped: false, style: ''
      })
    }
  }
  // 剥落从随机焦点向外蔓延
  const fx = 32 + rand() * 36, fy = 32 + rand() * 36
  const order = shards
    .map(s => ({ id: s.id, score: Math.hypot(s.cx - fx, s.cy - fy) + rand() * 42 }))
    .sort((a, b) => a.score - b.score).map(s => s.id)
  return { shards, order }
}

function poppedFor(damage) {
  if (damage < 0.12) return 0
  return Math.min(MAX_POPPED, Math.round(((damage - 0.12) / 0.88) * MAX_POPPED))
}

let uid = 1

Page({
  data: {
    items: ITEMS, current: ITEMS[0], squeezed: false,
    count: 0, coins: 0, diamonds: 0, floaters: [],
    showUnlock: false, unlockItem: null, adDone: 0,
    // 脆皮爆浆状态
    phase: 'crispy', damage: 0, intactPct: 100,
    shards: [], cracks: [], particles: [],
    burstX: 50, burstY: 48, muted: false
  },
  onShow() { this.refresh() },
  onHide() { this.clearTimers() },
  onUnload() { this.clearTimers() },
  clearTimers() {
    if (this._holdTimer) { clearInterval(this._holdTimer); this._holdTimer = null }
    if (this._burstTimer) { clearTimeout(this._burstTimer); this._burstTimer = null }
  },
  refresh() {
    const s = store.getState()
    const current = ITEMS.find(i => i.id === s.currentId) || ITEMS[0]
    const items = ITEMS.map(i => Object.assign({}, i, { unlocked: store.isUnlocked(s, i.id) }))
    this.setData({ items, current, count: s.squeezeCount, coins: s.coins, diamonds: s.diamonds })
    if (!this.data.shards.length || this._shardItemId !== current.id) this.resetCrispy(false)
  },
  resetCrispy(withSound) {
    this.clearTimers()
    const { shards, order } = makeShards(Math.floor(Math.random() * 1e9))
    this._order = order
    this._shardItemId = this.data.current.id
    this.setData({
      phase: 'crispy', damage: 0, intactPct: 100,
      shards, cracks: [], particles: [], burstX: 50, burstY: 48, squeezed: false
    })
    if (withSound) {
      sound.restore()
      wx.vibrateShort({ type: 'light' })
      wx.showToast({ title: '恢复原样啦，再咔嚓捏碎它', icon: 'none' })
    }
  },
  onRestore() { this.resetCrispy(true) },
  toggleMute() {
    const muted = !this.data.muted
    sound.setMuted(muted)
    this.setData({ muted })
    wx.showToast({ title: muted ? '已静音' : '音效开', icon: 'none' })
  },

  // 触点换算成舞台百分比坐标
  touchPoint(e) {
    const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0])
    if (!t || !this._stageRect) return { x: 50, y: 48 }
    const r = this._stageRect
    const x = Math.min(92, Math.max(8, (t.clientX - r.left) / r.width * 100))
    const y = Math.min(92, Math.max(8, (t.clientY - r.top) / r.height * 100))
    return { x, y }
  },
  measureStage(cb) {
    wx.createSelectorQuery().select('.crispy').boundingClientRect(rect => {
      if (rect) this._stageRect = rect
      if (cb) cb()
    }).exec()
  },

  onSqueezeStart(e) {
    this.measureStage()
    this.setData({ squeezed: true })
    const p = this.touchPoint(e)
    this._lastPoint = p
    if (this.data.phase === 'crispy') {
      this.damageCrispy(p.x, p.y, 0.16 + Math.random() * 0.07)
      // 按住不放持续开裂（刚爆浆则不再设定时，避免清掉爆浆→软芯计时）
      if (this.data.phase !== 'crispy') return
      if (this._holdTimer) clearInterval(this._holdTimer)
      this._holdTimer = setInterval(() => {
        if (this.data.phase !== 'crispy' || !this.data.squeezed) return
        const q = this._lastPoint || { x: 50, y: 48 }
        this.damageCrispy(
          Math.min(92, Math.max(8, q.x + (Math.random() - 0.5) * 18)),
          Math.min(92, Math.max(8, q.y + (Math.random() - 0.5) * 18)),
          0.07 + Math.random() * 0.04)
      }, 380)
    } else {
      sound.squeak()
      wx.vibrateShort({ type: 'light' })
      this.spawnFloater(['软乎乎~', '慢回弹', '治愈', '再捏一下'][Math.floor(Math.random() * 4)])
    }
  },
  onSqueezeMove(e) { this._lastPoint = this.touchPoint(e) },
  onSqueezeEnd() {
    if (this._holdTimer) { clearInterval(this._holdTimer); this._holdTimer = null }
    if (!this.data.squeezed) return
    this.setData({ squeezed: false })
    const s = store.getState()
    s.squeezeCount += 1
    let bonus = false
    if (s.squeezeCount % 20 === 0) { s.coins += 5; bonus = true }
    store.save(s)
    this.setData({ count: s.squeezeCount, coins: s.coins })
    if (bonus) this.spawnFloater('+5 金币')
  },
  spawnFloater(text) {
    const id = uid++
    const left = 38 + Math.floor(Math.random() * 24)
    this.setData({ floaters: this.data.floaters.concat([{ id, left, text }]) })
    setTimeout(() => this.setData({ floaters: this.data.floaters.filter(f => f.id !== id) }), 1100)
  },

  damageCrispy(x, y, amount) {
    if (this.data.phase !== 'crispy') return
    const item = this.data.current
    const damage = Math.min(1, this.data.damage + amount)
    const freq = CRACK_FREQ[item.feel] || 1600

    // 裂纹：指尖处 6 条放射折线（每条两段，带抖动）
    const rand = mulberry32(Math.floor(Math.random() * 1e9))
    const rays = []
    const base = rand() * Math.PI * 2
    const len = (26 + damage * 58) // rpx
    for (let i = 0; i < 6; i++) {
      const ang = base + (i / 6) * Math.PI * 2 + (rand() - 0.5) * 0.55
      const l1 = len * (0.45 + rand() * 0.25)
      rays.push({ id: uid++, x, y, len: Math.round(l1), deg: Math.round(ang * 180 / Math.PI) })
      const mx = x + Math.cos(ang) * l1 / STAGE * 100
      const my = y + Math.sin(ang) * l1 / STAGE * 100
      rays.push({
        id: uid++, x: Math.round(mx * 10) / 10, y: Math.round(my * 10) / 10,
        len: Math.round(len - l1), deg: Math.round((ang + (rand() - 0.5) * 0.6) * 180 / Math.PI)
      })
    }
    const cracks = this.data.cracks.concat([{ id: uid++, x, y, rays }]).slice(-6)

    // 碎块剥落
    const poppedSet = {}
    ;(this._order || []).slice(0, poppedFor(damage)).forEach(id => { poppedSet[id] = true })
    let newlyPopped = 0
    const shards = this.data.shards.map(sh => {
      const popped = !!poppedSet[sh.id]
      if (popped && !sh.popped) newlyPopped++
      const style = popped
        ? 'transform: translate(' + sh.dx + 'rpx,' + sh.dy + 'rpx) rotate(' + sh.rot + 'deg); opacity: 0;'
        : 'transform: translate(' + (sh.ux * damage * 5).toFixed(1) + 'rpx,' + (sh.uy * damage * 5).toFixed(1) + 'rpx) rotate(' + (sh.rot * damage * 0.04).toFixed(2) + 'deg);'
      return Object.assign({}, sh, { popped, style })
    })

    this.setData({
      damage, intactPct: Math.round((1 - damage) * 100),
      cracks, shards, burstX: x, burstY: y
    })
    this.spawnFloater(['咔嚓', '裂', '脆', '咔', '碎', '咔嚓'][Math.floor(Math.random() * 6)])
    if (newlyPopped > 0) this.spawnParticles(x, y, 7, false)

    if (damage >= 1) {
      sound.burst(freq)
      wx.vibrateShort({ type: 'heavy' })
      setTimeout(() => wx.vibrateShort({ type: 'medium' }), 120)
      this.setData({ phase: 'burst' })
      this.spawnParticles(x, y, 16, true)
      wx.showToast({ title: '爆浆啦！' + item.filling.name + '流出来了', icon: 'none' })
      if (this._holdTimer) { clearInterval(this._holdTimer); this._holdTimer = null }
      this._burstTimer = setTimeout(() => {
        if (this.data.phase === 'burst') this.setData({ phase: 'core' })
      }, 1100)
    } else {
      sound.crackle(freq, damage, false)
      wx.vibrateShort({ type: damage > 0.6 ? 'medium' : 'light' })
    }
  },

  // 碎屑（方）与爆浆液滴（圆）飞散
  spawnParticles(x, y, n, isBurst) {
    const f = this.data.current.filling
    const palette = f.rainbow
      ? ['#f27d9d', '#f6c453', '#a5d66d', '#7fb6c9', '#8a6fa8']
      : [f.color, f.deep, '#e8c39a']
    const parts = []
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2
      const dist = (isBurst ? 130 : 80) + Math.random() * 130
      parts.push({
        id: uid++, x, y, moved: false,
        dx: Math.round(Math.cos(ang) * dist),
        dy: Math.round(Math.sin(ang) * dist * 0.8 + 70),
        rot: Math.round(Math.random() * 260 - 130),
        size: Math.round(10 + Math.random() * 16),
        color: palette[i % palette.length],
        round: isBurst && i % 2 === 0
      })
    }
    const ids = parts.map(p => p.id)
    this.setData({ particles: this.data.particles.concat(parts) })
    setTimeout(() => {
      this.setData({
        particles: this.data.particles.map(p => ids.indexOf(p.id) >= 0 ? Object.assign({}, p, { moved: true }) : p)
      })
    }, 30)
    setTimeout(() => {
      this.setData({ particles: this.data.particles.filter(p => ids.indexOf(p.id) < 0) })
    }, 950)
  },

  pick(e) {
    const id = e.currentTarget.dataset.id
    const s = store.getState()
    const item = ITEMS.find(i => i.id === id)
    if (store.isUnlocked(s, id)) {
      s.currentId = id
      store.save(s)
      this.setData({ current: item })
      this.resetCrispy(false) // 换款自动恢复原样
      this.refresh()
    } else {
      this.setData({ showUnlock: true, unlockItem: item, adDone: s.adProgress[id] || 0 })
    }
  },
  closeUnlock() { this.setData({ showUnlock: false }) },
  onPay(e) {
    const s = store.getState()
    const item = this.data.unlockItem
    const r = store.payUnlock(s, item, e.detail.method)
    if (!r.ok) { wx.showToast({ title: r.msg, icon: 'none' }); return }
    s.currentId = item.id
    store.save(s)
    this.setData({ showUnlock: false, current: item })
    this.resetCrispy(false)
    this.refresh()
    wx.showToast({ title: '解锁成功', icon: 'success' })
  },
  onAdComplete() {
    const s = store.getState()
    const item = this.data.unlockItem
    const r = store.adUnlockStep(s, item)
    if (r.unlockedNow) {
      s.currentId = item.id
      store.save(s)
      this.setData({ showUnlock: false, current: item })
      this.resetCrispy(false)
      this.refresh()
      wx.showToast({ title: '广告解锁成功', icon: 'success' })
    } else {
      this.setData({ adDone: r.done })
      wx.showToast({ title: '进度 ' + r.done + '/' + r.need, icon: 'none' })
    }
  },
  onShareAppMessage() {
    return { title: '咔嚓脆皮捏捏馆：按压脆壳咔嚓裂开、爆浆流心，来捏一捏', path: '/pages/index/index' }
  }
})
