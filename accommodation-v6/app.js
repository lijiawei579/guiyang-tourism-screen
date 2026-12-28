const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const scaleScreen = () => $('#screen').style.setProperty('--screen-scale', Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
addEventListener('resize', scaleScreen);
scaleScreen();

const cityNames = ['贵阳市', '遵义市', '安顺市', '黔东南州', '黔南州', '毕节市', '铜仁市', '六盘水市', '黔西南州'];
const cityAdcodes = {
  '贵阳市': '520100',
  '六盘水市': '520200',
  '遵义市': '520300',
  '安顺市': '520400',
  '毕节市': '520500',
  '铜仁市': '520600',
  '黔西南州': '522300',
  '黔东南州': '522600',
  '黔南州': '522700'
};
const countyCatalog = {
  '贵阳市': ['南明区', '云岩区', '花溪区', '乌当区', '白云区', '观山湖区', '清镇市', '修文县', '息烽县', '开阳县'],
  '遵义市': ['红花岗区', '汇川区', '播州区', '赤水市', '仁怀市', '桐梓县', '绥阳县', '湄潭县', '习水县', '余庆县'],
  '安顺市': ['西秀区', '平坝区', '普定县', '镇宁县', '关岭县', '紫云县'],
  '黔东南州': ['凯里市', '黄平县', '施秉县', '镇远县', '黎平县', '从江县', '榕江县', '雷山县'],
  '黔南州': ['都匀市', '福泉市', '荔波县', '贵定县', '瓮安县', '龙里县', '惠水县', '罗甸县'],
  '毕节市': ['七星关区', '大方县', '黔西市', '金沙县', '织金县', '纳雍县', '威宁县', '赫章县'],
  '铜仁市': ['碧江区', '万山区', '江口县', '石阡县', '思南县', '德江县', '沿河县', '松桃县'],
  '六盘水市': ['钟山区', '六枝特区', '水城区', '盘州市'],
  '黔西南州': ['兴义市', '兴仁市', '普安县', '晴隆县', '贞丰县', '望谟县', '册亨县', '安龙县']
};
const regionFactors = { '全省': 1, '贵阳市': .196, '遵义市': .129, '安顺市': .119, '黔东南州': .154, '黔南州': .1, '毕节市': .088, '铜仁市': .078, '六盘水市': .055, '黔西南州': .081 };
const typeFactors = { '全部类型': 1, '酒店': .61, '民宿': .3, '客栈及其他': .09 };
const colors = ['#28efff', '#42f5d1', '#ffd252', '#1678ff', '#ff8a5c', '#7288ff', '#55b9ff', '#9bf4b2', '#d67cff'];
const dashboard = {
  cities: [
    ['贵阳市', 82.4, 4.86, 16820], ['黔东南州', 84.7, 3.82, 3280], ['遵义市', 68.8, 3.21, 2540],
    ['安顺市', 76.2, 2.94, 1580], ['黔南州', 71.3, 2.47, 2180], ['毕节市', 58.2, 2.18, 1820],
    ['铜仁市', 60.5, 1.93, 1430], ['六盘水市', 43.1, 1.51, 2960], ['黔西南州', 47.6, 1.39, 1280]
  ],
  cityStay: [['黔东南州', 2.16], ['黔西南州', 2.04], ['六盘水市', 1.96], ['安顺市', 1.89], ['贵阳市', 1.84], ['黔南州', 1.78], ['遵义市', 1.72], ['铜仁市', 1.67], ['毕节市', 1.61]],
  supply: {
    total: 26440,
    active: 15826,
    beds: 642180,
    categories: {
      hotel: { label: '酒店', total: 12162, active: 8942, beds: 408720, share: 46, gradeLabel: '星级酒店', grades: [['五星', 9], ['四星', 79], ['三星', 113]] },
      homestay: { label: '民宿', total: 11105, active: 5108, beds: 173460, share: 42, gradeLabel: '等级民宿', grades: [['金山级', 99], ['银山级', 174], ['青山级', 365]] },
      other: { label: '客栈及其他住宿类场所', shortLabel: '客栈及其他', total: 3173, active: 1776, beds: 60000, share: 12 }
    }
  },
  periods: {
    day: { label: '昨日接待人次', value: 24.8, unit: '万人次', compare: '较去年同期 +8.6%', title: '日接待人次与入住率趋势', values: [12.2, 13.8, 12.9, 15.1, 16.4, 15.8, 17.3, 18.6, 19.2, 18.7, 20.4, 21.3, 22.8, 24.8], occupancy: [51.8, 53.2, 52.6, 54.8, 56.1, 55.7, 57.4, 58.8, 59.6, 58.9, 60.4, 61.2, 62.1, 63.5], axis: ['08/07', '08/08', '08/09', '08/10', '08/11', '08/12', '08/13', '08/14', '08/15', '08/16', '08/17', '08/18', '08/19', '08/20'] },
    month: { label: '上月接待人次', value: 412.6, unit: '万人次', compare: '较去年同期 +12.4%', title: '月接待人次与入住率趋势', values: [238, 252, 267, 281, 296, 305, 318, 326, 341, 354, 348, 362, 371, 378, 386, 395, 404, 412.6], occupancy: [48.6, 49.8, 51.2, 52.4, 54.8, 56.2, 55.4, 57.1, 58.3, 57.6, 55.8, 56.9, 58.7, 59.6, 60.8, 61.7, 62.4, 63.5], axis: ['25/03', '25/04', '25/05', '25/06', '25/07', '25/08', '25/09', '25/10', '25/11', '25/12', '26/01', '26/02', '26/03', '26/04', '26/05', '26/06', '26/07', '26/08'] },
    year: { label: '本年接待人次', value: 3568.4, unit: '万人次', compare: '较去年同期 +15.2%', title: '年接待人次与入住率趋势', values: [1286, 1468, 1672, 1956, 1834, 2216, 2594, 2910, 3188, 3402, 3568.4], occupancy: [46.2, 48.5, 50.4, 53.6, 42.8, 49.7, 54.9, 57.8, 60.2, 62.1, 63.5], axis: ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'] }
  },
  consumption: {
    year: { label: '本年旅游消费', value: 222.18, unit: '亿元', compare: '较去年同期 +12.6% · 银联' },
    month: { label: '上月旅游消费', value: 110.88, unit: '亿元', compare: '较去年同期 +9.8% · 银联' },
    day: { label: '昨日旅游消费', value: 3.82, unit: '亿元', compare: '银联日更新' }
  },
  profile: {
    source: [['省内游客', 37.5, '#1678ff'], ['省外游客', 61.3, '#42f5d1'], ['境外游客', 1.2, '#ffd252']],
    outside: [['广东', 16.8], ['四川', 14.2], ['重庆', 11.7], ['湖南', 9.3], ['浙江', 7.8], ['广西', 5.6], ['江苏', 5.2], ['湖北', 4.7]],
    inside: [['贵阳', 25.4], ['遵义', 18.2], ['毕节', 14.7], ['黔东南', 11.9], ['安顺', 9.8], ['黔南', 8.6]],
    ages: [['18岁以下', 5, '#7288ff'], ['18-24岁', 18, '#42f5d1'], ['25-35岁', 30, '#ffd252'], ['35-45岁', 22, '#28efff'], ['45岁以上', 25, '#91b7ff']],
    genders: [['女', 51.4, '#ffd252'], ['男', 48.6, '#42f5ff']]
  },
  price: [['150元以下', 24], ['150–300元', 38], ['300–450元', 22], ['450–600元', 11], ['600元以上', 5]],
  preference: {
    '离店时间': [['00:00-6:00', 1, '#ff6670'], ['6:00-10:00', 46, '#ffd252'], ['10:00-14:00', 35, '#68ef73'], ['14:00-16:00', 10, '#42f5d1'], ['16:00-00:00', 8, '#39b6ff']],
    '入住时间': [['00:00-6:00', 2, '#ff6670'], ['6:00-10:00', 10, '#ffd252'], ['10:00-14:00', 30, '#68ef73'], ['14:00-16:00', 25, '#42f5d1'], ['16:00-00:00', 33, '#39b6ff']]
  },
  popularRoutes: [['贵阳', '安顺', 8621, '山地观光'], ['贵阳', '黔东南', 7284, '民族文化'], ['遵义', '毕节', 4963, '避暑休闲'], ['贵阳', '黔南', 4216, '城市休闲'], ['安顺', '黔西南', 3708, '峡谷康养'], ['黔东南', '黔南', 2984, '村寨串联'], ['铜仁', '遵义', 2412, '红色山水'], ['六盘水', '毕节', 2096, '避暑周末'], ['黔南', '贵阳', 1968, '返程集散']],
  routeDemand: { '贵阳市': 9200, '遵义市': 6500, '安顺市': 5200, '黔东南州': 5800, '黔南州': 4800, '毕节市': 4500, '铜仁市': 3900, '六盘水市': 3300, '黔西南州': 3600 },
  gaps: {
    '贵阳市': { count: 1711, share: 18.6, cities: [['黔东南州', 29.4], ['安顺市', 24.8], ['遵义市', 18.6], ['黔南州', 14.2]], origins: [['四川', 24.6], ['重庆', 19.8], ['湖南', 14.2], ['广东', 12.7]] },
    '遵义市': { count: 1781, share: 27.4, cities: [['贵阳市', 31.2], ['毕节市', 22.5], ['铜仁市', 18.3], ['黔东南州', 13.6]], origins: [['广东', 21.4], ['四川', 18.9], ['重庆', 17.6], ['浙江', 11.3]] },
    '安顺市': { count: 1654, share: 31.8, cities: [['贵阳市', 33.5], ['黔西南州', 21.9], ['黔南州', 17.6], ['毕节市', 12.8]], origins: [['四川', 22.1], ['广东', 19.2], ['重庆', 15.8], ['湖南', 12.6]] },
    '黔东南州': { count: 1404, share: 24.2, cities: [['贵阳市', 28.2], ['黔南州', 24.4], ['铜仁市', 16.8], ['遵义市', 12.4]], origins: [['重庆', 20.3], ['四川', 17.7], ['广东', 16.5], ['广西', 13.4]] },
    '黔南州': { count: 1421, share: 29.6, cities: [['贵阳市', 27.6], ['黔东南州', 23.8], ['安顺市', 16.7], ['黔西南州', 11.9]], origins: [['广东', 23.8], ['四川', 16.4], ['湖南', 14.8], ['重庆', 13.2]] },
    '毕节市': { count: 1580, share: 35.1, cities: [['遵义市', 25.8], ['六盘水市', 21.7], ['贵阳市', 18.5], ['安顺市', 12.4]], origins: [['重庆', 21.9], ['四川', 20.6], ['广东', 13.7], ['湖南', 10.8]] },
    '铜仁市': { count: 1498, share: 38.4, cities: [['遵义市', 26.4], ['黔东南州', 22.1], ['贵阳市', 17.2], ['毕节市', 11.5]], origins: [['湖南', 25.1], ['重庆', 18.4], ['四川', 15.9], ['广东', 12.1]] },
    '六盘水市': { count: 1409, share: 42.7, cities: [['毕节市', 28.6], ['安顺市', 19.8], ['贵阳市', 15.7], ['黔西南州', 13.9]], origins: [['四川', 22.8], ['重庆', 18.2], ['云南', 16.5], ['广东', 10.9]] },
    '黔西南州': { count: 1422, share: 39.5, cities: [['安顺市', 27.8], ['黔南州', 20.2], ['贵阳市', 16.9], ['六盘水市', 12.6]], origins: [['云南', 24.7], ['广西', 18.5], ['广东', 15.8], ['四川', 11.6]] }
  }
};

const activeFilters = { county:'', region: '全省', type: '全部类型', startDate: '2026-01-01', endDate: '2026-12-31' };
const activeTabs = { supply: 'hotel', period: 'day', operation: 'price', guestPanel: 'structure', guestStructure: 'source', guestSource: 'inside' };
const mapDrill = {
  get level(){return activeFilters.county?'county':activeFilters.region==='全省'?'province':'city'},
  get city(){return activeFilters.region==='全省'?null:activeFilters.region},
  get county(){return activeFilters.county}
};
const selectedDays = () => Math.max(1, Math.round((new Date(activeFilters.endDate) - new Date(activeFilters.startDate)) / 86400000) + 1);
const dateFactor = () => inScope().reduce((s,i)=>s+seasonal[i],0)/(42*.72);
const scopeFactor = () => (regionFactors[activeFilters.region] || 1) * (typeFactors[activeFilters.type] || 1);
const flowFactor = () => scopeFactor() * dateFactor();
const regionToken = region => region.replace(/市|州/g, '').replace('苗族侗族自治', '').replace('布依族苗族自治', '');
const cityShortName = name => name.replace('苗族侗族自治州', '州').replace('布依族苗族自治州', '州');
const heatColor = heat => heat >= 80 ? '#00eefa' : heat >= 70 ? '#1678ff' : heat >= 60 ? '#0d55d8' : heat >= 50 ? '#0a3c8c' : '#082b61';
const conicSegments = items => { let cursor = 0; return items.map(([, value, color]) => { const start = cursor; cursor += value; return `${color} ${start}% ${cursor}%`; }).join(','); };
const occupancySeries = (focused=false) => {
  const period = dashboard.periods[activeTabs.period];
  const cityHeat = dashboard.cities.find(([name]) => name === activeFilters.region)?.[1] || 68;
  const regionOffset = activeFilters.region === '全省' ? 0 : (cityHeat - 68) * .12;
  const typeOffset = { '全部类型': 0, '酒店': 2.2, '民宿': -1.3, '客栈及其他': -2.4 }[activeFilters.type] || 0;
  return (focused?[period.current]:period.occupancy).map(value => Math.min(88, Math.max(35, value + regionOffset + typeOffset)));
};
const currentOccupancy = () => occupancySeries(true)[0];
const occupancyCompare = () => '';
const stayValue = () => modeledStay(inScope());
const trendMetricItems = () => {
  const period = dashboard.periods[activeTabs.period];
  const factor = scopeFactor();
  return [
    [period.label, (period.value * factor).toFixed(factor < .2 ? 2 : 1), '万人次', ''],
    ['入住率', currentOccupancy().toFixed(1), '%', occupancyCompare()],
    ['平均入住天数', stayValue().toFixed(2), '天', '']
  ];
};

function renderTrendMetrics() {
  $('#trendMetrics').innerHTML = trendMetricItems().map(([label, value, unit, note]) => `<article><span>${label}</span><strong>${Number(value).toLocaleString('zh-CN')}<em>${unit}</em></strong><small>${note}</small></article>`).join('');
}

function renderLegacySupply() {
  const content = $('#supplyContent');
  const supply = dashboard.supply;
  const factor = regionFactors[activeFilters.region] || 1;
  const categories = Object.entries(supply.categories);
  const current = supply.categories[activeTabs.supply];
  const number = value => Math.round(value * factor).toLocaleString('zh-CN');
  const gradeTotal = current.grades?.reduce((sum, [, value]) => sum + value, 0) || 0;
  const detail = current.grades
    ? `<div class="supply-grade-detail"><article class="supply-grade-total"><span>${current.gradeLabel}</span><strong>${number(gradeTotal)}<em>家</em></strong><small>占${current.label}总数 ${(gradeTotal / current.total * 100).toFixed(1)}%</small></article><div class="supply-grade-list">${current.grades.map(([name, value]) => `<span><i>${name}</i><b>${number(value)}家</b></span>`).join('')}</div></div>`
    : `<div class="supply-other-note"><strong>经营基础盘</strong><span>在营率 ${(current.active / current.total * 100).toFixed(1)}%</span><span>床位占全行业 ${(current.beds / supply.beds * 100).toFixed(1)}%</span></div>`;
  content.innerHTML = `<div class="supply-combined"><section class="supply-overall"><article class="supply-total"><span>住宿类场所总数</span><strong>${number(supply.total)}<em>家</em></strong></article><div class="supply-share"><div class="supply-share-head"><span>场所类型构成</span><b>总量视角</b></div><div class="supply-segments">${categories.map(([, item], index) => `<i style="--w:${item.share}%;--c:${colors[index]}"></i>`).join('')}</div><div class="supply-share-legend">${categories.map(([, item], index) => `<span><i style="--c:${colors[index]}"></i>${item.shortLabel || item.label}<b>${item.share}%</b></span>`).join('')}</div></div></section><section class="supply-detail"><div class="supply-tabs" data-tab-group="supply">${categories.map(([key, item]) => `<button class="${key === activeTabs.supply ? 'active' : ''}" data-tab="${key}">${item.shortLabel || item.label}</button>`).join('')}</div><div class="supply-detail-body"><div class="supply-detail-head"><strong>${current.label}</strong><span>分类经营口径</span></div><div class="supply-detail-metrics"><article><span>场所总数</span><strong>${number(current.total)}<em>家</em></strong></article><article><span>在营数</span><strong>${number(current.active)}<em>家</em></strong></article><article><span>床位数</span><strong>${number(current.beds)}<em>张</em></strong></article></div>${detail}</div></section></div>`;
  content.querySelector('[data-tab-group="supply"]').addEventListener('click', event => {
    const button = event.target.closest('[data-tab]');
    if (!button) return;
    activeTabs.supply = button.dataset.tab;
    renderLegacySupply();
  });
}

function drawTrend() {
  const period = dashboard.periods[activeTabs.period];
  const values = period.values.map(value => value * scopeFactor());
  const occupancyValues = occupancySeries();
  renderTrendMetrics();
  const width = 490;
  const height = 122, padX = 14, padY = 15;
  const min = Math.min(...values) * .92, max = Math.max(...values) * 1.05;
  const points = values.map((value, index) => [padX + index * (width - padX * 2) / (values.length - 1), height - padY - (value - min) / (max - min) * (height - padY * 2)]);
  const occupancyPoints = occupancyValues.map((value, index) => [padX + index * (width - padX * 2) / (occupancyValues.length - 1), height - padY - (value - 35) / 55 * (height - padY * 2)]);
  const line = points.map(point => point.join(',')).join(' ');
  const occupancyLine = occupancyPoints.map(point => point.join(',')).join(' ');
  const area = `${padX},${height - padY} ${line} ${width - padX},${height - padY}`;
  $('#trendTitle').textContent = period.title;
  $('#trendCompare').textContent = period.compare;
  $('#trendChart').setAttribute('viewBox', `0 0 ${width} ${height}`);
  $('#trendChart').innerHTML = `<defs><linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#42f5d1" stop-opacity=".28"/><stop offset="1" stop-color="#42f5d1" stop-opacity="0"/></linearGradient></defs><path d="M${padX} 34H${width-padX}M${padX} 66H${width-padX}M${padX} 98H${width-padX}" stroke="rgba(91,213,220,.1)"/><polygon points="${area}" fill="url(#trendArea)"/><polyline points="${line}" fill="none" stroke="#42f5d1" stroke-width="2"/><polyline points="${occupancyLine}" fill="none" stroke="#ffd252" stroke-width="2" stroke-dasharray="5 3"/><circle cx="${points.at(-1)[0]}" cy="${points.at(-1)[1]}" r="3.5" fill="#42f5d1" stroke="#fff"/><circle cx="${occupancyPoints.at(-1)[0]}" cy="${occupancyPoints.at(-1)[1]}" r="3.5" fill="#ffd252" stroke="#fff"/>`;
  enableTrendReadout(period,values,occupancyValues,points,occupancyPoints)
  $('#trendCanvas').style.width = '100%';
  $('#trendAxis').innerHTML = period.axis.map(label => `<span>${label}</span>`).join('');
}

const countyNames = city => window.GUIZHOU_COUNTY_GEOJSON?.[cityAdcodes[city]]?.features?.map(feature => feature.properties.name) || countyCatalog[city] || [];
const countyValue = (city, index, base = 18) => Math.round((base + ((cityNames.indexOf(city) + 3) * 7 + Math.max(0, index) * 11) % 27) * 10) / 10;
const countyRanking = city => countyNames(city).map((name, index) => [name, countyValue(city, index)]).sort((a, b) => b[1] - a[1]);
const cityFromSource = { 贵阳: '贵阳市', 遵义: '遵义市', 毕节: '毕节市', 黔东南: '黔东南州', 安顺: '安顺市', 黔南: '黔南州' };
const outsideCityMap = { 广东: '贵阳市', 四川: '遵义市', 重庆: '黔东南州', 湖南: '铜仁市', 浙江: '贵阳市', 广西: '黔南州', 江苏: '安顺市', 湖北: '毕节市' };
const guestSourceRows = mode => {
  if (mapDrill.level === 'county') return [['本区县游客', 56.8], ['省内其他地区', 28.4], ['省外游客', 14.8]];
  if (mode === 'outside') return dashboard.profile.outside;
  if (mapDrill.level === 'city') return countyRanking(mapDrill.city);
  return dashboard.profile[mode].map(([name, value]) => [name, value, mode === 'inside' ? cityFromSource[name] : outsideCityMap[name]]);
};

function syncGuestTabs() {
  const current = activeTabs.guestPanel === 'structure' ? activeTabs.guestStructure : activeTabs.guestSource;
  $$('[data-tab-group="guestView"] button').forEach(button => button.classList.toggle('active', button.dataset.tab === current));
}

function renderGuest() {
  const content = $('#guestContent');
  syncGuestTabs();
  if(activeTabs.guestStructure==='preference'){
    const rows = Object.entries(dashboard.preference).map(([name, items]) => `<div class="pref-row"><span>${name}</span><div class="pref-stack">${items.map(([, value, color]) => `<i style="--w:${value}%;--c:${color}"></i>`).join('')}</div></div>`).join('');
    content.innerHTML = `<div class="preference-list">${rows}<div class="pref-legend">${dashboard.preference['离店时间'].map(([name, , color]) => `<span><i style="--c:${color}"></i>${name}</span>`).join('')}</div></div>`;
    return;
  }
  if (activeTabs.guestPanel === 'structure' && activeTabs.guestStructure === 'source') {
    const items = dashboard.profile.source;
    const periodValue = inScope().reduce((s,i)=>s+seasonal[i]*26.44,0)*scopeFactor();
    const formatCount = value => `${(periodValue * value / 100).toFixed(2)}万人次`;
    const rankingMarkup = (title, share, rows) => {
      const max = Math.max(...rows.map(([, value]) => value), 1);
      return `<section class="guest-source-column"><header><strong>${title}</strong><span>${formatCount(share)} · ${share.toFixed(1)}%</span></header><div class="guest-source-list">${rows.map(([name, value, city], index) => { const drillAttribute = title.includes('省外') ? '' : mapDrill.level === 'city' ? `data-source-county="${name}"` : `data-source-city="${city || ''}"`; return `<button class="guest-source-row" ${drillAttribute}><b>${String(index + 1).padStart(2, '0')}</b><span>${name}</span><i style="--w:${value / max * 100}%"></i><strong>${formatCount(value)}</strong></button>`; }).join('')}</div></section>`;
    };
    const insideRows = guestSourceRows('inside');
    const outsideRows = guestSourceRows('outside');
    const insideShare = items.find(([name]) => name === '省内游客')?.[1] || 0;
    const outsideShare = items.find(([name]) => name === '省外游客')?.[1] || 0;
    content.innerHTML = `<div class="guest-combined"><section class="guest-source-overview"><div class="guest-source-overview-head"><strong>客源结构</strong><span>住宿接待客流构成 · ${mapDrill.level === 'province' ? '全省' : mapDrill.county || mapDrill.city}</span></div><div class="guest-source-segments">${items.map(([, value, color]) => `<i style="--w:${value}%;--c:${color}"></i>`).join('')}</div><div class="guest-source-legend">${items.map(([name, value, color]) => `<span><i style="--c:${color}"></i>${name}<b>${value}%</b></span>`).join('')}</div></section><div class="guest-source-rankings">${rankingMarkup('省内游客排行', insideShare, insideRows)}${rankingMarkup('省外游客排行', outsideShare, outsideRows)}</div></div>`;
    return;
  }
  if (activeTabs.guestPanel === 'structure') {
    const ages = dashboard.profile.ages, genders = dashboard.profile.genders;
    content.innerHTML = `<div class="demographic-layout"><div class="demographic-chart"><div class="age-ring" style="--age:${conicSegments(ages)}"></div><div class="gender-pie" style="--gender:${conicSegments(genders)}"><span>女<br>51.4%</span><span>男<br>48.6%</span></div></div><div class="demographic-legend">${genders.map(([name,value,color]) => `<div><i style="--c:${color}"></i><span>${name}（内圈）</span><b>${value}%</b></div>`).join('')}${ages.map(([name,value,color]) => `<div><i style="--c:${color}"></i><span>${name}（外圈）</span><b>${value}%</b></div>`).join('')}</div></div><div class="guest-drill-hint">外圈年龄 · 内圈性别 · 地图下钻后画像随区域更新</div>`;
    return;
  }
  const mode = activeTabs.guestSource;
  const rows = guestSourceRows(mode);
  const max = Math.max(...rows.map(([, value]) => value));
  const levelText = mapDrill.level === 'province' ? '全省市州排名' : mapDrill.level === 'city' ? `${mapDrill.city}区县排名` : `${mapDrill.county}客源结构`;
  if (mapDrill.level === 'county') {
    content.innerHTML = `<div class="county-profile"><div class="county-profile-title"><strong>${mapDrill.county}</strong><span>${mode === 'inside' ? '省内' : '省外'}客源明细</span></div><div class="county-profile-cards"><article><span>核心客源占比</span><b>56.8%</b></article><article><span>关联住宿人次</span><b>2,486</b></article><article><span>平均停留</span><b>1.86晚</b></article></div><div class="guest-drill-hint">可点击地图其他区县切换，点击“返回上一级”回到${mapDrill.city}</div></div>`;
    return;
  }
  content.innerHTML = `<div class="source-ranking"><div class="source-ranking-title"><strong>${mode === 'inside' ? '省内游客到访' : '省外游客来源'}</strong><span>${levelText} · 点击条目下钻</span></div>${rows.map(([name,value,city]) => { const drillAttribute = mapDrill.level === 'city' ? `data-source-county="${name}"` : `data-source-city="${city || ''}"`; return `<button class="source-rank-button" ${drillAttribute}><span>${name}</span><i style="--w:${value/max*100}%"></i><b>${value}%</b><em>›</em></button>`; }).join('')}</div>`;
}

const routeCount = (from, to) => {
  const popular=dashboard.popularRoutes.find(([a,b])=>a===regionToken(from)&&b===regionToken(to))
  if(popular)return popular[2]
  const fromIndex = cityNames.indexOf(from), toIndex = cityNames.indexOf(to);
  const base = dashboard.routeDemand[from] * .44 + dashboard.routeDemand[to] * .56;
  return Math.round(base * (.78 + (((fromIndex + 2) * 13 + (toIndex + 3) * 7) % 23) / 100));
};
const routeRecord = (from,to) => [regionToken(from),regionToken(to),routeCount(from,to),'跨市住宿客流'];
const cityRouteStats = city => ({ arrived: cityNames.filter(from => from !== city).map(from => routeRecord(from,city)).sort((a,b)=>b[2]-a[2]), left: cityNames.filter(to => to !== city).map(to => routeRecord(city,to)).sort((a,b)=>b[2]-a[2]) });

function renderRoutes() {
  if (activeFilters.region === '全省') {
    $('#routeTitle').textContent = '热门跨市住宿路径';
    return showProvinceRoutes();
  }
  const city = activeFilters.region, focus = regionToken(city), { arrived, left } = cityRouteStats(city);
  const ranking = (routes, mode) => routes.map(([start,end,count],index) => `<button ${routeButton([start,end],count)} class="route-rank"><b>${String(index+1).padStart(2,'0')}</b><span>${mode==='in'?`${start} → ${focus}`:`${focus} → ${end}`}</span><i style="--w:${count/routes[0][2]*100}%"></i><strong>${countFmt(totalOnScreen(count))}</strong></button>`).join('');
  $('#routeTitle').textContent = '跨市住宿客流排名';
  $('#routeScope').textContent = `${city} · 来 / 走双向客流`;
  $('#routes').className = 'city-routes';
  $('#routes').innerHTML = `<section class="route-direction incoming"><div class="route-direction-title"><b>来</b><span>游客到访</span><em>向${city}汇聚</em></div>${ranking(arrived,'in')}</section><section class="route-direction outgoing"><div class="route-direction-title"><b>走</b><span>游客离开</span><em>从${city}出发</em></div>${ranking(left,'out')}</section>`;
}

function renderOpportunity() {
  const content = $('#opportunityContent');
  if (activeFilters.region === '全省') {
    $('#opportunityTitle').textContent = '各市州平均住宿时长';
    return showStays();
  }
  const data = dashboard.gaps[activeFilters.region];
  const count = Math.round(data.count * dateFactor() * (typeFactors[activeFilters.type] || 1));
  $('#opportunityTitle').textContent = '到访贵州但未到访本市';
  $('#opportunityScope').textContent = `${activeFilters.region} · 地州层面`;
  const rows = items => items.map(([name,value],index) => `<div class="gap-row"><b>${index+1}</b><span>${name}</span><i style="--w:${Math.min(100,value*3.1)}%"></i><strong>${value}%</strong></div>`).join('');
  content.innerHTML = `<div class="gap-summary"><article><span>未到访本市游客</span><strong>${count.toLocaleString('zh-CN')}<em>人</em></strong></article><article><span>占到访贵州游客</span><strong>${data.share}<em>%</em></strong></article></div><div class="gap-grid"><section class="gap-section"><h3>这些游客去了哪里</h3><p>到访其他市州，未到访${activeFilters.region}</p>${rows(data.cities)}</section><section class="gap-section"><h3>这些游客来自哪里</h3><p>到访贵州，未到访${activeFilters.region}</p>${rows(data.origins)}</section></div>`;
}

function enableTrendReadout(period,values,occupancy,points,ratePoints){
  const chart=$('#trendChart'),tip=$('#trendTip'),canvas=$('#trendCanvas')
  const mode=activeTabs.period
  chart.insertAdjacentHTML('beforeend',`<g id="trendMarker" visibility="hidden" pointer-events="none"><line y1="5" y2="117" stroke="#86c3db" stroke-dasharray="3 3"/><circle r="4.5" fill="#42f5d1" stroke="white"/><circle r="4.5" fill="#ffd252" stroke="white"/></g>`)
  const marker=$('#trendMarker')
  let index=points.length-1
  const hide=()=>{tip.hidden=true;marker.setAttribute('visibility','hidden')}
  function show(i){
    index=limit(i,0,points.length-1)
    const [x,y]=points[index]
    const label=period.axis[index]
    const when=mode==='day'?'2026年'+label.replace('/','月')+'日':mode==='month'?'2026年'+label:label+'年'
    marker.setAttribute('transform',`translate(${x} 0)`)
    marker.setAttribute('visibility','visible')
    marker.children[1].setAttribute('cy',y)
    marker.children[2].setAttribute('cy',ratePoints[index][1])
    tip.innerHTML=`<b>${when}</b><span>接待人次 <strong>${countFmt(Math.round(values[index]*10000))} 人次</strong></span><span>入住率 <strong>${occupancy[index].toFixed(1)}%</strong></span>`
    tip.hidden=false
    const box=canvas.getBoundingClientRect()
    const pixel=(new DOMPoint(x,0).matrixTransform(chart.getScreenCTM()).x-box.left)*canvas.clientWidth/box.width
    const side=pixel<canvas.clientWidth/2?pixel+14:pixel-tip.offsetWidth-14
    tip.style.left=limit(side,2,canvas.clientWidth-tip.offsetWidth-2)+'px'
  }
  function track(e){
    const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(chart.getScreenCTM().inverse()).x
    show(Math.round((x-points[0][0])/(points.at(-1)[0]-points[0][0])*(points.length-1)))
  }
  hide()
  chart.onpointermove=track
  chart.onpointerdown=track
  chart.onpointerleave=hide
  chart.onfocus=()=>show(index)
  chart.onblur=hide
  chart.onkeydown=e=>{
    if(e.key==='Escape')hide()
    if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      e.preventDefault()
      show(e.key==='Home'?0:e.key==='End'?points.length-1:index+(e.key==='ArrowLeft'?-1:1))
    }
  }
}

// Attribute each whole traveller to a day once, so totals remain additive across date filters.
const routeWeights=seasonal.reduce((acc,day)=>{acc.push(acc.at(-1)+day/(42*.72));return acc},[0])
function routeVolume(base,first,last){
  const scale=base*(typeFactors[activeFilters.type]||1)
  return Math.round(routeWeights[last+1]*scale)-Math.round(routeWeights[first]*scale)
}
function totalOnScreen(base){
  return routeVolume(base,calendar.indexOf(activeFilters.startDate),calendar.indexOf(activeFilters.endDate))
}
function routeButton(path,base){
  return `type="button" data-trip="${path.join('→')}" data-volume="${base}" aria-haspopup="dialog"`
}
function routeFlow([start,end,base,note],index){
  return `<button ${routeButton([start,end],base)} class="flow-row"><b>${String(index+1).padStart(2,'0')}</b><span class="node">${start}</span><span class="flow-arrow">→</span><span class="node focus">${end}</span><em>${countFmt(totalOnScreen(base))} 人</em><small>逐日明细 ›</small></button>`
}
function overviewNavigation(active){
  return `<nav id="tripBrowse"><button type="button" data-show-trips aria-pressed="${active==='routes'}">热门路径</button><button type="button" data-route-back aria-pressed="${active==='cities'}">全部市州</button></nav>`
}
function openTripList(){
  $('#routeDialogTitle').textContent='跨市住宿路径'
  $('#routeDialogScope').textContent=`${activeFilters.startDate} 至 ${activeFilters.endDate} · ${activeFilters.type} · 点击路径查看逐日人数`
  $('#routeDialogBody').innerHTML=overviewNavigation('routes')+`<section class="trip-catalog">${tripData().map(([path,base],i)=>`<button ${routeButton(path,base)}><b>${String(i+1).padStart(2,'0')}</b><span>${path.join(' → ')}</span><strong>${countFmt(totalOnScreen(base))} 人</strong></button>`).join('')}</section>`
}
let activeTrip
const tripStart=$('#tripStart'),tripEnd=$('#tripEnd')
function openTrip(button){
  activeTrip=Number(button.dataset.volume)
  $('#tripName').textContent=button.dataset.trip.split('→').join('  →  ')
  $('#tripScope').textContent='跨市住宿路径 · '+activeFilters.type
  $('#tripDialog').showModal()
  resetTrip()
}
function resetTrip(){
  tripStart.value=activeFilters.startDate
  tripEnd.value=activeFilters.endDate
  tripEnd.setCustomValidity('')
  drawTrip()
}
function drawTrip(){
  const first=calendar.indexOf(tripStart.value),last=calendar.indexOf(tripEnd.value)
  if(first<0||last<first){
    tripEnd.setCustomValidity('结束日期不能早于开始日期')
    tripEnd.reportValidity()
    return
  }
  const dates=calendar.slice(first,last+1)
  const values=dates.map((_,i)=>routeVolume(activeTrip,first+i,first+i))
  const n=values.length,total=values.reduce((s,v)=>s+v,0)
  const max=Math.max(...values),peak=values.indexOf(max)
  $('#tripStats').innerHTML=[['区间累计',total],['日均人数',Math.round(total/n)],['单日最高 · '+dates[peak],max]].map(([name,v])=>`<div>${name}<strong>${countFmt(v)} <small>人</small></strong></div>`).join('')
  $('#tripDays').textContent=n+' 天'
  const body=$('#tripDaily')
  body.innerHTML=dates.map((date,i)=>`<tr data-step="${i}"><td><button type="button">${date}</button></td><td>${countFmt(values[i])}</td></tr>`).join('')
  $('#tripScroll').scrollTop=0
  const x=i=>n===1?299:55+i*488/(n-1),y=v=>178-146*v/Math.max(max,1)
  const lines=[0,.5,1].map(k=>`<path d="M55 ${y(k*max)}H543" stroke="#26465d" stroke-dasharray="4 5"/><text x="46" y="${y(k*max)+4}" text-anchor="end">${countFmt(Math.round(k*max))}</text>`).join('')
  const axis=[...new Set([0,Math.floor((n-1)/2),n-1])].map(i=>`<text x="${x(i)}" y="203" text-anchor="middle">${dates[i].slice(5)}</text>`).join('')
  const poly=values.map((v,i)=>x(i)+','+y(v)).join(' ')
  const dots=n<=20?values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="#49edd3"/>`).join(''):''
  const plot=$('#tripPlot')
  plot.innerHTML=`<svg viewBox="0 0 580 214" role="img" aria-label="每日跨市人数走势"><defs><linearGradient id="tripFill" x2="0" y2="1"><stop stop-color="#3cf6db" stop-opacity=".28"/><stop offset="1" stop-color="#3cf6db" stop-opacity="0"/></linearGradient></defs>${lines}${axis}<polygon points="${x(0)},178 ${poly} ${x(n-1)},178" fill="url(#tripFill)"/><polyline points="${poly}" fill="none" stroke="#49edd3" stroke-width="2.2" stroke-linejoin="round"/>${dots}<g id="tripFocus"><line y1="12" y2="178" stroke="#ffd270" stroke-dasharray="3 4"/><circle r="5" fill="#ffd270" stroke="white"/></g></svg>`
  let current=0
  function show(i){
    current=i
    const mark=$('#tripFocus')
    mark.setAttribute('transform',`translate(${x(i)} 0)`)
    mark.lastElementChild.setAttribute('cy',y(values[i]))
    $('#tripPoint').textContent=dates[i]+'　'+countFmt(values[i])+' 人'
    body.querySelector('.picked')?.classList.remove('picked')
    body.rows[i].classList.add('picked')
  }
  const track=e=>{
    const local=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.firstElementChild.getScreenCTM().inverse())
    show(limit(Math.round((local.x-55)/488*(n-1)),0,n-1))
  }
  plot.onpointermove=track
  plot.onclick=e=>{track(e);body.rows[current].scrollIntoView({block:'center'})}
  body.onclick=e=>{const row=e.target.closest('[data-step]');if(row)show(+row.dataset.step)}
  show(0)
}
$('#tripFilter').oninput=()=>tripEnd.setCustomValidity('')
$('#tripFilter').onsubmit=e=>{e.preventDefault();drawTrip()}
$('#tripReset').onclick=resetTrip
$('#tripClose').onclick=()=>$('#tripDialog').close()
for(const root of [$('#routes'),$('#routeDialogBody')]){
  root.addEventListener('click',e=>{
    const button=e.target.closest('[data-trip]')
    if(button)openTrip(button)
    if(e.target.closest('[data-show-trips]'))openTripList()
  })
}

function openRouteCity(city){const {arrived,left}=cityRouteStats(city);$('#routeDialogTitle').textContent=`${city}游客住宿路径`;$('#routeDialogScope').textContent=`${activeFilters.type} · ${activeFilters.startDate} 至 ${activeFilters.endDate}`;$('#routeDialogBody').innerHTML=`<button class="route-back" data-route-back>返回全部市州</button><section class="route-detail-grid"><article><h3>游客到访 · 向${city}汇聚</h3>${arrived.map((route,index)=>routeFlow(route,index)).join('')}</article><article><h3>游客离开 · 从${city}出发</h3>${left.map((route,index)=>routeFlow(route,index)).join('')}</article></section>`;}
function openRouteOverview(){ $('#routeDialogTitle').textContent='游客住宿路径详情';$('#routeDialogScope').textContent=`${activeFilters.startDate} 至 ${activeFilters.endDate} · ${activeFilters.type}`;$('#routeDialogBody').innerHTML=`${overviewNavigation('cities')}<div class="route-city-list">${cityNames.map((city,index)=>{const {arrived,left}=cityRouteStats(city);const total=[...arrived,...left].reduce((sum,route)=>sum+totalOnScreen(route[2]),0);return `<button data-route-city="${city}"><b>${String(index+1).padStart(2,'0')}</b><span>${city}</span><em>${countFmt(total)} 人</em><small>到访 8 个市州 / 离开 8 个市州</small></button>`;}).join('')}</div>`;}
$('#routeDetail').addEventListener('click',()=>{activeFilters.region==='全省'?openTripList():openRouteCity(activeFilters.region);$('#routeDialog').showModal();});
$('#routeDialogBody').addEventListener('click',event=>{const city=event.target.closest('[data-route-city]');const back=event.target.closest('[data-route-back]');if(city)openRouteCity(city.dataset.routeCity);if(back)openRouteOverview();});
$('#closeRouteDialog').addEventListener('click',()=>$('#routeDialog').close());
$('#routeDialog').addEventListener('click',event=>{if(event.target===$('#routeDialog'))$('#routeDialog').close();});

let supplyView='overview'
$('#supplyMode').onclick=e=>{
  const button=e.target.closest('[data-view]')
  if(!button)return
  supplyView=button.dataset.view
  renderSupply()
}
$('#guestContent').onclick=e=>{
  const {sourceCity,sourceCounty}=e.target.closest('[data-source-city],[data-source-county]')?.dataset||{}
  if(sourceCity)navigate(sourceCity)
  else if(sourceCounty)navigate(activeFilters.region,sourceCounty)
}
$('#opportunityContent').onclick=e=>{
  const city=e.target.closest('[data-opportunity-city]')?.dataset.opportunityCity
  if(city)navigate(city)
}
function navigate(region,county=''){
  Object.assign(activeFilters,{region,county:region==='全省'?'':county})
  $('#regionFilter').value=region
  const label=[region,currentDistrict()].filter(Boolean).join(' · ')
  $('#currentRegionLabel').textContent=label
  $('#coverage').textContent='星级旅游饭店'
  $('#allYear').classList.toggle('selected',inScope().length===365)
  $('#realWeek').classList.toggle('selected',inScope().length===7&&inScope().every(isSample))
  updateTrendModel()
  $('#scopeSummary').textContent=label+' · '+activeFilters.type+' ｜ '+activeFilters.startDate+' 至 '+activeFilters.endDate
  $('#mapBack').disabled=province()
  $('#mapHint').textContent=province()?'点击市州下钻':(county?'点击其他区县切换':'点击区县下钻')+' · 点击空白返回'
  renderMap()
  updateSampleMap()
  renderSupply()
  renderCountyPrices()
  renderOperation()
  renderMetrics()
  drawTrend()
  renderGuest()
  renderOpportunity()
  renderRoutes()
}
function back(){
  if(!province())navigate(currentDistrict()?activeFilters.region:'全省')
}
$('#mapBack').onclick=back
$('.map-stage').onclick=e=>{
  const node=e.target.closest('[data-city],[data-county],[data-label]')
  if(!node)return back()
  const {city,county,label}=node.dataset
  navigate(city||activeFilters.region,county||label)
}
function applyRange(start,end){
  $('#startDate').value=start
  $('#endDate').value=end
  $('#filterForm').requestSubmit()
}
$('#allYear').onclick=()=>applyRange(calendar[0],calendar.at(-1))
$('#realWeek').onclick=()=>applyRange('2026-08-10','2026-08-16')
$('#filterForm').onsubmit=e=>{
  e.preventDefault()
  const startDate=$('#startDate').value
  if($('#endDate').value<startDate)$('#endDate').value=startDate
  activeFilters.type=$("#typeFilter").value
  activeTabs.supply=({"酒店":"hotel","民宿":"homestay","客栈及其他":"other"})[activeFilters.type]||activeTabs.supply
  Object.assign(activeFilters,{startDate,endDate:$('#endDate').value})
  navigate($('#regionFilter').value,$('#regionFilter').value===activeFilters.region?currentDistrict():'')
}
$$('[data-tab-group]').forEach(group=>group.onclick=e=>{
  const button=e.target.closest('[data-tab]')
  if(!button)return
  const key=group.dataset.tabGroup
  activeTabs[key]=button.dataset.tab
  group.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===button))
  if(key==='operation')renderOperation()
  else if(key==='period'){drawTrend();renderGuest()}
  else if(key==='supply')renderSupply()
  else if(key==='guestView'){
    activeTabs.guestStructure=button.dataset.tab
    renderGuest()
  }
})
const geometryPolygons = feature => feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
const flattenCoordinates = feature => geometryPolygons(feature).flat(2);
const pathFor = (feature, project) => geometryPolygons(feature).map(polygon => polygon.map(ring => `${ring.map(([lng,lat],index) => `${index?'L':'M'}${project(lng,lat).join(' ')}`).join('')}Z`).join('')).join('');
const featureBounds = feature => { const coordinates = flattenCoordinates(feature); const lngs = coordinates.map(([lng]) => lng), lats = coordinates.map(([, lat]) => lat); return { minLng: Math.min(...lngs), maxLng: Math.max(...lngs), minLat: Math.min(...lats), maxLat: Math.max(...lats) }; };

function renderMap() {
  const geo = window.GUIZHOU_GEOJSON;
  if (!geo?.features?.length) { $('#geoRegions').innerHTML = '<text x="410" y="215" text-anchor="middle" fill="#9bc2ca">贵州省地图数据加载失败</text>'; return; }
  const cityView = !province();
  const countyGeo = cityView ? window.GUIZHOU_COUNTY_GEOJSON?.[cityAdcodes[activeFilters.region]] : null;
  if (cityView && !countyGeo?.features?.length) { $('#geoRegions').innerHTML = '<text x="410" y="215" text-anchor="middle" fill="#9bc2ca">区县地图数据加载失败</text>'; $('#mapLabels').innerHTML = ''; return; }
  const mapFeatures = cityView ? countyGeo.features : geo.features;
  const coordinates = mapFeatures.flatMap(flattenCoordinates);
  const lngs = coordinates.map(([lng])=>lng), lats = coordinates.map(([,lat])=>lat);
  const minLng=Math.min(...lngs),maxLng=Math.max(...lngs),minLat=Math.min(...lats),maxLat=Math.max(...lats);
  const width=820,height=430,padding=25,ratio=Math.min((width-padding*2)/(maxLng-minLng),(height-padding*2)/(maxLat-minLat));
  const offsetX=(width-(maxLng-minLng)*ratio)/2,offsetY=(height-(maxLat-minLat)*ratio)/2;
  const project=(lng,lat)=>[offsetX+(lng-minLng)*ratio,height-offsetY-(lat-minLat)*ratio];
  if (!cityView) {
    $('#geoRegions').innerHTML=geo.features.map(feature=>{const name=cityShortName(feature.properties.name);return `<path class="city-region" data-city="${name}" d="${pathFor(feature,project)}"></path>`;}).join('');
    $('#mapLabels').innerHTML=geo.features.map(feature=>{const [lng,lat]=feature.properties.centroid||feature.properties.center;const [x,y]=project(lng,lat);return `<text class="city-label" data-city="${cityShortName(feature.properties.name)}" x="${x}" y="${y+3}">${cityShortName(feature.properties.name)}</text>`;}).join('');

    return;
  }
  $('#geoRegions').innerHTML=mapFeatures.map((feature,index)=>{const selected=feature.properties.name===currentDistrict();return `<path class="county-region${selected?' is-selected':''}" data-county="${feature.properties.name}" d="${pathFor(feature,project)}"></path>`;}).join('');
  $('#mapLabels').innerHTML=mapFeatures.map(feature=>{const fallback=featureBounds(feature);const [lng,lat]=feature.properties.centroid||feature.properties.center||[(fallback.minLng+fallback.maxLng)/2,(fallback.minLat+fallback.maxLat)/2];const [x,y]=project(lng,lat);return `<text class="county-label" data-label="${feature.properties.name}" style="pointer-events:all;cursor:pointer" x="${x}" y="${y+3}">${feature.properties.name}</text>`;}).join('');
}

const fullWeek=sampleDays
const empty=msg=>'<div class="unreported">'+msg+'</div>'
function periodReport(hotels,indices){
  const list=hotels.map(t=>numbers(t,indices))
  const daily=indices.map((i,j)=>{
    let amount=0,pairs=0,visits=0,reporting=0
    for(const t of list){
      const guests=t.guests[j]
      if(guests==null)continue
      visits+=guests
      reporting++
      if(t.quotes[j]>0){
        pairs++
        amount+=guests*t.quotes[j]/2
      }
    }
    return {date:daysGY[i].slice(5).replace('-','/'),visits:reporting?visits:null,amount:pairs?amount:null,pairs,reporting}
  })
  const count=key=>daily.reduce((s,t)=>s+(t[key]??0),0)
  const pairs=count('pairs'),daysReported=daily.filter(t=>t.reporting).length
  return {...summary(list),list,daily,pairs,daysReported,reporting:count('reporting'),
    guests:daysReported?count('visits'):null,amount:pairs?count('amount'):null}
}
function renderMetrics(){
  const hotels=localRows('stars'),indices=inScope(),r=periodReport(hotels,indices)
  const week=indices.length===7&&indices.every(isSample)?r:periodReport(hotels,fullWeek)
  const n=v=>v==null?'—':countFmt(v)
  const set=[
    ['总入住人数',n(r.guests),'人次',r.visits+' 家有入住记录','guest'],
    ['平均单日入住人数',cost(r.daysReported?r.guests/r.daysReported:null),'人次',r.daysReported+' 天有记录','guest'],
    ['当周酒店入住总人数',n(week.guests),'人次','2026.08.10 — 08.16','guest',true],
    ['总住宿消费（估算）',cost(r.amount==null?null:r.amount/(r.amount>=1e8?1e8:1e4)),r.amount>=1e8?'亿元':'万元',n(r.pairs)+' 条同店同日记录','both'],
    ['平均酒店日价',cost(r.avg),'元/间夜',n(r.n)+' 条有效最低报价','price'],
    ['当周酒店入住价格',cost(week.avg),'元/间夜','2026.08.10 — 08.16','price',true]]
  $('#kpis').innerHTML=set.map(([name,value,unit,note,state,fixed],i)=>
    `<button class="kpi sample-kpi ${i>2?'kpi-consumption':''}" data-book="stars" data-state="${state}" ${fixed?'data-week':''}>
    <span>${name}</span><strong>${value}<em>${unit}</em></strong><small>${note} ↗</small></button>`).join('')
}
