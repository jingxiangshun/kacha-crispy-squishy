const { ITEMS } = require('../../utils/data.js')
const store = require('../../utils/store.js')

Page({
  data: { items: [], collected: 0, showUnlock: false, unlockItem: null, adDone: 0 },
  onShow() { this.refresh() },
  refresh() {
    const s = store.getState()
    const items = ITEMS.map(i => Object.assign({}, i, {
      unlocked: store.isUnlocked(s, i.id),
      adDone: s.adProgress[i.id] || 0
    }))
    this.setData({
      items,
      collected: items.filter(i => i.unlocked).length
    })
  },
  tapCard(e) {
    const id = e.currentTarget.dataset.id
    const s = store.getState()
    const item = ITEMS.find(i => i.id === id)
    if (store.isUnlocked(s, id)) {
      s.currentId = id
      store.save(s)
      wx.switchTab({ url: '/pages/index/index' })
    } else {
      this.setData({ showUnlock: true, unlockItem: item, adDone: s.adProgress[id] || 0 })
    }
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
      this.refresh()
      wx.showToast({ title: '进度 ' + r.done + '/' + r.need, icon: 'none' })
    }
  }
})
