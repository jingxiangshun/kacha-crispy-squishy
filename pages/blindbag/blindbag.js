const { ITEMS, BLIND_RATES, BLIND_COST, PITY } = require('../../utils/data.js')
const store = require('../../utils/store.js')

Page({
  data: {
    coins: 0, pity: 0, pityMax: PITY, cost: BLIND_COST,
    rates: BLIND_RATES, opening: false, result: null, remaining: 0
  },
  onShow() { this.refresh() },
  refresh() {
    const s = store.getState()
    const remaining = ITEMS.filter(i => !i.free && !store.isUnlocked(s, i.id)).length
    this.setData({ coins: s.coins, pity: s.pity, remaining })
  },
  draw() {
    if (this.data.opening) return
    const s = store.getState()
    const locked = ITEMS.filter(i => !i.free && !store.isUnlocked(s, i.id))
    if (!locked.length) {
      wx.showToast({ title: '已集齐全部款式', icon: 'none' })
      return
    }
    if (s.coins < BLIND_COST) {
      wx.showToast({ title: '金币不够，去签到或商店看看', icon: 'none' })
      return
    }
    s.coins -= BLIND_COST
    s.pity += 1

    // 按概率抽稀有度；30 袋保底 SSR；该稀有度无未解锁款时降级到现有款
    let roll = Math.random() * 100
    let rarity = 'N'
    for (const r of BLIND_RATES) {
      if (roll < r.rate) { rarity = r.rarity; break }
      roll -= r.rate
    }
    if (s.pity >= PITY) rarity = 'SSR'
    let pool = locked.filter(i => i.rarity === rarity)
    if (!pool.length) pool = locked
    const item = pool[Math.floor(Math.random() * pool.length)]
    if (item.rarity === 'SSR') s.pity = 0
    store.unlock(s, item.id)
    s.currentId = item.id
    store.save(s)

    this.setData({ opening: true, result: null, coins: s.coins })
    wx.vibrateShort({ type: 'medium' })
    setTimeout(() => {
      this.setData({ opening: false, result: item })
      this.refresh()
    }, 1400)
  },
  goSqueeze() { wx.switchTab({ url: '/pages/index/index' }) }
})
