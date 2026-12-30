const priceScale=[
 [300,'低于 300','#166ec4'],[500,'300 – 499','#039bbd'],
 [700,'500 – 699','#0ab497'],[900,'700 – 899','#e2a036'],
 [Infinity,'900 及以上','#ed644a'],[null,'暂无报价','#24405a']
]
// Place labels outside the dense urban core, keeping their anchors on the actual districts.
const priceAnchors={'观山湖区':[222,311],'白云区':[222,179],'云岩区':[644,264],'南明区':[635,330],'乌当区':[629,199]}
function updateSampleMap(){
 const days=inScope(),rows=cityStars().map(t=>numbers(t,days))
 const areas=[],labels=$$('#mapLabels text')
 const scope=currentDistrict()||activeFilters.region
 $('#mapTitle').textContent=activeFilters.region+'星级饭店价格地图'
 $('#map').setAttribute('aria-label',$('#mapTitle').textContent+'，每日最低报价均值，元/间夜')
 $('#priceLegend').innerHTML='<strong>均价 · 元/间夜</strong>'+priceScale.map(([,name,color])=>
   `<span><i style="background:${color}"></i>${name}</span>`).join('')
 for(const path of $$('#geoRegions path')){
   const {city,county}=path.dataset,name=city||county
   const group=summary(rows.filter(t=>city?t.city===city:sameArea(t.d,county)))
   const {avg,has,n}=group
   areas.push({name,...group})
   const band=avg==null?priceScale.at(-1):priceScale.find(([max])=>avg<max)
   path.style.setProperty('--city-color',band[2])
   const label=labels.find(el=>(el.dataset.city||el.dataset.label)===name)
   const hint=avg==null?name+' · 暂无有效报价':name+' · '+cost(avg)+' 元/间夜 · '+has+' 家 · '+n+' 条报价'
   for(const el of [path,label]){
     el.setAttribute('aria-label',hint)
     const title=document.createElementNS('http://www.w3.org/2000/svg','title')
     title.textContent=hint
     el.append(title)
   }
   if(avg==null||(!province()&&!gy()&&name!==currentDistrict()))continue
   const x=Number(label.getAttribute('x')),y=Number(label.getAttribute('y'))
   const anchor=gy()&&priceAnchors[name]
   const [tx,ty]=anchor||[x,y-6]
   if(anchor){
     const end=tx+(tx<x?42:-42)
     $('#mapLabels').insertAdjacentHTML('afterbegin',`<path class="price-leader" d="M${x} ${y} L${end} ${ty+3} H${tx}"/>`)
   }
   label.setAttribute('x',tx)
   label.setAttribute('y',ty)
   label.classList.add('priced')
   label.insertAdjacentHTML('beforeend',`<tspan x="${tx}" dy="20" ${city?`data-city="${city}"`:`data-label="${county}"`}>¥${cost(avg)}</tspan>`)
 }
 const active=summary(rows.filter(t=>sameArea(t.d,currentDistrict())))
 const covered=areas.filter(a=>a.has)
 $('#mapInsight').textContent=scope+' · '+(active.n?'均价 ¥'+cost(active.avg)+' / 间夜':'暂无有效报价')
 $('#mapRanking').textContent=active.n?active.has+' 家 · '+active.n+' 条有效报价':''
 if(!currentDistrict())$('#mapRanking').textContent+=
    (active.n?' ｜ ':'')+covered.length+'/'+areas.length+(province()?' 个市州':' 个区县')+'有报价'
}
function spark(a,indices=inScope()){
  const series=aggregateSeries(a,indices)
  a=series.values
  const nums=a.filter(v=>v!=null)
  if(!nums.length)return '<small>暂无报价</small>'
  const min=Math.min(...nums),max=Math.max(...nums)
  const x=i=>a.length===1?58:5+i*106/(a.length-1), y=v=>min===max?16:27-(v-min)*22/(max-min)
  return `<svg viewBox="0 0 116 32" aria-label="报价走势">${a.map((v,i)=>v==null?'':`${i&&a[i-1]!=null?`<line x1="${x(i-1)}" x2="${x(i)}" y1="${y(a[i-1])}" y2="${y(v)}" stroke="currentColor" stroke-width="1.9"/>`:''}<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="currentColor"><title>${series.labels[i]}：${v}元</title></circle>`).join('')}</svg>`
}
// Guiyang has a full premises register. Elsewhere only the star directory
// is available. Use disjoint geographic coverage to avoid double counting.
const supplyTypes={hotel:'酒店',homestay:'民宿',other:'客栈及其他住宿类场所'}
const supplyKeys=Object.keys(supplyTypes)
const supplyLabels={inventory:'全部住宿场所',...supplyTypes}
const premises=catalogs.base.map(h=>{
 const code=supplyCodes.get(h.id)
 return {...h,supplyType:supplyKeys[code%3]||'other',operating:code==null?null:code<3}
})
catalogs.inventory=premises.concat(catalogs.stars.filter(h=>h.city!=='贵阳市').map(h=>({...h,supplyType:'hotel',operating:null})))
for(const key of supplyKeys)catalogs[key]=catalogs.inventory.filter(h=>h.supplyType===key)
// Original overview counts and city weights. Keep the star register independent.
const regionFactors = { '全省': 1, '贵阳市': .196, '遵义市': .129, '安顺市': .119, '黔东南州': .154, '黔南州': .1, '毕节市': .088, '铜仁市': .078, '六盘水市': .055, '黔西南州': .081 };
const originalSupply={
    total: 26440,
    active: 15826,
    beds: 642180,
    categories: {
      hotel: { label: '酒店', total: 12162, active: 8942, beds: 408720, share: 46 },
      homestay: { label: '民宿', total: 11105, active: 5108, beds: 173460, share: 42, gradeLabel: '等级民宿', grades: [['金山级', 99], ['银山级', 174], ['青山级', 365]] },
      other: { label: '客栈及其他住宿类场所', shortLabel: '客栈及其他', total: 3173, active: 1776, beds: 60000, share: 12 }
    }
  }
function supplyOverview(){
  const city=activeFilters.region,county=currentDistrict()
  let factor=regionFactors[city]||1
  // Split city reference figures only when drilling into a district.
  if(county){
    const pool=catalogs.inventory.filter(t=>t.city===city)
    factor*=pool.length?pool.filter(t=>sameArea(t.d,county)).length/pool.length:0
  }
  const n=value=>Math.round(value*factor)
  const categories=supplyKeys.map(key=>{
    const item=originalSupply.categories[key]
    const active=n(item.active)
    const total=key==='hotel'&&gy()?Math.max(active,localRows(key).length):n(item.total)
    return [key,{key,label:supplyTypes[key],shortLabel:item.shortLabel,total,active,beds:n(item.beds),
      grades:item.grades?.map(([label,value])=>[label,n(value)])}]
  })
  const total=categories.reduce((s,[,item])=>s+item.total,0)
  for(const [,item] of categories)item.share=total?Math.round(1000*item.total/total)/10:0
  return {categories,total,beds:n(originalSupply.beds)}
}
function renderSupply(){
  const content=$('#supplyContent')
  const {categories,total,beds}=supplyOverview()
  const current=Object.fromEntries(categories)[activeTabs.supply]
  const action=(kind,label,state='',grade='')=>'role="button" tabindex="0" aria-haspopup="dialog" aria-label="'+label+'" title="'+label+'" data-book="'+kind+'" data-state="'+state+'" data-grade="'+grade+'"'
  const companyLink=gy()&&current.key==='hotel'
    ?'<span '+action('firms','查看规上酒店名录')+'>规上酒店 '+countFmt(localRows('firms').length)+' 家</span>'
    :'<span>分类经营口径</span>'
  const starRows=localRows('stars'), hotel=current.key==='hotel'
  const grades=hotel?gradeOptions.map(g=>[g.slice(0,2),starRows.filter(h=>h.grade===g).length,g]).filter(([,n])=>n):current.grades||[]
  const gradeTotal=hotel?starRows.length:grades.reduce((s,[,v])=>s+v,0)
  const ratio=(n,d)=>n==null||!d?'—':(100*n/d).toFixed(1)+'%'
  const detail=current.key==='other'
    ? `<div class="supply-other-note"><strong>经营基础盘</strong><span>在营率 ${ratio(current.active,current.total)}</span><span>床位占全行业 ${ratio(current.beds,beds)}</span></div>`
    : `<div class="supply-grade-detail"><article class="supply-grade-total" ${hotel?action('stars','查看星级酒店名录'):''}><span>${hotel?'星级酒店':'等级民宿'}</span><strong>${countFmt(gradeTotal)}<em>家</em></strong><small>占${current.label}总数 ${ratio(gradeTotal,current.total)}</small></article><div class="supply-grade-list" style="--grade-count:${grades.length||1}">${grades.map(([name,n,g])=>`<span ${hotel?action('stars','查看'+g+'酒店','',g):''}><i>${name}</i><b>${n==null?'—':n+'家'}</b></span>`).join('')}</div></div>`
  content.innerHTML = `<div class="supply-combined"><section class="supply-overall"><article class="supply-total" ${action("inventory","查看已收录住宿场所")}><span>住宿类场所总数</span><strong>${countFmt(total)}<em>家</em></strong></article><div class="supply-share"><div class="supply-share-head"><span>场所类型构成</span><b>总量视角</b></div><div class="supply-segments">${categories.map(([, item], index) => `<i style="--w:${item.share}%;--c:${colors[index]}"></i>`).join('')}</div><div class="supply-share-legend">${categories.map(([, item], index) => `<span ${action(item.key,"查看"+item.label+"名录")}><i style="--c:${colors[index]}"></i>${item.shortLabel || item.label}<b>${total?item.share+"%":"—"}</b></span>`).join('')}</div></div></section><section class="supply-detail"><div class="supply-tabs" data-tab-group="supply">${categories.map(([key, item]) => `<button class="${key === activeTabs.supply ? 'active' : ''}" type="button" data-tab="${key}" aria-pressed="${key===activeTabs.supply}">${item.shortLabel || item.label}</button>`).join('')}</div><div class="supply-detail-body"><div class="supply-detail-head"><strong>${current.label}</strong>${companyLink}</div><div class="supply-detail-metrics"><article ${action(current.key,"查看"+current.label+"名录")}><span>场所总数</span><strong>${countFmt(current.total)}<em>家</em></strong></article><article ${current.active==null?"":action(current.key,"查看在营场所","operating")}><span>在营数</span><strong>${current.active==null?"—":countFmt(current.active)}<em>家</em></strong></article><article><span>床位数</span><strong>${countFmt(current.beds)}<em>张</em></strong></article></div>${detail}</div></section></div>`;
}
const supplyContent=$('#supplyContent')
$('#resourceOverview').onclick=()=>{
  activeTabs.supply=supplyTabFor(activeFilters.type)
  renderSupply()
}
supplyContent.onclick=e=>{
  const tab=e.target.closest('[data-tab]')
  if(!tab)return
  activeTabs.supply=tab.dataset.tab
  renderSupply()
  if(e.detail===0&&e.isTrusted)supplyContent.querySelector('.active')?.focus({preventScroll:true})
}
supplyContent.onkeydown=e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-book]')){
    e.preventDefault()
    e.target.click()
  }
}
function drawIncomeSummary(predicted){
  const group=$('#coverage').value,period=selectedPeriod()
  const report=predicted?Forecast.current(group):revenueReport(inScope(),group)
  const {rows,bands}=report
  const button='type="button" aria-haspopup="dialog" aria-controls="directory"'
  const items=bands.map(b=>`<button ${button} class="turnover-row" data-income="${b.id}" style="--tint:${b.color};--portion:${b.pct||0}%" title="查看${b.name}住宿明细"><span>${b.name}</span><i></i><b>${countFmt(b.count)} 家</b><strong>${b.pct==null?'—':b.pct.toFixed(1)+'%'}</strong></button>`).join('')
  const amount=report.full?.total
  const total=amount>=1e8?cost(amount/1e8)+' 亿元':cost(amount/1e4)+' 万元'
  const head=predicted?`<button ${button} data-income="-1" class="forecast-head"><b>${rows.length?total:'暂无匹配门店'}</b><span>≥ 200 万 · ${countFmt(bands[2].count+bands[3].count)} 家</span></button>`:''
  const content=$('#operationContent')
  $('#operationTitle').textContent=predicted?period.label+'营业额预测':'住宿营业额分布'
  content.innerHTML=`<div class="turnover-chart ${predicted?'forecast-chart':''}">${head}${items}
    <div class="turnover-foot"><span>${period.span} · ${Forecast.label(group)} ${countFmt(rows.length)} 家</span><button ${button} data-income="-1">查看详情 →</button></div></div>`
  content.firstElementChild.onclick=e=>{
    const trigger=e.target.closest('[data-income]')
    if(trigger)openIncome(report,predicted,group,Number(trigger.dataset.income))
  }
}
function renderOperation(){
 if(['forecast','revenue'].includes(activeTabs.operation))return drawIncomeSummary(activeTabs.operation==='forecast')
 $('#operationTitle').textContent='星级旅游饭店价格趋势'
 const days=inScope(),rows=localRows('stars').map(t=>numbers(t,days))
 if(activeTabs.operation==='bands'){
   const content=$('#operationContent')
   const bands=[0,0,0,0,0]
   for(const t of rows)for(const v of t.quotes)if(v>0)bands[Math.min(4,Math.floor(v/150))]++
   const total=bands.reduce((a,b)=>a+b,0)
   content.innerHTML=total?'<div class="price-list">'+['低于150元','150–299元','300–449元','450–599元','600元及以上'].map((name,i)=>
     `<div class="price-row" title="${countFmt(bands[i])} 条"><span>${name}</span><i style="--w:${bands[i]/Math.max(...bands)*100}%"></i><strong>${(bands[i]*100/total).toFixed(1)}%</strong></div>`
   ).join('')+`<div class="consumption-note">星级饭店 · ${countFmt(total)} 条有效报价</div></div>`:empty('所选地区和日期暂无有效报价')
   return
 }
 $('#operationContent').innerHTML=`<div class="rate-grid">${gradeOptions.slice(0,3).map(s=>{
   const group=rows.filter(t=>t.grade===s),v=summary(group)
   return `<button data-book="stars" data-grade="${s}"><span>${s} <small>${v.has} 家</small></span><b>${cost(v.avg)}</b>${spark(days.map((_,j)=>{const a=group.map(t=>t.quotes[j]).filter(Boolean);return a.length?a.reduce((a,b)=>a+b)/a.length:null}))}</button>`
 }).join('')}</div><div class="rate-note">${days.length?'平均报价 · 元/间夜':'所选日期无报价'}<button data-book="stars" data-state="price">查看详情 →</button></div>`
}
function renderCountyPrices(){
 $('.center-stack').classList.add('with-prices')
 const days=inScope(),a=cityStars().map(t=>numbers(t,days)),total=summary(a),ranking=!province()&&total.has>0
 const key=province()?'city':'d',groups=[...new Set(a.map(t=>t[key]))].map(name=>{
 const list=a.filter(t=>t[key]===name)
 return {name,count:list.length,...summary(list)}
 }).filter(t=>!ranking||t.has).sort((a,b)=>ranking?b.avg-a.avg:b.count-a.count)
 $('#countyPrices h2').textContent=province()?'市州星级饭店名录':ranking?'区县报价排名':'区县星级饭店名录'
 $('#countyPrices small').textContent=ranking?`${activeFilters.region} · ${cost(total.avg)} 元/间夜`:province()?'9 个市州 · 点击查看名录':'暂无有效报价 · 点击查看名录'
 $('#countyRows').classList.toggle('province-grid',province())
 $('#countyRows').innerHTML=groups.map((t,i)=>`<button class="${currentDistrict()===t.name?'here':''}" data-book="stars" ${province()?`data-cityname="${t.name}"`:`data-area="${escapeText(t.name)}"`} data-state="${ranking?'price':''}"><i>${String(i+1).padStart(2,'0')}</i><span>${escapeText(t.name)}</span><b>${ranking?cost(t.avg):t.count+' 家'}</b><small>${ranking?t.has+' 家':t.has?t.has+'家有价':'仅名录'}</small></button>`).join('')
 $('#allPrices').onclick=()=>openDirectory('stars','','',ranking?'price':'')
}
const book=$('#directory'),kind=$('#kind'),district=$('#district'),grade=$('#grade'),available=$('#available'),query=$('#query')
const cityScope=$('#cityScope')
function syncDistrict(d=''){
 const listed=catalogs[kind.value].filter(t=>!cityScope.value||cityScope.value===t.city)
 const places=[...new Set(listed.map(t=>t.d))]
 district.innerHTML='<option value="">全部区县</option>'+places.map(a=>`<option>${escapeText(a)}</option>`).join('')
 district.value=places.find(x=>d&&sameArea(x,d))||''
 if(d&&!district.value){district.add(new Option(d,d));district.value=d}
}
function syncCity(city,d){
 const isStars=kind.value==='stars'
 const regional=isStars||kind.value==='linked'||Object.hasOwn(supplyLabels,kind.value)
 cityScope.innerHTML='<option value="">全省</option>'+cityNames.map(x=>`<option>${x}</option>`).join('')
 cityScope.disabled=!regional
 cityScope.value=regional?city:'贵阳市'
 for(const opt of available.options)opt.hidden=opt.value==='operating'? !Object.hasOwn(supplyLabels,kind.value):!isStars&&['门店待核','缺市州对照','未定位门店'].includes(opt.value)
 if(available.selectedOptions[0]?.hidden)available.value=''
 syncDistrict(d)
}
let rows=[],page=0,days=[]
const size=40
// Reuse the hotel directory and preserve its current page while viewing a property.
let income=null
const normalColumns=$('#book .columns').innerHTML
const normalSubtitle=$('#directory .dir-head small').textContent
const incomeBand=$('#incomeBand'),incomeGrade=$('#incomeGrade'),incomeQuery=$('#incomeQuery')
function directoryMode(context){
  income=context
  book.classList.toggle('is-income',!!income)
  $('#directory .filters').hidden=!!income
  $('#incomeFilters').hidden=!income
  $('#directory .dir-head small').textContent=income?'贵州  /  住宿经营分析':normalSubtitle
  $('#book .columns').innerHTML=income?
    ['场所名称 / 营业额分档','市州 / 区县','星级','客房数','平均入住率','均价（元）',income.predicted?'预测营业额（元）':'营业额（元）',''].map(t=>'<span>'+t+'</span>').join(''):normalColumns
}
function openIncome(report,predicted,group,band){
  days=inScope()
  const title=predicted?'住宿营业额预测':'住宿营业额'
  directoryMode({predicted,group,report,title})
  $('#dirTitle').textContent=title+' · 住宿名录'
  $('#periodLabel').textContent=[currentDistrict()||activeFilters.region,Forecast.label(group),calendar[days[0]]+' 至 '+calendar[days.at(-1)]].join(' · ')
  incomeBand.innerHTML='<option value="-1">全部档位</option>'+report.bands.map(b=>`<option value="${b.id}">${b.name}</option>`).join('')
  incomeBand.value=String(band)
  incomeGrade.innerHTML=grade.innerHTML
  incomeGrade.value=''
  incomeQuery.value=''
  refreshIncome()
  book.showModal()
}
function refreshIncome(){
  const {report,predicted}=income
  const band=Number(incomeBand.value),tier=incomeGrade.value,term=incomeQuery.value.trim().toLowerCase()
  const inBand=report.rows.filter(r=>band===-1||r.band===band)
  const named=inBand.filter(r=>isRosterEntry(r.h))
  rows=named.filter(({h})=>(!tier||(tier==='any'?h.grade:h.grade===tier))&&
    [h.name,h.city,h.d,h.alias,h.company].join(' ').toLowerCase().includes(term))
    .map(r=>({h:r.h,rooms:r.rooms??r.h.rooms,value:predicted?r.total:r.amount,
      rate:predicted?r.occ*100:r.occ,price:predicted?r.adr:r.avg,band:r.band}))
    .sort((a,b)=>b.value-a.value)
  const amount=rows.reduce((s,r)=>s+r.value,0)
  const money=v=>v>=1e8?cost(v/1e8)+' 亿元':cost(v/1e4)+' 万元'
  const stats=[['档位总数',countFmt(inBand.length)+' 家'],['档位预测合计',money(inBand.reduce((sum,r)=>sum+r.total,0))],['名录可查',countFmt(named.length)+' 家'],
    ['名录筛选结果',countFmt(rows.length)+' 家'],['所列场所小计',money(amount)]]
  $('#totals').innerHTML=stats.map(([title,v])=>`<div>${title}<b>${v}</b></div>`).join('')
  $('#sourceNote').textContent='未匹配名录的场所仅计入档位合计 · 点击场所查看逐日明细'
  page=0
  drawPage()
}
incomeBand.onchange=incomeGrade.onchange=incomeQuery.oninput=refreshIncome
$('#incomeReset').onclick=()=>{
  incomeBand.value='-1'
  incomeGrade.value=incomeQuery.value=''
  refreshIncome()
}
function incomeLine({h,rooms,value,rate,price,band},index){
  return `<div><button class="hotel-line" data-item="${index}" aria-haspopup="dialog" aria-controls="hotelProfile">
    <span><strong>${escapeText(h.name)}</strong><small>${marketTypes[marketType(h)]} · ${revenueBands[band].name}</small></span>
    <span>${escapeText(h.city)}<small>${escapeText(h.d)}</small></span>
    <span>${h.grade||'—'}</span><span>${rooms||'—'}</span><span>${rate==null?'—':rate.toFixed(1)+'%'}</span>
    <span>${cost(price)}</span><b>${cost(value)}</b><span>›</span></button></div>`
}
let directoryType='全部类型'
function openDirectory(k,d='',g='',status='',city=province()?'':activeFilters.region,indices=inScope(),search='',stayType='全部类型'){
 directoryMode(null)
 directoryType=stayType
 kind.value=k;grade.value=g;available.value=status;query.value=search
 syncCity(city,d)

 days=indices
 $('#periodLabel').textContent=days.length?`${directoryType} · ${rangeLabel(days)}　${daysGY[days[0]]} 至 ${daysGY[days.at(-1)]}`:'所选日期无日数据 · 仅展示名录'
 refresh()
 if(!book.open)book.showModal()
}
// Count room capacity only for hotel-days with actual values in the selected series.
function directoryOccupancy(list){
 let guests=0,capacity=0
 for(const row of list){
  if(!(row.rooms>0)||row.visits==null)continue
  const reported=row.guests.filter(Number.isFinite).length
  if(!reported)continue
  guests+=row.visits
  capacity+=2*row.rooms*reported
 }
 const rate=occupancyPercent(guests,capacity)
 return rate==null?'—':rate.toFixed(1)+'%'
}
function refresh(){
 const term=query.value.trim().toLowerCase(),s=grade.value,d=district.value,v=available.value
 const filtered=catalogs[kind.value].filter(t=>matchesStayType(t,directoryType)&&(!cityScope.value||t.city===cityScope.value)&&(!d||t.d===d)&&(!s||(s==='any'?t.grade:t.grade===s))&&(!term||[t.name,t.company,t.address,t.alias,t.id].join(' ').toLowerCase().includes(term)))
 rows=filtered.map(t=>numbers(t,days)).filter(t=>{
  if(v==='operating')return t.operating===true
  if(v==='matched')return !!t.id
  if(v==='无正价')return !!t.id&&!prices.get(t.id)?.some(Boolean)
  if(['门店待核','缺市州对照','未定位门店'].includes(v))return t.status===v
  if(v==='full')return days.length&&t.n===days.length
  if(v==='both')return t.quotes.some((q,i)=>q>0&&t.guests[i]!=null)
  if(v==='price')return t.n
  if(v==='guest')return t.visits!=null
  if(v==='none')return !t.n&&t.visits==null
  return true
 })
 const score=t=>(t.n?4:0)+(t.visits!=null?4:0)+(t.g?.some(Number.isFinite)?2:0)+(prices.get(t.id)?.some(Boolean)?1:0)
 rows.sort((a,b)=>score(b)-score(a)||b.n-a.n||b.total-a.total||Number(!!b.rooms)-Number(!!a.rooms))
 const vTotal=summary(rows)
 const paired=kind.value==='linked'||v==='both'
 const both=paired?periodReport(rows,days):null
 $('#dirTitle').textContent=supplyLabels[kind.value]?supplyLabels[kind.value]+'名录':kind.value==='linked'?'已关联门店名录':kind.value==='firms'?'规上酒店名录 · 限上住宿企业':kind.value==='stars'?'星级酒店名录':'全部酒店名录'
 $('#totals').innerHTML=[['筛选结果',countFmt(rows.length)+' 家'],['有报价',vTotal.has+' 家'],['有入住数据',vTotal.visits+' 家'],['平均入住率',directoryOccupancy(rows)],['有效报价',vTotal.n+' 条'],['平均最低报价',cost(vTotal.avg)+' 元']].map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')
 $('#sourceNote').textContent=({linked:'按已核对门店统计。消费仅计同日有正价和入住的记录。',base:'基础库按门店 ID 统计，星级仅标注已匹配门店。',firms:'按限上企业统计，优先显示有报价或入住记录的企业。',stars:'2026年12月22日星级酒店名录 · 全省 '+catalogs.stars.length+' 家，含 3 家停业。'})[kind.value]+' 零报价和缺报不计入均价。'
 if(supplyLabels[kind.value])$('#sourceNote').textContent='仅列可查门店，数量与资源概览统计范围不同。贵阳按基础名录分类，其他市州仅有星级名录。'
 if(paired)$('#sourceNote').textContent=`同日正价及入住：${countFmt(both.pairs)} 个店日 · 住宿消费 ${cost(both.amount)} 元。零价、缺报不计。`
 page=0;drawPage()
}

const hotelDialog=$('#hotelProfile')
const hotelForm=$('#hotelDates')
const fromHotel=$('#hotelStart'),toHotel=$('#hotelEnd')
const hotelMetrics={
  amount:{name:'营业额',unit:'元',color:'#60efcb',format:cost},
  guests:{name:'入住人次',unit:'人次',color:'#43e6e2',format:countFmt},
  rate:{name:'入住率',unit:'%',color:'#ffcf6c',format:v=>v.toFixed(1)},
  price:{name:'日售价',unit:'元',color:'#78b9ff',format:cost}
}
let chosenHotel,hotelRange,hotelData=[],hotelMetric='guests',pointIndex=-1,hotelCoords
function hotelPicture(t){
  const photo=$('#hotelPhoto')
  const uri=t.photo||window.hotelPhotos?.[[t.city,t.d,t.name].join('|')]
  const draw=()=>{
    const seed=seedOf(t.name)
    const building=(x,y,w)=>{
      let windows=''
      for(let j=0;j*11<133-y;j++)for(let i=0;10*i<w-10;i++){
        const lit=(i*7+j*13+seed)%11<4
        windows+=`<rect x="${x+5+10*i}" y="${y+5+j*11}" width="6" height="7" fill="${lit?'#ffe1a1':'#72c0db'}" opacity="${lit ? .94 : .45}"/>`
      }
      return `<rect x="${x}" y="${y}" width="${w}" height="${145-y}" fill="url(#towerGlass)"/><path d="M${x} ${y}l16 -6h${w}l-16 6Z" fill="#aed8e6"/><path d="M${x+w} ${y}l16 -6v${145-y}l-16 6Z" fill="#123c59"/>${windows}`
    }
    const top=Number(t.rooms)>150?23:53
    photo.innerHTML=`<svg viewBox="0 0 340 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="酒店建筑示意图">
    <defs><linearGradient id="hotelSky" x2="0" y2="1"><stop stop-color="#094070"/><stop offset=".63" stop-color="#70b9cc"/><stop offset="1" stop-color="#f5c78a"/></linearGradient><linearGradient id="towerGlass" x2="1" y2=".3"><stop stop-color="#0c3851"/><stop offset="1" stop-color="#2186b2"/></linearGradient></defs>
    <rect width="340" height="160" fill="url(#hotelSky)"/><circle cx="68" cy="54" r="21" fill="#ffedc6"/>
    <path fill="#3c8196" d="M0 78L25 65 51 76 86 54 140 94 203 58 251 79 300 42 340 66V160H0Z"/>
    <path fill="#235c70" d="M0 83L36 98 77 82 130 99 210 89 270 103 321 65 340 78V160H0Z"/>
    ${building(192,top+18,71)}${building(120,top,82)}${building(68,84,66)}
    <path fill="#0b2437" d="M0 142L104 137 256 140 340 135V160H0Z"/>
    <rect x="104" y="119" width="146" height="23" fill="#08263b"/><rect x="119" y="122" width="118" height="17" fill="#f7c989"/>
    <path d="M118 124H238M148 124V140M168 124V140M188 124V140M208 124V140" stroke="#213e50" stroke-width="3"/>
    <path d="M90 118H255L249 123H101Z" fill="#dfae63"/><text x="161" y="${top-7}" font-size="10" fill="white" text-anchor="middle" letter-spacing="3">HOTEL</text></svg><figcaption>建筑示意图</figcaption>`
  }
  if(!uri)return draw()
  const img=new Image()
  img.alt=t.name+' · 酒店外观'
  img.onerror=draw
  photo.replaceChildren(img)
  img.src=uri
}
function incomeDaily(h,indices){
  const prediction=Forecast.detail(h,Forecast.params,indices)
  const daily=prediction.days.map(d=>({date:d.date,guests:d.guests,price:d.adr,rate:d.occupied*100,amount:d.total}))
  return {daily,averageRate:prediction.occ*100,avg:income.predicted?prediction.adr:prediction.avg}
}
const ordinaryNote=$('#hotelProfile footer span:last-child').textContent
function openHotel(row,indices){
  hotelDialog.classList.toggle('is-income',!!income)
  $('#hotelProfile>header small').textContent=income?income.title+' · 单店详情':'酒店经营详情'
  $('#hotelModes [data-metric=amount]').hidden=!income
  $('#incomeColumn').hidden=!income
  $('#incomeColumn').textContent=income?.predicted?'预测额（元）':'营业额（元）'
  $('#hotelProfile footer span:last-child').textContent=!income?ordinaryNote:income.predicted?
    '预测营业额按所选日期逐日累加，不代表财务实收。':'按所选日期逐日累计，不代表财务实收。'
  chosenHotel=row
  hotelRange=indices.slice()
  const profile=starById.get(row.id)||row
  const rooms=income?Forecast.overrides.get(Forecast.key(row))?.rooms??row.rooms:row.rooms
  const address=row.address||profile.address||byId.get(row.id)?.[4]
  $('#hotelTitle').textContent=row.name
  const facts=[['所在地区',[row.city,row.d].filter(Boolean).join(' · ')],['评定星级',row.grade],['客房总数',Number(rooms)>0?countFmt(+rooms)+' 间':null],['经营主体',row.company],['详细地址',address],['其他名称',profile.alias!==row.name&&profile.alias]]
  $('#hotelFacts').innerHTML=facts.filter(([,value],idx)=>idx<3||value).map(([name,value],idx)=>`<div class="${idx>2?'wide':''}"><dt>${name}</dt><dd>${escapeText(value||'—')}</dd></div>`).join('')
  hotelPicture(row)
  hotelMetric=income?'amount':'guests'
  hotelDialog.showModal()
  hotelDialog.scrollTop=0
  setHotelRange(indices)
}
function setHotelRange(indices){
  fromHotel.value=calendar[indices[0]]
  toHotel.value=calendar[indices.at(-1)]
  toHotel.setCustomValidity('')
  showHotelRange()
}
function showHotelRange(){
  const indices=calendar.map((date,i)=>date>=fromHotel.value&&date<=toHotel.value?i:-1).filter(i=>i>=0)
  if(!indices.length)return
  const rooms=Number(chosenHotel.rooms)
  const business=income?incomeDaily(chosenHotel,indices):null
  const {quotes,guests}=business?{quotes:business.daily.map(d=>d.price),guests:business.daily.map(d=>d.guests)}:quoteSeries(chosenHotel,indices)
  hotelData=business?business.daily:indices.map((i,j)=>({
    date:calendar[i],guests:guests[j],price:quotes[j],
    rate:occupancyPercent(guests[j],rooms*2)
  }))
  const rates=hotelData.map(x=>x.rate).filter(Number.isFinite)
  const pricesInRange=quotes.filter(Number.isFinite),counts=guests.filter(Number.isFinite)
  const averageRate=business?business.averageRate:occupancyPercent(counts.reduce((a,b)=>a+b,0),2*rooms*counts.length)
  const stats=[
    ['入住人次',counts.length?countFmt(counts.reduce((a,b)=>a+b,0)):'—','人次',counts.length],
    ['平均入住率',averageRate==null?'—':averageRate.toFixed(1),'%',rates.length],
    ['平均日售价',pricesInRange.length?cost(business?business.avg:mean(pricesInRange)):'—','元/间夜',pricesInRange.length]
  ]
  if(business){
    const amounts=hotelData.map(d=>d.amount).filter(Number.isFinite)
    stats.unshift([income.predicted?'预测营业额':'营业额',amounts.length?cost(amounts.reduce((a,b)=>a+b,0)):'—','元',amounts.length])
  }
  $('#hotelStats').innerHTML=stats.map(([name,value,unit,n])=>`<article><span>${name}</span><small>${n} 天有效</small><strong>${value}<em>${unit}</em></strong></article>`).join('')
  $('#hotelContext').textContent=(selectedPeriod(indices).label)+' · '+indices.length+' 天'
  $('#hotelDayCount').textContent=indices.length+' 天'
  $('#hotelDays').innerHTML=hotelData.map(({date,guests,rate,price,amount},j)=>`<tr data-day="${j}"><td><button type="button">${date}</button></td><td>${guests==null?'—':countFmt(guests)}</td><td>${rate==null?'—':rate.toFixed(1)+'%'}</td><td>${price==null?'—':cost(price)}</td>${business?'<td>'+cost(amount)+'</td>':''}</tr>`).join('')
  $('#hotelScroll').scrollTop=0
  pointIndex=-1
  if(!hotelData.some(t=>t[hotelMetric]!=null))hotelMetric=counts.length?'guests':pricesInRange.length?'price':'guests'
  drawHotelChart()
}
function selectHotelPoint(j){
  const data=hotelData[j]
  if(!data)return
  const m=hotelMetrics[hotelMetric],value=data[hotelMetric]
  $('#hotelPoint').textContent=data.date+'　'+m.name+'　'+(value==null?'—':m.format(value)+' '+m.unit)
  $('#hotelDays tr.picked')?.classList.remove('picked')
  $('#hotelDays').rows[j]?.classList.add('picked')
  pointIndex=j
  const dot=$('#hotelDot')
  if(dot){
    dot.style.display=value==null?'none':''
    if(value!=null){
      dot.setAttribute('cx',hotelCoords.x(j))
      dot.setAttribute('cy',hotelCoords.y(value))
    }
  }
}
function drawHotelChart(){
  const plot=$('#hotelPlot'),m=hotelMetrics[hotelMetric]
  for(const b of document.querySelectorAll('#hotelModes button'))b.setAttribute('aria-pressed',String(b.dataset.metric===hotelMetric))
  const series=hotelData.map(t=>t[hotelMetric]),valid=series.filter(Number.isFinite)
  if(!valid.length){
    plot.innerHTML=`<p>所选日期暂无${m.name}记录</p>`
    $('#hotelPoint').textContent=''
    return
  }
  const high=hotelMetric==='rate'?Math.min(100,Math.max(1,...valid)*1.07):Math.max(1,...valid)*1.07,low=Math.max(0,Math.min(...valid)*.86)
  const x=j=>series.length===1?300:62+490*j/(series.length-1),y=v=>158-(v-low)/(high-low)*136
  hotelCoords={x,y}
  const axis=[0,.5,1].map(k=>`<path d="M62 ${158-k*136}H552" stroke="#244d65" stroke-dasharray="3 4"/><text x="53" y="${162-k*136}" text-anchor="end">${Math.round(low+k*(high-low))}${hotelMetric==='rate'?'%':''}</text>`).join('')
  const labels=Array.from(new Set([0,Math.floor((series.length-1)/2),series.length-1])).map(i=>`<text x="${x(i)}" y="183" text-anchor="middle">${hotelData[i].date.slice(5)}</text>`).join('')
  const path=series.map((v,i)=>v==null?'':`${!i||series[i-1]==null?'M':'L'}${x(i)} ${y(v)}`).join(' ')
  const dots=series.map((v,i)=>v!=null&&(series.length<36||(series[i-1]==null&&series[i+1]==null))?`<circle cx="${x(i)}" cy="${y(v)}" r="3.6" fill="${m.color}"/>`:'').join('')
  plot.innerHTML=`<svg viewBox="0 0 590 196" aria-label="${m.name}走势" role="img">${axis}${labels}<path d="${path}" stroke="${m.color}" fill="none" stroke-linejoin="round" stroke-width="2.2"/>${dots}<circle r="5" id="hotelDot" fill="${m.color}" stroke="white" stroke-width="2"/></svg>`
  selectHotelPoint(pointIndex<0?series.findIndex(Number.isFinite):pointIndex)
}
$('#hotelPlot').onpointermove=e=>{
  const svg=$('#hotelPlot svg')
  if(!svg)return
  const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  selectHotelPoint(limit(Math.round((pos.x-62)/490*(hotelData.length-1)),0,hotelData.length-1))
}
$('#hotelPlot').onclick=()=>$('#hotelDays tr.picked')?.scrollIntoView({block:'nearest'})
$('#hotelModes').onclick=e=>{
  const metric=e.target.dataset.metric
  if(metric){hotelMetric=metric;drawHotelChart()}
}
$('#hotelDays').onclick=e=>{
  const tr=e.target.closest('tr')
  if(tr)selectHotelPoint(Number(tr.dataset.day))
}
hotelForm.oninput=()=>toHotel.setCustomValidity('')
hotelForm.onsubmit=e=>{
  e.preventDefault()
  if(fromHotel.value>toHotel.value){
    toHotel.setCustomValidity('结束日期不能早于开始日期')
    toHotel.reportValidity()
    return
  }
  showHotelRange()
}
hotelForm.onclick=e=>{
  const range=e.target.dataset.range
  if(range)setHotelRange(range==='week'?sampleDays:range==='observed'?observedDays:range==='month'?augustDays:range==='year'?calendar.map((_,i)=>i):hotelRange)
}
$('#backToBook').onclick=()=>hotelDialog.close()

function drawPage(){
 const start=page*size
 if(income)$('#records').innerHTML=rows.slice(start,start+size).map((r,i)=>incomeLine(r,start+i)).join('')||'<p class="no-data">暂无符合条件的名录场所，请切换档位或筛选条件。</p>'
 else $('#records').innerHTML=rows.slice(start,start+size).map((t,i)=>`<div><button class="hotel-line" data-item="${start+i}" aria-haspopup="dialog" aria-controls="hotelProfile">
 <span><strong>${escapeText(t.name)}${t.closed?'（停业）':''}</strong><small>${escapeText(t.company&&t.company!==t.name?t.company:t.address||'查看酒店详情')}${t.company&&kind.value!=='firms'?' · 规上':''}</small></span>
 <span>${escapeText(t.city)}<small>${escapeText(t.d)}</small></span><span>${t.grade||'—'}</span><span>${t.rooms||'—'}</span><span>${directoryOccupancy([t])}</span><span>${t.n?spark(t.quotes,days):'<small>'+escapeText(['门店待核','缺市州对照','未定位门店','无正价'].includes(t.status)?t.status:'暂无报价')+'</small>'}</span><b>${t.n?cost(t.total/t.n):'—'}</b><span>›</span></button></div>`).join('')||'<p class="no-data">当前条件下暂无酒店，请调整筛选条件。</p>'
 $('#book').scrollTop=0
 $('#page').textContent=`${page+1} / ${Math.ceil(rows.length/size)||1}`
 $('#prev').disabled=!page;$('#next').disabled=start+size>=rows.length
}
$('#records').onclick=e=>{
 const b=e.target.closest('[data-item]');if(!b)return
 const row=rows[+b.dataset.item]
 openHotel(income?row.h:row,days)
}
cityScope.onchange=()=>{syncDistrict();refresh()}
kind.onchange=()=>{directoryType='全部类型';syncCity(cityScope.value,cityScope.value==='贵阳市'?district.value:'');refresh()}
for(const el of [district,grade,available])el.onchange=refresh
query.oninput=refresh
$('#prev').onclick=()=>{page--;drawPage()}
$('#next').onclick=()=>{page++;drawPage()}
$('#resetDir').onclick=()=>openDirectory(kind.value,'','','',undefined,days)

book.querySelector('[data-dismiss]').onclick=()=>book.close()
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-book]')
 if(b)openDirectory(b.dataset.book,b.dataset.area||currentDistrict(),b.dataset.grade,b.dataset.state,b.dataset.cityname,inScope(),b.dataset.search,b.dataset.stayType)
})
$('#coverage').value=readScope()
if(location.hash==='#forecast'){
  activeTabs.operation='forecast'
  document.querySelectorAll('[data-tab-group="operation"] button').forEach(b=>b.classList.toggle('active',b.dataset.tab==='forecast'))
}
$('#startDate').value=activeFilters.startDate
$('#endDate').value=activeFilters.endDate
$('#typeFilter').value=activeFilters.type
activeTabs.supply=supplyTabFor(activeFilters.type)
navigate(activeFilters.region,activeFilters.county)
beginTour()
