Page({
  data: {
    categories: [
      { id: 1, name: '口碑生活', enName: 'WORD OF MOUTH' },
      { id: 2, name: '全家健康', enName: 'FAMILY HEALTH' },
      { id: 3, name: '服饰上新', enName: 'FASHION NEW' },
      { id: 4, name: '超值专区', enName: 'SUPER VALUE' },
      { id: 5, name: '黑钻专区', enName: 'BLACK DIAMOND' },
      { id: 6, name: '新疆包邮专区', enName: 'FREE SHIPPING' }
    ],
    featuredProduct: {
      id: 101,
      saveAmount: 10,
      countdown: '23:22:56',
      mainImage: 'https://via.placeholder.com/400x400/ff9999/ffffff?text=Meat',
      subImages: [
        'https://via.placeholder.com/200x200/ffcccc/ffffff?text=Meat2',
        'https://via.placeholder.com/200x200/ffaaaa/ffffff?text=Meat3'
      ],
      title: '塞牧内蒙羔羊羊蝎子4斤*1袋装/原切牛肋条1000g*2袋装/原切牛腩500g*4袋装',
      desc: '原切品质好肉，清真标准，不腥不膻，低至22.5元/斤',
      soldPercent: 60,
      priceInt: '99',
      priceDecimal: '',
      originalPrice: '109',
      soldCount: '515'
    },
    lifeProducts: [
      {
        id: 201,
        title: '时间之妍兰萃系列小可爱套盒...',
        image: 'https://via.placeholder.com/200x200/eeeeee/999999?text=Cosmetic',
        tag: '全国包邮',
        price: '298.00',
        originalPrice: '1299',
        isStart: false
      },
      {
        id: 202,
        title: '艾修宁 草本艾敷灸养贴家庭装...',
        image: 'https://via.placeholder.com/200x200/eeeeee/999999?text=Moxibustion',
        tag: '',
        price: '339.00',
        originalPrice: '629',
        isStart: false
      },
      {
        id: 203,
        title: 'TOP NICE云感裤新疆棉女性卫...',
        image: 'https://via.placeholder.com/200x200/eeeeee/999999?text=Pants',
        tag: '',
        price: '29.9',
        originalPrice: '88',
        isStart: true
      },
      {
        id: 204,
        title: 'TOP NICE二代升级有机棉卫生...',
        image: 'https://via.placeholder.com/200x200/eeeeee/999999?text=Napkin',
        tag: '热销过万',
        price: '39.9',
        originalPrice: '80',
        isStart: true
      },
      {
        id: 205,
        title: 'TOP NICE免洗日抛内裤（30条...',
        image: 'https://via.placeholder.com/200x200/eeeeee/999999?text=Underwear',
        tag: '热销过万',
        price: '128.00',
        originalPrice: '228',
        isStart: false
      },
      {
        id: 206,
        title: '跨境 AOKMAG 澳康玛 氨糖软...',
        image: 'https://via.placeholder.com/200x200/eeeeee/999999?text=AOKMAG',
        tag: '跨境',
        price: '179.00',
        originalPrice: '399',
        isStart: true
      }
    ],
    fashionProducts: [
      {
        id: 301,
        title: 'EVERAU秋冬包包/围巾系列',
        image: 'https://via.placeholder.com/200x300/dddddd/555555?text=Bag',
        tag: '全国包邮',
        price: '99.00',
        originalPrice: '249',
        isStart: true
      },
      {
        id: 302,
        title: 'EVERAU秋冬真皮雪地靴成人...',
        image: 'https://via.placeholder.com/200x300/dddddd/555555?text=Boots',
        tag: '全国包邮',
        price: '299.00',
        originalPrice: '769',
        isStart: true
      },
      {
        id: 303,
        title: 'ALMOND ROCKS原创设计师款...',
        image: 'https://via.placeholder.com/200x300/dddddd/555555?text=Socks',
        tag: '',
        price: '124.00',
        originalPrice: '249',
        isStart: true
      },
      {
        id: 304,
        title: 'ALMOND ROCKS过膝袜/袜套...',
        image: 'https://via.placeholder.com/200x300/dddddd/555555?text=KneeSocks',
        tag: '',
        price: '59.00',
        originalPrice: '79',
        isStart: true
      },
      {
        id: 305,
        title: '屿稞YUKE修身摇粒绒羽绒服/羽...',
        image: 'https://via.placeholder.com/200x300/dddddd/555555?text=Coat',
        tag: '',
        price: '99.00',
        originalPrice: '199',
        isStart: true
      },
      {
        id: 306,
        title: '奇诺鼠儿童雪地靴/冬季加绒休...',
        image: 'https://via.placeholder.com/200x300/dddddd/555555?text=KidsBoots',
        tag: '',
        price: '69.00',
        originalPrice: '159',
        isStart: true
      }
    ]
  },

  onLoad() {
    // 模拟数据加载
  }
})
