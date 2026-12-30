const { ITEMS, UNLOCK } = require('./data.js')
const KEY = 'softlab_state_v1'

function defaults() {
  return {
    coins: 300,
    diamonds: 20,
    unlocked: ITEMS.filter(i => i.free).map(i => i.id),
    adProgress: {},       // { itemId: 已看广告次数 }
    squeezeCount: 0,
    currentId: 'pineapple-bun',
    pity: 0,              // 距上次 SSR 的盲袋数
    monthlyCard: false,
    lastCheckin: '',
    checkinStreak: 0
  }
}

function getState() {
  let s = wx.getStorageSync(KEY)
  if (!s || typeof s !== 'object') {
    s = defaults()
    wx.setStorageSync(KEY, s)
  }
  return s
}

function save(s) {
  wx.setStorageSync(KEY, s)
  return s
}

function isUnlocked(s, id) {
  return s.monthlyCard || s.unlocked.indexOf(id) >= 0
}

function unlock(s, id) {
  if (s.unlocked.indexOf(id) < 0) s.unlocked.push(id)
  delete s.adProgress[id]
  return save(s)
}

// method: 'demo' 演示付费 | 'coins' | 'diamonds'
function payUnlock(s, item, method) {
  const cost = UNLOCK[item.rarity]
  if (method === 'coins') {
    if (s.coins < cost.coins) return { ok: false, msg: '金币不够啦' }
    s.coins -= cost.coins
  } else if (method === 'diamonds') {
    if (s.diamonds < cost.diamonds) return { ok: false, msg: '钻石不够啦' }
    s.diamonds -= cost.diamonds
  }
  // demo 演示支付不真实扣款
  unlock(s, item.id)
  return { ok: true, state: s }
}

// 看完一次激励广告（模拟）后调用
function adUnlockStep(s, item) {
  const need = UNLOCK[item.rarity].ads
  const done = (s.adProgress[item.id] || 0) + 1
  if (done >= need) {
    unlock(s, item.id)
    return { ok: true, unlockedNow: true, done: need, need, state: s }
  }
  s.adProgress[item.id] = done
  save(s)
  return { ok: true, unlockedNow: false, done, need, state: s }
}

function todayStr() {
  const d = new Date()
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()
}

module.exports = { getState, save, isUnlocked, unlock, payUnlock, adUnlockStep, todayStr, defaults }
