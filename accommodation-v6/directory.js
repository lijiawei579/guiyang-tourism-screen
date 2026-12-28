const byId=new Map(gyBase.map(r=>[r[0],r]))
const prices=new Map(gyPrices)
const byFirm=new Map(gyFirms.filter(r=>r[4]).map(r=>[r[4],r]))
const starById=new Map(starCatalog.filter(t=>t.id).map(t=>[t.id,t]))
for(const t of starCatalog)if(t.id)prices.set(t.id,t.raw.map(v=>v>0?v:null))
const catalogs={
 stars:starCatalog.map(t=>({...t,company:byFirm.get(t.id)?.[1]})),
 base:gyBase.map(([id,name,d,rooms,address])=>{
  const star=starById.get(id),firm=byFirm.get(id)
  return {id,name,d,rooms,address,city:'贵阳市',grade:star?.grade,company:firm?.[1],g:star?.g||firm?.[5]}
 }),
 firms:gyFirms.map(([num,company,d,rooms,id,g,reg,sn])=>{
   const h=byId.get(id),s=starById.get(id)||starCatalog.find(t=>t.city==='贵阳市'&&t.num===sn+4)
   return {id,name:h?.[1]||reg||s?.name||company,d,company,city:'贵阳市',rooms:h?.[3]||rooms||s?.rooms,address:h?.[4]||s?.address,grade:s?.grade,g:starById.get(id)?.g||g}
 })
}
const escapeText=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const countFmt=n=>n.toLocaleString('zh-CN')
const cost=n=>n==null?'—':n.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
const daysGY=calendar
const inScope=()=>daysGY.map((d,i)=>d>=activeFilters.startDate&&d<=activeFilters.endDate?i:-1).filter(i=>i>=0)
function numbers(row,days){
  if(!row.grade&&!row.g&&!prices.has(row.id))return {...row,quotes:[],guests:[],n:0,total:0,visits:null}
  const {quotes,guests}=quoteSeries(row,days)
  const valid=quotes.filter(Boolean)
  const visits=guests.filter(Number.isFinite)
  return {...row,quotes,guests,n:valid.length,total:valid.reduce((s,x)=>s+x,0),visits:visits.length?visits.reduce((s,x)=>s+x,0):null}
}
function summary(rows){
  let sum=0,n=0,has=0,visits=0
  for(const t of rows){sum+=t.total;n+=t.n;if(t.n)has++;if(t.visits!=null)visits++}
  return {has,n,visits,avg:n?sum/n:null}
}
const gradeOptions=['五星级','四星级','三星级','二星级','一星级']
const gy=()=>activeFilters.region==='贵阳市'
const province=()=>activeFilters.region==='全省'
const currentDistrict=()=>activeFilters.county||''
const cityStars=()=>catalogs.stars.filter(t=>province()||activeFilters.region===t.city)
const sameArea=(d,c)=>!c||d===c||!!d&&c.startsWith(d.replace(/县$/,''))&&d.endsWith('县')&&c.endsWith('自治县')
const localRows=kind=>catalogs[kind].filter(t=>(province()||t.city===activeFilters.region)&&sameArea(t.d,currentDistrict()))
const sumGuests=a=>a.reduce((n,t)=>n+(t.visits||0),0)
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
function renderSupply(){
 const onlyOverview=['民宿','客栈及其他'].includes(activeFilters.type)
 const show=onlyOverview||supplyView==='overview'
 for(const button of $$('#supplyMode button')){
   const active=button.dataset.view===(show?'overview':'stats')
   button.classList.toggle('active',active)
   button.setAttribute('aria-pressed',String(active))
   button.disabled=onlyOverview&&!active
 }
 $('#supplyContent').classList.toggle('show-directory',!show)
 if(show)return renderLegacySupply()
 const stars=localRows('stars'),days=inScope()
 const rated=stars.map(t=>numbers(t,days)),tot=summary(rated)
 const groups=gy()?[['base','全部酒店','基础库门店',localRows('base').length],['firms','规上酒店','限上住宿企业',localRows('firms').length],['stars','星级酒店','名录去重',stars.length]]:[['stars','星级酒店','按门店去重',stars.length],['stars','连续有报价','所选时段每天',rated.filter(t=>days.length&&t.n===days.length).length,'full'],['stars','门店待核','候选不计报价',stars.filter(t=>t.status==='门店待核').length,'门店待核']]
 $('#supplyContent').innerHTML=`<div class="entry-grid">${groups.map(([kind,title,note,n,state])=>`<button data-book="${kind}" data-state="${state||''}">${title} <i>↗</i><strong>${countFmt(n)}<em> 家</em></strong><small>${note}</small></button>`).join('')}</div>
 <div class="star-summary"><button data-book="stars">星级酒店构成　<span>查看详情 →</span></button><small>${tot.has} 家有报价</small></div>
 <div class="star-bars">${gradeOptions.map((s,i)=>{
 const n=stars.filter(t=>t.grade===s).length
 return `<button data-book="stars" data-grade="${s}" style="--bar:${100*n/(stars.length||1)}%;--tint:${['#ffcf63','#32e5e8','#4aafff','#6892d3','#818fa9'][i]}"><span>${s}</span><i></i><b>${n} 家</b><em>${stars.length?(100*n/stars.length).toFixed(1):0}%</em></button>`}).join('')}</div>`
}
function renderOperation(){
 const days=inScope(),rows=localRows('stars').map(t=>numbers(t,days))
 if(activeTabs.operation==='bands'){
   const content=$('#operationContent')
    content.innerHTML = `<div class="price-list">${dashboard.price.map(([name, value]) => `<div class="price-row"><span>${name}</span><i style="--w:${value / 38 * 100}%"></i><strong>${value}%</strong></div>`).join('')}<div class="consumption-note">各价格区间占比</div></div>`;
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
 cityScope.innerHTML='<option value="">全省</option>'+cityNames.map(x=>`<option>${x}</option>`).join('')
 cityScope.disabled=!isStars
 cityScope.value=isStars?city:'贵阳市'
 for(const opt of available.options)opt.hidden=!isStars&&['无正价','门店待核','缺市州对照','未定位门店'].includes(opt.value)
 if(available.selectedOptions[0]?.hidden)available.value=''
 syncDistrict(d)
}
let rows=[],page=0,days=[]
const size=40
function openDirectory(k,d='',g='',status='',city=province()?'':activeFilters.region,indices=inScope(),search=''){
 kind.value=k;grade.value=g;available.value=status;query.value=search
 syncCity(city,d)

 days=indices
 $('#periodLabel').textContent=days.length?`${daysGY[days[0]]} 至 ${daysGY[days.at(-1)]}`:'所选日期无日数据 · 仅展示名录'
 refresh()
 if(!book.open)book.showModal()
}
function refresh(){
 const term=query.value.trim().toLowerCase(),s=grade.value,d=district.value,v=available.value
 const filtered=catalogs[kind.value].filter(t=>(!cityScope.value||t.city===cityScope.value)&&(!d||t.d===d)&&(!s||(s==='any'?t.grade:t.grade===s))&&(!term||[t.name,t.company,t.address,t.alias,t.id].join(' ').toLowerCase().includes(term)))
 rows=filtered.map(t=>numbers(t,days)).filter(t=>{
  if(v==='matched')return !!t.id
  if(['门店待核','缺市州对照','无正价','未定位门店'].includes(v))return t.status===v
  if(v==='full')return days.length&&t.n===days.length
  if(v==='both')return t.quotes.some((q,i)=>q>0&&t.guests[i]!=null)
  if(v==='price')return t.n
  if(v==='guest')return t.visits!=null
  if(v==='none')return !t.n&&t.visits==null
  return true
 })
 const score=t=>(t.n?2:0)+(t.visits!=null?1:0)+(t.g?.some(Number.isFinite)?8:0)+(prices.get(t.id)?.some(Boolean)?4:0)
 rows.sort((a,b)=>score(b)-score(a)||b.n-a.n||b.total-a.total||Number(!!b.rooms)-Number(!!a.rooms))
 const vTotal=summary(rows)
 $('#dirTitle').textContent=kind.value==='firms'?'规上酒店名录 · 限上住宿企业':kind.value==='stars'?'星级酒店名录':'全部酒店名录'
 $('#totals').innerHTML=[['筛选结果',countFmt(rows.length)+' 家'],['有报价',vTotal.has+' 家'],['有入住数据',vTotal.visits+' 家'],['入住人次',vTotal.visits?countFmt(sumGuests(rows)):'—'],['有效报价',vTotal.n+' 条'],['平均最低报价',cost(vTotal.avg)+' 元']].map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')
 $('#sourceNote').textContent=({base:'基础库按门店 ID 统计，星级仅标注已匹配门店。',firms:'按限上企业统计，优先显示有报价或入住记录的企业。',stars:'全省276条去重为275家，福朋喜来登按五星计。未匹配不代表未营业。'})[kind.value]+' 零报价和缺报不计入均价。'
 page=0;drawPage()
}

const hotelDialog=$('#hotelProfile')
const hotelForm=$('#hotelDates')
const fromHotel=$('#hotelStart'),toHotel=$('#hotelEnd')
const hotelMetrics={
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
function openHotel(row,indices){
  chosenHotel=row
  hotelRange=indices.slice()
  const profile=starById.get(row.id)||row
  const address=row.address||profile.address||byId.get(row.id)?.[4]
  $('#hotelTitle').textContent=row.name
  const facts=[['所在地区',[row.city,row.d].filter(Boolean).join(' · ')],['评定星级',row.grade],['客房总数',Number(row.rooms)>0?countFmt(+row.rooms)+' 间':null],['经营主体',row.company],['详细地址',address],['其他名称',profile.alias!==row.name&&profile.alias]]
  $('#hotelFacts').innerHTML=facts.filter(([,value],idx)=>idx<3||value).map(([name,value],idx)=>`<div class="${idx>2?'wide':''}"><dt>${name}</dt><dd>${escapeText(value||'—')}</dd></div>`).join('')
  hotelPicture(row)
  hotelMetric='guests'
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
  const {quotes,guests}=quoteSeries(chosenHotel,indices)
  hotelData=indices.map((i,j)=>({
    date:calendar[i],guests:guests[j],price:quotes[j],
    rate:rooms>0&&guests[j]!=null?guests[j]*50/rooms:null
  }))
  const rates=hotelData.map(x=>x.rate).filter(Number.isFinite)
  const pricesInRange=quotes.filter(Number.isFinite),counts=guests.filter(Number.isFinite)
  const stats=[
    ['入住人次',counts.length?countFmt(counts.reduce((a,b)=>a+b,0)):'—','人次',counts.length],
    ['平均入住率',rates.length?mean(rates).toFixed(1):'—','%',rates.length],
    ['平均日售价',pricesInRange.length?cost(mean(pricesInRange)):'—','元/间夜',pricesInRange.length]
  ]
  $('#hotelStats').innerHTML=stats.map(([name,value,unit,n])=>`<article><span>${name}</span><small>${n} 天有效</small><strong>${value}<em>${unit}</em></strong></article>`).join('')
  $('#hotelContext').textContent=(indices.every(isSample)?'区间统计':'区间推演')+' · '+indices.length+' 天'
  $('#hotelDayCount').textContent=indices.length+' 天'
  $('#hotelDays').innerHTML=hotelData.map(({date,guests,rate,price},j)=>`<tr data-day="${j}"><td><button type="button">${date}</button></td><td>${guests==null?'—':countFmt(guests)}</td><td class="${rate>100?'over-limit':''}">${rate==null?'—':rate.toFixed(1)+'%'}</td><td>${price==null?'—':cost(price)}</td></tr>`).join('')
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
  const high=Math.max(1,...valid)*1.07,low=Math.max(0,Math.min(...valid)*.86)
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
  if(range)setHotelRange(range==='week'?sampleDays:range==='year'?calendar.map((_,i)=>i):hotelRange)
}
$('#backToBook').onclick=()=>hotelDialog.close()

function drawPage(){
 const start=page*size
 $('#records').innerHTML=rows.slice(start,start+size).map((t,i)=>`<div><button class="hotel-line" data-item="${start+i}" aria-haspopup="dialog" aria-controls="hotelProfile">
 <span><strong>${escapeText(t.name)}</strong><small>${escapeText(t.company&&t.company!==t.name?t.company:t.address||'查看酒店详情')}${t.company&&kind.value!=='firms'?' · 规上':''}</small></span>
 <span>${escapeText(t.city)}<small>${escapeText(t.d)}</small></span><span>${t.grade||'—'}</span><span>${t.rooms||'—'}</span><span>${t.visits==null?'—':countFmt(t.visits)}</span><span>${t.n?spark(t.quotes,days):'<small>'+escapeText(t.status&& !['仅有房价','两项均有'].includes(t.status)?t.status:'暂无报价')+'</small>'}</span><b>${t.n?cost(t.total/t.n):'—'}</b><span>›</span></button></div>`).join('')||'<p class="no-data">当前条件下暂无酒店，请调整筛选条件。</p>'
 $('#book').scrollTop=0
 $('#page').textContent=`${page+1} / ${Math.ceil(rows.length/size)||1}`
 $('#prev').disabled=!page;$('#next').disabled=start+size>=rows.length
}
$('#records').onclick=e=>{
 const b=e.target.closest('[data-item]');if(!b)return
 openHotel(rows[+b.dataset.item],days)
}
cityScope.onchange=()=>{syncDistrict();refresh()}
kind.onchange=()=>{syncCity(cityScope.value,cityScope.value==='贵阳市'?district.value:'');refresh()}
for(const el of [district,grade,available])el.onchange=refresh
query.oninput=refresh
$('#prev').onclick=()=>{page--;drawPage()}
$('#next').onclick=()=>{page++;drawPage()}
$('#resetDir').onclick=()=>openDirectory(kind.value,'','','',undefined,days)

book.querySelector('[data-dismiss]').onclick=()=>book.close()
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-book]')
 if(b)openDirectory(b.dataset.book,b.dataset.area||currentDistrict(),b.dataset.grade,b.dataset.state,b.dataset.cityname,b.hasAttribute("data-week")?fullWeek:inScope(),b.dataset.search)
})
navigate(activeFilters.region)
beginTour()
