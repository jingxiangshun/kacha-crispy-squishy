// 咔嚓脆响 / 爆浆 / 恢复原样音效：wx.createWebAudioContext 合成，无音频文件依赖
let ctx = null
let muted = false

function ac() {
  if (muted) return null
  try {
    if (!ctx) ctx = wx.createWebAudioContext()
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume()
    return ctx
  } catch (e) { return null }
}
function setMuted(m) { muted = !!m }
function isMuted() { return muted }

// 一串短促带通噪声 = 脆皮咔嚓；freq 按手感，intensity 0~1，big=爆浆大脆响
function crackle(freq, intensity, big) {
  const a = ac(); if (!a) return
  try {
    const bursts = big ? 9 : 4 + Math.round(intensity * 4)
    for (let i = 0; i < bursts; i++) {
      const t = a.currentTime + i * (0.018 + Math.random() * 0.03)
      const dur = 0.03 + Math.random() * 0.05
      const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate)
      const d = buf.getChannelData(0)
      for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / d.length)
      const src = a.createBufferSource(); src.buffer = buf
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'
      bp.frequency.value = (freq || 1600) * (0.75 + Math.random() * 0.7); bp.Q.value = 1.1
      const g = a.createGain()
      const vol = (big ? 0.5 : 0.22 + intensity * 0.3) * (1 - i / (bursts + 2))
      g.gain.setValueAtTime(vol, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + dur)
      src.connect(bp); bp.connect(g); g.connect(a.destination)
      src.start(t); src.stop(t + dur + 0.02)
    }
  } catch (e) {}
}

// 爆浆：大脆响 + 湿润啵声（正弦下滑）
function burst(freq) {
  crackle(freq, 1, true)
  const a = ac(); if (!a) return
  try {
    const t = a.currentTime + 0.05
    const o = a.createOscillator(); o.type = 'sine'
    o.frequency.setValueAtTime(520, t)
    o.frequency.exponentialRampToValueAtTime(140, t + 0.28)
    const g = a.createGain()
    g.gain.setValueAtTime(0.32, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34)
    o.connect(g); g.connect(a.destination)
    o.start(t); o.stop(t + 0.4)
  } catch (e) {}
}

// 软芯捏捏声：短促上滑啾声
function squeak() {
  const a = ac(); if (!a) return
  try {
    const t = a.currentTime
    const o = a.createOscillator(); o.type = 'sine'
    const base = 620 + Math.random() * 240
    o.frequency.setValueAtTime(base, t)
    o.frequency.exponentialRampToValueAtTime(base * 1.5, t + 0.09)
    const g = a.createGain()
    g.gain.setValueAtTime(0.12, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13)
    o.connect(g); g.connect(a.destination)
    o.start(t); o.stop(t + 0.16)
  } catch (e) {}
}

// 恢复原样：轻轻上扬沙沙声
function restore() {
  const a = ac(); if (!a) return
  try {
    const t = a.currentTime
    const dur = 0.32
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate)
    const d = buf.getChannelData(0)
    for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.sin(Math.PI * j / d.length) * 0.6
    const src = a.createBufferSource(); src.buffer = buf
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8
    bp.frequency.setValueAtTime(900, t)
    bp.frequency.exponentialRampToValueAtTime(2600, t + dur)
    const g = a.createGain(); g.gain.value = 0.16
    src.connect(bp); bp.connect(g); g.connect(a.destination)
    src.start(t); src.stop(t + dur + 0.02)
  } catch (e) {}
}

module.exports = { crackle, burst, squeak, restore, setMuted, isMuted }
