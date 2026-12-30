const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const scaleScreen = () => $('#screen').style.setProperty('--screen-scale', Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
addEventListener('resize', scaleScreen);
scaleScreen();

const colors = ['#28efff', '#42f5d1', '#ffd252', '#1678ff', '#ff8a5c', '#7288ff', '#55b9ff', '#9bf4b2', '#d67cff'];
const dashboard = {
  cities: [
    ['贵阳市', 82.4, 4.86, 16820], ['黔东南州', 84.7, 3.82, 3280], ['遵义市', 68.8, 3.21, 2540],
    ['安顺市', 76.2, 2.94, 1580], ['黔南州', 71.3, 2.47, 2180], ['毕节市', 58.2, 2.18, 1820],
    ['铜仁市', 60.5, 1.93, 1430], ['六盘水市', 43.1, 1.51, 2960], ['黔西南州', 47.6, 1.39, 1280]
  ],
  cityStay: [['黔东南州', 2.16], ['黔西南州', 2.04], ['六盘水市', 1.96], ['安顺市', 1.89], ['贵阳市', 1.84], ['黔南州', 1.78], ['遵义市', 1.72], ['铜仁市', 1.67], ['毕节市', 1.61]],
  periods: {
    day: { title: '日接待人次与入住率趋势' },
    month: { title: '月接待人次与入住率趋势' },
    year: { title: '年接待人次与入住率趋势' }
  },
  profile: {
    source: [['省内游客', 37.5, '#1678ff'], ['省外游客', 61.3, '#42f5d1'], ['境外游客', 1.2, '#ffd252']],
    outside: [['广东', 16.8], ['四川', 14.2], ['重庆', 11.7], ['湖南', 9.3], ['浙江', 7.8], ['广西', 5.6], ['江苏', 5.2], ['湖北', 4.7]],
    inside: [['贵阳', 25.4], ['遵义', 18.2], ['毕节', 14.7], ['黔东南', 11.9], ['安顺', 9.8], ['黔南', 8.6]],
    ages: [['18岁以下', 5, '#7288ff'], ['18-24岁', 18, '#42f5d1'], ['25-35岁', 30, '#ffd252'], ['35-45岁', 22, '#28efff'], ['45岁以上', 25, '#91b7ff']],
    genders: [['女', 51.4, '#ffd252'], ['男', 48.6, '#42f5ff']]
  },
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


const supplyTabFor=type=>({'民宿':'homestay','客栈及其他':'other'})[type]||'hotel'
const activeTabs = { supply:'hotel', period: 'day', operation: 'price', guestPanel: 'structure', guestStructure: 'source', guestSource: 'inside' };
const mapDrill = {
  get level(){return activeFilters.county?'county':activeFilters.region==='全省'?'province':'city'},
  get city(){return activeFilters.region==='全省'?null:activeFilters.region},
  get county(){return activeFilters.county}
};
const selectedDays = () => Math.max(1, Math.round((new Date(activeFilters.endDate) - new Date(activeFilters.startDate)) / 86400000) + 1);
const dateFactor = () => inScope().reduce((s,i)=>s+seasonal[i],0)/(42*.72);
const regionToken = region => region.replace(/市|州/g, '').replace('苗族侗族自治', '').replace('布依族苗族自治', '');
const cityShortName = name => name.replace('苗族侗族自治州', '州').replace('布依族苗族自治州', '州');
const heatColor = heat => heat >= 80 ? '#00eefa' : heat >= 70 ? '#1678ff' : heat >= 60 ? '#0d55d8' : heat >= 50 ? '#0a3c8c' : '#082b61';
const conicSegments = items => { let cursor = 0; return items.map(([, value, color]) => { const start = cursor; cursor += value; return `${color} ${start}% ${cursor}%`; }).join(','); };
function renderTrendMetrics(period) {
  const visitors = Number.isFinite(period.value) ? Math.round(period.value * 10000) : null;
  const items = [
    [period.label, visitors != null && visitors < 10000 ? visitors : period.value, visitors != null && visitors < 10000 ? '人次' : '万人次', 2],
    [activeTabs.period==='year'?'2026 入住率':'入住率', period.current, '%', 1],
    [activeTabs.period==='year'?'2026 平均入住天数':'平均入住天数', modeledStay(activeTabs.period==='day'?period.dates.map(d=>calendar.indexOf(d)):inScope()), '天', 2]
  ];
  $('#trendMetrics').innerHTML = items.map(([label, value, unit, digits]) => {
    const formatted = Number.isFinite(value) ? value.toLocaleString('zh-CN', { maximumFractionDigits: digits }) + '<em>' + unit + '</em>' : '—';
    return `<article><span>${label}</span><strong>${formatted}</strong></article>`;
  }).join('');
}

const dayWindowSize=30
let trendDrag=null
function shiftTrend(start){
  const full=dashboard.periods.day
  const next=limit(start,0,Math.max(0,full.axis.length-dayWindowSize))
  if(next===full.offset)return
  full.offset=next
  drawTrend()
}
function visibleTrend(){
  const full=dashboard.periods[activeTabs.period]
  if(activeTabs.period!=='day')return full
  const period={...full}
  for(const key of ['axis','values','occupancy','flags','dates']){
    period[key]=full[key].slice(full.offset,full.offset+dayWindowSize)
  }
  const end=period.axis.at(-1)
  period.label=end+' 接待'
  period.value=period.values.at(-1)
  period.current=period.occupancy.at(-1)
  const range=period.axis.length===1?end:period.axis[0]+' – '+end
  period.compare=range
  return period
}
function drawTrend() {
  const period=visibleTrend()
  const scrolling=activeTabs.period==='day'&&dashboard.periods.day.axis.length>dayWindowSize
  const prev=$('#prevDays'),next=$('#nextDays')
  prev.hidden=next.hidden=!scrolling
  prev.disabled=!scrolling||!period.offset
  next.disabled=!scrolling||period.offset+dayWindowSize>=dashboard.periods.day.axis.length
  prev.onclick=()=>shiftTrend(period.offset-dayWindowSize)
  next.onclick=()=>shiftTrend(period.offset+dayWindowSize)
  $('#trendChart').style.cursor=scrolling?(trendDrag?'grabbing':'grab'):'crosshair'
  const {values, occupancy, axis} = period;
  renderTrendMetrics(period);
  const width = 490, height = 122, padX = 14, padY = 15;
  const x = i => axis.length < 2 ? width / 2 : padX + i * (width - 2 * padX) / (axis.length - 1);
  const valid = values.filter(Number.isFinite);
  const low = valid.length ? Math.min(...valid) * .92 : 0;
  const high = Math.max(.0001, ...valid) * 1.05;
  const rateMax = Math.max(100, ...occupancy.filter(Number.isFinite));
  const project = (series, min, max) => axis.map((_, i) => [x(i), Number.isFinite(series[i])
    ? height - padY - (series[i] - min) / (max - min) * (height - padY * 2) : null]);
  const points = project(values, low, high);
  const ratePoints = project(occupancy, 0, rateMax);
  // Missing records break the line. Keep a dot for each isolated observation.
  function plot(series, color, dashed) {
    const segments = [];
    series.forEach((point, i) => {
      if (point[1] == null) return;
      if (series[i-1]?.[1] == null) segments.push([]);
      segments.at(-1).push(point);
    });
    return segments.map(segment => {
      const line = segment.join(' ');
      const [endX, endY] = segment.at(-1);
      const dot = `<circle cx="${endX}" cy="${endY}" r="3.5" fill="${color}" stroke="#fff"/>`;
      if (segment.length === 1) return dot;
      const area = dashed ? '' : `<polygon points="${segment[0][0]},${height-padY} ${line} ${endX},${height-padY}" fill="url(#trendArea)"/>`;
      return area + `<polyline points="${line}" fill="none" stroke="${color}" stroke-width="2" ${dashed ? 'stroke-dasharray="5 3"' : ''}/>` + dot;
    }).join('');
  }
  const hasRate = occupancy.some(Number.isFinite);
  $('.trend-legend .occupancy').style.display = hasRate ? '' : 'none';
  $('#trendTitle').textContent = hasRate ? period.title : period.title.replace('与入住率','');
  $('#trendCompare').textContent = period.compare;
  const chart = $('#trendChart');
  chart.setAttribute('viewBox', `0 0 ${width} ${height}`);
  chart.setAttribute('aria-label', $('#trendTitle').textContent+(scrolling?'，左右拖动或按 PageUp、PageDown 翻页':''));
  chart.innerHTML = `<defs><linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#42f5d1" stop-opacity=".28"/><stop offset="1" stop-color="#42f5d1" stop-opacity="0"/></linearGradient></defs><path d="M${padX} 34H${width-padX}M${padX} 66H${width-padX}M${padX} 98H${width-padX}" stroke="rgba(91,213,220,.1)"/>` +
    plot(points,'#42f5d1',false) + plot(ratePoints,'#ffd252',true);
  enableTrendReadout(period, values, occupancy, points, ratePoints);
  $('#trendCanvas').style.width = '100%';
  const ticks = Math.min(axis.length, activeTabs.period === 'day' ? 7 : 12);
  $('#trendAxis').style.justifyContent = ticks < 2 ? 'center' : 'space-between';
  $('#trendAxis').innerHTML = Array.from({length:ticks}, (_,i) =>
    `<span>${axis[Math.round(i * (axis.length - 1) / Math.max(1,ticks - 1))]}</span>`
  ).join('');
}


const countyValue = (city, index, base = 18) => Math.round((base + ((cityNames.indexOf(city) + 3) * 7 + Math.max(0, index) * 11) % 27) * 10) / 10;
const countyRanking = city => countyNames(city).map((name, index) => [name, countyValue(city, index)]).sort((a, b) => b[1] - a[1]);
const cityFromSource = { 贵阳: '贵阳市', 遵义: '遵义市', 毕节: '毕节市', 黔东南: '黔东南州', 安顺: '安顺市', 黔南: '黔南州' };
const outsideCityMap = { 广东: '贵阳市', 四川: '遵义市', 重庆: '黔东南州', 湖南: '铜仁市', 浙江: '贵阳市', 广西: '黔南州', 江苏: '安顺市', 湖北: '毕节市' };
const guestSourceRows = mode => {
  if (mode === 'outside') return dashboard.profile.outside;
  if (mapDrill.level === 'county') return [['本区县游客', 56.8], ['省内其他地区', 43.2]];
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
    const visits = scopeVisits(inScope());
    const formatCount = value => {
      if (visits == null) return '—';
      const n = Math.round(visits * value / 100);
      return n < 10000 ? countFmt(n) + '人次' : (n / 10000).toFixed(2) + '万人次';
    };
    const rankingMarkup = (title, share, rows) => {
      const max = Math.max(...rows.map(([, value]) => value), 1);
      const weight=Math.max(100,rows.reduce((sum,r)=>sum+r[1],0));
      return `<section class="guest-source-column"><header><strong>${title}</strong><span>${formatCount(share)} · ${share.toFixed(1)}%</span></header><div class="guest-source-list">${rows.map(([name, value, city], index) => { const drillAttribute = title.includes('省外') ? '' : mapDrill.level === 'city' ? `data-source-county="${name}"` : `data-source-city="${city || ''}"`; return `<button class="guest-source-row" ${drillAttribute}><b>${String(index + 1).padStart(2, '0')}</b><span>${name}</span><i style="--w:${value / max * 100}%"></i><strong>${formatCount(value*share/weight)}</strong></button>`; }).join('')}</div></section>`;
    };
    const insideRows = guestSourceRows('inside');
    const outsideRows = guestSourceRows('outside');
    const insideShare = items.find(([name]) => name === '省内游客')?.[1] || 0;
    const outsideShare = items.find(([name]) => name === '省外游客')?.[1] || 0;
    content.innerHTML = `<div class="guest-combined"><section class="guest-source-overview"><div class="guest-source-overview-head"><strong>客源结构</strong><span>${mapDrill.level === 'province' ? '全省' : mapDrill.county || mapDrill.city}</span></div><div class="guest-source-segments">${items.map(([, value, color]) => `<i style="--w:${value}%;--c:${color}"></i>`).join('')}</div><div class="guest-source-legend">${items.map(([name, value, color]) => `<span><i style="--c:${color}"></i>${name}<b>${value}%</b></span>`).join('')}</div></section><div class="guest-source-rankings">${rankingMarkup('省内游客排行', insideShare, insideRows)}${rankingMarkup('省外游客排行', outsideShare, outsideRows)}</div></div>`;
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
    if (!points.length) return
    index=limit(i,0,points.length-1)
    const [x,y]=points[index]
    const label=period.axis[index]
    const when=mode==='year'?label:period.dates[index].slice(0,4)+'年'+(mode==='day'?label.replace('/','月')+'日':label)
    marker.setAttribute('transform',`translate(${x} 0)`)
    marker.setAttribute('visibility','visible')
    for (const [circle,cy] of [[marker.children[1], y], [marker.children[2], ratePoints[index][1]]]) {
      circle.style.display = cy == null ? 'none' : ''
      if (cy != null) circle.setAttribute('cy', cy)
    }
    const flag = period.flags?.[index]
    const visitors = values[index] == null ? '—' : countFmt(Math.round(values[index]*10000)) + ' 人次'
    const rate = occupancy[index] == null ? '—' : occupancy[index].toFixed(1) + '%'
    tip.innerHTML=`<b>${when}</b>${flag ? ' · ' + escapeText(flag) : ''}<span>接待人次 <strong>${visitors}</strong></span>${mode==='year'?'':'<span>入住率 <strong>'+rate+'</strong></span>'}`
    tip.hidden=false
    const box=canvas.getBoundingClientRect()
    const pixel=(new DOMPoint(x,0).matrixTransform(chart.getScreenCTM()).x-box.left)*canvas.clientWidth/box.width
    const side=pixel<canvas.clientWidth/2?pixel+14:pixel-tip.offsetWidth-14
    tip.style.left=limit(side,2,canvas.clientWidth-tip.offsetWidth-2)+'px'
  }
  function track(e){
    if (points.length < 2) return show(0)
    const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(chart.getScreenCTM().inverse()).x
    show(Math.round((x-points[0][0])/(points.at(-1)[0]-points[0][0])*(points.length-1)))
  }
  hide()
  const movable=mode==='day'&&dashboard.periods.day.axis.length>dayWindowSize
  chart.onpointermove=e=>{
    if(trendDrag?.id!==e.pointerId)return track(e)
    const delta=Math.round((trendDrag.x-e.clientX)*dayWindowSize/trendDrag.width)
    if(delta||trendDrag.moved){
      trendDrag.moved=true
      hide()
      shiftTrend(trendDrag.start+delta)
    }
  }
  chart.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    track(e)
    if(!movable)return
    trendDrag={id:e.pointerId,x:e.clientX,start:period.offset,width:chart.getBoundingClientRect().width}
    chart.setPointerCapture(e.pointerId)
    chart.style.cursor='grabbing'
  }
  chart.onpointerup=chart.onpointercancel=chart.onlostpointercapture=e=>{
    if(trendDrag?.id!==e.pointerId)return
    trendDrag=null
    chart.style.cursor='grab'
  }
  chart.onpointerleave=hide
  chart.onfocus=()=>show(index)
  chart.onblur=hide
  chart.onkeydown=e=>{
    if(e.key==='Escape')hide()
    if(movable&&['PageUp','PageDown','Home','End'].includes(e.key)){
      e.preventDefault()
      shiftTrend(e.key==='Home'?0:e.key==='End'?Infinity:period.offset+(e.key==='PageUp'?-30:30))
      chart.onfocus()
      return
    }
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
  updateAnalysisLink()
  const label=[region,currentDistrict()].filter(Boolean).join(' · ')
  $('#currentRegionLabel').textContent=label
  const scope=inScope()
  $('#timeMode').textContent='2026 · '+selectedPeriod(scope).label
  for(const b of document.querySelectorAll('#filterForm [data-period]')){
    const p=screenPeriods[b.dataset.period]
    const selected=p.from===activeFilters.startDate&&p.to===activeFilters.endDate
    b.classList.toggle('selected',selected)
    b.setAttribute('aria-pressed',String(selected))
  }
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
for(const b of document.querySelectorAll('#filterForm [data-period]'))b.onclick=()=>{
  const {from,to}=screenPeriods[b.dataset.period]
  applyRange(from,to)
}
function updateAnalysisLink(){
  $('#analysisLink').href=Forecast.link('analysis/index.html',$('#coverage').value)+(activeTabs.operation==='forecast'?'#forecast':'')
}
$('#coverage').onchange=()=>{renderMetrics();if(['revenue','forecast'].includes(activeTabs.operation))renderOperation();updateAnalysisLink()}
$('#filterForm').onsubmit=e=>{
  e.preventDefault()
  const startDate=$('#startDate').value
  if($('#endDate').value<startDate)$('#endDate').value=startDate
  activeFilters.type=$("#typeFilter").value
  activeTabs.supply=supplyTabFor(activeFilters.type)
  Object.assign(activeFilters,{startDate,endDate:$('#endDate').value})
  navigate($('#regionFilter').value,$('#regionFilter').value===activeFilters.region?currentDistrict():'')
}
$$('[data-tab-group]').forEach(group=>group.onclick=e=>{
  const button=e.target.closest('[data-tab]')
  if(!button)return
  const key=group.dataset.tabGroup
  activeTabs[key]=button.dataset.tab
  group.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===button))
  if(key==='operation'){renderOperation();updateAnalysisLink()}
  else if(key==='period'){drawTrend();renderGuest()}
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

const empty=msg=>'<div class="unreported">'+msg+'</div>'
function showDailyReport(indices){
  const report=marketReport(indices)
  const projection=Forecast.current('all')
  const format=(v,fmt=countFmt)=>v==null?'—':fmt(v)
  $('#dailyTitle').textContent=(currentDistrict()||activeFilters.region)+' · 住宿经营日报'
  $('#dailyScope').textContent=calendar[indices[0]]+' 至 '+calendar[indices.at(-1)]+'　接待 '+format(report.guests)+
    ' 人次　有效报价 '+countFmt(report.n)+' 条　均价 '+cost(report.avg)+' 元　同店同日 '+countFmt(report.pairedGuests)+' 人次'
  $('#dailyRows').innerHTML=report.daily.map(({index:i,n,visits,avg,pairs,pairedGuests,amount})=>{
    const fields=[calendar[i],format(visits),format(n||null),format(avg,cost),format(pairs?pairedGuests:null),format(projection.rows.length?projection.daily[i].amount:null,cost)]
    return '<tr>'+fields.map(s=>'<td>'+s+'</td>').join('')+'</tr>'
  }).join('')
  $('#dailyReport').showModal()
  $('#dailyReport .daily-scroll').scrollTop=0
}
$('#closeDaily').onclick=()=>$('#dailyReport').close()
$('#kpis').onclick=e=>{
  if(e.target.closest('[data-projection]')){
    const group=$('#coverage').value
    return openIncome(Forecast.current(group),true,group,-1)
  }
  const b=e.target.closest('[data-daily]')
  if(b)showDailyReport(inScope())
}
function renderMetrics(){
  const group=$('#coverage').value
  const all=group==='all',indices=inScope()
  const r=all?marketReport(indices):periodReport(localRows(group).filter(h=>matchesStayType(h)),indices)
  const period=selectedPeriod(indices)
  const projection=Forecast.current(group)
  const amount=projection.rows.length?projection.full.total:null
  const predictedVisits=projection.rows.reduce((sum,r)=>sum+r.visits,0)
  const note=period.span+' · '+Forecast.label(group)
  const groupLabel=group==='stars'?'星级饭店':'关联门店'
  const n=v=>v==null?'—':countFmt(v)
  const set=[
    ['总入住人次',n(r.guests),'人次',all?(activeFilters.type==='全部类型'?'全量入住 · 逐日汇总':'按住宿类型'):groupLabel+' · '+r.visits+' 家','guest'],
    ['平均单日入住人次',cost(r.daysReported?r.guests/r.daysReported:null),'人次',r.daysReported+' 天有效','guest'],
    ['入住人次预测',n(amount==null?null:predictedVisits),'人次',note,'projection'],
    ['住宿消费预测',cost(amount==null?null:amount/(amount>=1e8?1e8:1e4)),amount>=1e8?'亿元':'万元',amount==null?'暂无匹配场所':Forecast.label(group)+' · '+n(projection.rows.length)+' 家','projection'],
    ['平均每日报价',cost(r.avg),'元/间夜',r.n?(all&&province()&&activeFilters.type!=='全部类型'?'贵阳名录 · ':'')+n(r.n)+' 条报价':'暂无可定位报价','price'],
    ['入住均价预测',cost(projection.full.sold?projection.full.room/projection.full.sold:null),'元/间夜',note,'projection']]
  $('#kpis').innerHTML=set.map(([name,value,unit,note,state,stayType],i)=>
    `<button class="kpi sample-kpi ${i>2?'kpi-consumption':''}" ${state==='projection'?'data-projection':all&&state!=='both'?'data-daily':'data-book="'+(all?'linked':group)+'"'} data-state="${state}" ${value==='—'?'disabled':''} data-stay-type="${stayType||activeFilters.type}">
    <span>${name}</span><strong>${value}<em>${unit}</em></strong><small>${note}${value==="—"?"":" ↗"}</small></button>`).join('')
}
