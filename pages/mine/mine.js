const { ITEMS } = require('../../utils/data.js')
const store = require('../../utils/store.js')

Page({
  data: {
    coins: 0, diamonds: 0, collected: 0, squeezeCount: 0,
    monthlyCard: false, checkedIn: false, streak: 0
  },
  onShow() { this.refresh() },
  refresh() {
    const s = store.getState()
    this.setData({
      coins: s.coins,
      diamonds: s.diamonds,
      collected: ITEMS.filter(i => store.isUnlocked(s, i.id)).length,
      squeezeCount: s.squeezeCount,
      monthlyCard: s.monthlyCard,
      checkedIn: s.lastCheckin === store.todayStr(),
      streak: s.checkinStreak
    })
  },
  checkin() {
    const s = store.getState()
    if (s.lastCheckin === store.todayStr()) {
      wx.showToast({ title: '今天已经签到啦', icon: 'none' })
      return
    }
    s.lastCheckin = store.todayStr()
    s.checkinStreak += 1
    const reward = 50 + Math.min(s.checkinStreak - 1, 6) * 10
    s.coins += reward
    store.save(s)
    this.refresh()
    wx.showToast({ title: '签到成功 +' + reward + ' 金币', icon: 'success' })
  },
  share() {
    // 触发系统分享菜单（需在真机/体验版中测试）
    wx.showShareMenu({ withShareTicket: true })
    wx.showToast({ title: '点右上角 ··· 分享给朋友', icon: 'none' })
  },
  resetDemo() {
    wx.showModal({
      title: '重置演示数据',
      content: '金币、解锁进度、签到都会清空，恢复到初始状态。',
      success: res => {
        if (!res.confirm) return
        wx.removeStorageSync('softlab_state_v1')
        store.getState()
        this.refresh()
        wx.showToast({ title: '已重置', icon: 'success' })
      }
    })
  },
  onShareAppMessage() {
    return { title: '咔嚓脆皮捏捏馆：来捏一捏解压吧', path: '/pages/index/index' }
  }
})
