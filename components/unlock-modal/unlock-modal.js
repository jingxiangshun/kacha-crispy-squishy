const { UNLOCK } = require('../../utils/data.js')
Component({
  properties: {
    show: { type: Boolean, value: false },
    item: { type: Object, value: null },
    adDone: { type: Number, value: 0 }
  },
  data: { cost: null, adPlaying: false, countdown: 0 },
  observers: {
    item(item) {
      if (item) this.setData({ cost: UNLOCK[item.rarity] })
    }
  },
  methods: {
    close() {
      if (this.data.adPlaying) return
      this.triggerEvent('close')
    },
    pay(e) {
      this.triggerEvent('pay', { method: e.currentTarget.dataset.method })
    },
    watchAd() {
      if (this.data.adPlaying) return
      // 模拟激励广告：5 秒倒计时（正式版接 wx.createRewardedVideoAd）
      this.setData({ adPlaying: true, countdown: 5 })
      this._timer = setInterval(() => {
        const c = this.data.countdown - 1
        if (c <= 0) {
          clearInterval(this._timer)
          this.setData({ adPlaying: false, countdown: 0 })
          this.triggerEvent('adcomplete')
        } else {
          this.setData({ countdown: c })
        }
      }, 1000)
    }
  }
})
