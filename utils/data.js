// 「咔嚓脆皮捏捏馆」12 款食物捏捏：图片本身就是脆皮外观，按压裂开爆浆
// 3 款免费试玩，其余 9 款按稀有度付费（演示）/金币/钻石/看广告（模拟）解锁
const ITEMS = [
  { id: 'pineapple-bun', name: '云顶菠萝包', code: '晨光圆顶', emoji: '🍞', rarity: 'N', free: true,
    img: '/assets/items/pineapple-bun.jpg', feel: '慢回弹', scent: '黄油奶香', softness: 92, bake: 100,
    clue: '双层酥皮格纹烤得金黄，夹着云朵奶油芯，咔嚓裂开奶黄流心。',
    colors: ['#f7d9a0', '#e8a460'], filling: { name: '奶黄流心', color: '#f6c453', deep: '#d99a26' } },
  { id: 'fried-egg', name: '溏心荷包蛋', code: '小太阳', emoji: '🍳', rarity: 'N', free: true,
    img: '/assets/items/fried-egg.jpg', feel: '水感', scent: '焦糖蛋香', softness: 88, bake: 100,
    clue: '焦边蛋白托着双层溏心蛋黄，捏下去溏心涌出来。',
    colors: ['#fff3d6', '#f5b04c'], filling: { name: '溏心蛋黄', color: '#f59b23', deep: '#d97706' } },
  { id: 'paw-mochi', name: '粉爪麻薯团', code: '粉色脚印', emoji: '🐾', rarity: 'N', free: true,
    img: '/assets/items/paw-mochi.jpg', feel: '泥感', scent: '草莓牛奶', softness: 95, bake: 100,
    clue: '五颗肉垫麻薯拼成小爪，掌心藏着草莓流心，一捏就爆浆。',
    colors: ['#fde3ec', '#f2a7c3'], filling: { name: '草莓流心', color: '#f27d9d', deep: '#d94f78' } },
  { id: 'tomato', name: '熟透小番茄', code: '夏日红宝石', emoji: '🍅', rarity: 'N', free: false,
    img: '/assets/items/tomato.jpg', feel: '水感', scent: '清甜番茄', softness: 85, bake: 76,
    clue: '表皮绷得发亮，轻轻一捏沙瓤就流出来。',
    colors: ['#ffc9b8', '#e85447'], filling: { name: '番茄沙瓤', color: '#ef5b47', deep: '#c93a2a' } },
  { id: 'blue-egg', name: '雾蓝鸡蛋', code: '海雾之卵', emoji: '🥚', rarity: 'R', free: false,
    img: '/assets/items/blue-egg.jpg', feel: '泥感', scent: '海盐奶盖', softness: 90, bake: 64,
    clue: '雾面渐变蛋壳里藏着海盐流心，像清晨雾气凝成的一颗蛋。',
    colors: ['#e3f2f7', '#9fc9dd'], filling: { name: '海盐流心', color: '#9fd3e0', deep: '#5d9db3' } },
  { id: 'candy-jar', name: '琥珀软糖', code: '凝固的阳光', emoji: '🍬', rarity: 'R', free: false,
    img: '/assets/items/candy-jar.jpg', feel: '水感', scent: '蜂蜜香', softness: 82, bake: 58,
    clue: '透亮糖纸包着蜂蜜夹心，糖体里封着细小气泡。',
    colors: ['#ffe9bd', '#e5a83c'], filling: { name: '蜂蜜夹心', color: '#f2b01e', deep: '#c9840a' } },
  { id: 'berry-layer', name: '莓果软糖', code: '莓果之心', emoji: '🍰', rarity: 'R', free: false,
    img: '/assets/items/berry-layer.jpg', feel: '水感', scent: '莓果酸奶', softness: 91, bake: 67,
    clue: '三层莓果果冻叠色，中心嵌着树莓籽感小核，红得透亮。',
    colors: ['#fde0e6', '#d94f6a'], filling: { name: '树莓果酱', color: '#d93a5c', deep: '#a81f42' } },
  { id: 'crab-stick', name: '蟹柳奶盖袋', code: '粉白瀑布', emoji: '🦀', rarity: 'SR', free: false,
    img: '/assets/items/crab-stick.jpg', feel: '慢回弹', scent: '芝士奶盖', softness: 87, bake: 71,
    clue: '四根蟹柳排排站，浇上拉丝奶盖、撒脆米底，连袋一起捏。',
    colors: ['#ffe0d6', '#f08a6b'], filling: { name: '奶盖流心', color: '#fbe9cf', deep: '#e8b98a' } },
  { id: 'grape-mochi', name: '青提雪媚娘袋', code: '一袋春天', emoji: '🍇', rarity: 'SR', free: false,
    img: '/assets/items/grape-mochi.jpg', feel: '泥感', scent: '青提茉莉', softness: 94, bake: 82,
    clue: '绿丝带礼品袋里六颗雪媚娘挤挤挨挨，夹心是整颗青提。',
    colors: ['#e6f5d8', '#8fce62'], filling: { name: '青提果酱', color: '#a5d66d', deep: '#6fa83e' } },
  { id: 'galaxy-pocket', name: '星空软糖', code: '口袋银河', emoji: '🌌', rarity: 'SR', free: false,
    img: '/assets/items/galaxy-pocket.jpg', feel: '水感', scent: '蓝莓星尘', softness: 96, bake: 45,
    clue: '深蓝星云纹里撒着银河糖粉，捏开像握住一片夜空。',
    colors: ['#dfe4fb', '#5b6ee1'], filling: { name: '蓝莓星云酱', color: '#7a6fe0', deep: '#4c3fb0' } },
  { id: 'golden-gift', name: '彩虹糖果礼袋', code: '彩虹仓库', emoji: '🎁', rarity: 'SSR', free: false,
    img: '/assets/items/rainbow-bag.jpg', feel: '慢回弹', scent: '综合果香', softness: 93, bake: 28,
    clue: '一整袋七种口味的彩色糖果，颗颗独立糖纸，镇店之宝。',
    colors: ['#ffe3f1', '#b48ce0'], filling: { name: '彩虹糖浆', color: '#f27d9d', deep: '#8a6fa8', rainbow: true } },
  { id: 'midnight-sign', name: '金丝带菠萝包', code: '深夜招牌', emoji: '🌙', rarity: 'SSR', free: false,
    img: '/assets/items/golden-gift.jpg', feel: '慢回弹', scent: '焦糖月光', softness: 97, bake: 39,
    clue: '限定礼盒包装，金箔酥皮配手打金丝带，只在深夜限量出炉。',
    colors: ['#f3e3c2', '#d9a441'], filling: { name: '焦糖流心', color: '#d98a2b', deep: '#a35f12' } }
]

const UNLOCK = {
  N:   { price: 3,  coins: 300,  diamonds: 15,  ads: 1 },
  R:   { price: 6,  coins: 600,  diamonds: 30,  ads: 2 },
  SR:  { price: 12, coins: 1200, diamonds: 60,  ads: 3 },
  SSR: { price: 30, coins: 3000, diamonds: 150, ads: 5 }
}

const BLIND_RATES = [
  { rarity: 'N', rate: 45 }, { rarity: 'R', rate: 35 },
  { rarity: 'SR', rate: 16 }, { rarity: 'SSR', rate: 4 }
]
const BLIND_COST = 100
const PITY = 30
const CRACK_FREQ = { '慢回弹': 1500, '水感': 2500, '泥感': 1150 }

module.exports = { ITEMS, UNLOCK, BLIND_RATES, BLIND_COST, PITY, CRACK_FREQ }
