const { ITEMS, UNLOCK } = require('../../utils/data.js')
const store = require('../../utils/store.js')

const PACKS = [
  { id: 'first', name: '初见礼盒', price: 6, coins: 600, diamonds: 30, desc: '首充推荐 · 金币+钻石' },
  { id: 'sweet', name: '甜品补给包', price: 18, coins: 2000, diamonds: 80, desc: '适合开盲袋' },
  { id: 'lab', name: '脆皮大礼包', price: 68, coins: 8000, diamonds: 320, desc: '大额囤货更划算' }
]

Page({
  data: {
    packs: PACKS, items: [], coins: 0, diamonds: 0,
    monthlyCard: false, showUnlock: false, unlockItem: null, adDone: 0
  },
  onShow() { this.refresh() },
  refresh() {
    const s = store.getState()
    const items = ITEMS.filter(i => !i.free).map(i => Object.assign({}, i, {
      unlocked: store.isUnlocked(s, i.id),
      cost: UNLOCK[i.rarity]
    }))
    this.setData({
      items, coins: s.coins, diamonds: s.diamonds, monthlyCard: s.monthlyCard
    })
  },
  buyPack(e) {
    // 演示支付：正式版接 wx.requestPayment（需企业/个体主体+微信支付商户号）
    const pack = PACKS.find(p => p.id === e.currentTarget.dataset.id)
    wx.showModal({
      title: '演示支付',
      content: '¥' + pack.price + ' 购买「' + pack.name + '」？当前为演示流程，不会真实扣款。',
      success: res => {
        if (!res.confirm) return
        const s = store.getState()
        s.coins += pack.coins
        s.diamonds += pack.diamonds
        store.save(s)
        this.refresh()
        wx.showToast({ title: '到账成功', icon: 'success' })
      }
    })
  },
  buyMonthly() {
    wx.showModal({
      title: '脆皮月卡 ¥25（演示）',
      content: '开通后全图鉴解锁、免广告。当前为演示流程，不会真实扣款。',
      success: res => {
        if (!res.confirm) return
        const s = store.getState()
        s.monthlyCard = true
        store.save(s)
        this.refresh()
        wx.showToast({ title: '月卡已开通', icon: 'success' })
      }
    })
  },
  tapItem(e) {
    const id = e.currentTarget.dataset.id
    const s = store.getState()
    const item = ITEMS.find(i => i.id === id)
    if (store.isUnlocked(s, id)) {
      wx.showToast({ title: '已解锁', icon: 'none' })
      return
    }
    this.setData({ showUnlock: true, unlockItem: item, adDone: s.adProgress[id] || 0 })
  },
  closeUnlock() { this.setData({ showUnlock: false }) },
  onPay(e) {
    const s = store.getState()
    const r = store.payUnlock(s, this.data.unlockItem, e.detail.method)
    if (!r.ok) { wx.showToast({ title: r.msg, icon: 'none' }); return }
    this.setData({ showUnlock: false })
    this.refresh()
    wx.showToast({ title: '解锁成功', icon: 'success' })
  },
  onAdComplete() {
    const s = store.getState()
    const r = store.adUnlockStep(s, this.data.unlockItem)
    if (r.unlockedNow) {
      this.setData({ showUnlock: false })
      this.refresh()
      wx.showToast({ title: '广告解锁成功', icon: 'success' })
    } else {
      this.setData({ adDone: r.done })
      wx.showToast({ title: '进度 ' + r.done + '/' + r.need, icon: 'none' })
    }
  }
})
