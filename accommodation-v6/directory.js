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
 $('#mapTitle').textContent=activeFilters.region+'星级饭店价格地图'+(days.every(isSample)?'':' · 模拟')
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
 $('#mapInsight').textContent=scope+' · '+(active.n?(days.every(isSample)?'样本均价 ¥':'推演均价 ¥')+cost(active.avg)+' / 间夜':'暂无有效报价')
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
    content.innerHTML = `<div class="price-list">${dashboard.price.map(([name, value]) => `<div class="price-row"><span>${name}</span><i style="--w:${value / 38 * 100}%"></i><strong>${value}%</strong></div>`).join('')}<div class="consumption-note">价格分布 · 同程示例数据</div></div>`;
   return
 }
 $('#operationContent').innerHTML=`<div class="rate-grid">${gradeOptions.slice(0,3).map(s=>{
   const group=rows.filter(t=>t.grade===s),v=summary(group)
   return `<button data-book="stars" data-grade="${s}"><span>${s} <small>${v.has} 家</small></span><b>${cost(v.avg)}</b>${spark(days.map((_,j)=>{const a=group.map(t=>t.quotes[j]).filter(Boolean);return a.length?a.reduce((a,b)=>a+b)/a.length:null}))}</button>`
 }).join('')}</div><div class="rate-note">${days.length?(days.every(isSample)?'原表报价 · 元/间夜':'模拟均价 · 元/间夜'):'所选日期无报价'}<button data-book="stars" data-state="price">查看详情 →</button></div>`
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
 $('#periodLabel').textContent=days.length?`${days.every(isSample)?'原表样本':'含模拟数据'} ${daysGY[days[0]]} 至 ${daysGY[days.at(-1)]}`:'所选日期无日数据 · 仅展示名录'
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
function details(t){
 const info=t.status?'<p class="evidence">原表匹配：'+escapeText([t.status,'名录房量 '+(t.rooms||'—')+' 间',t.other?'基础库 '+t.other+' 间':'',t.hx?'航信 '+t.hx+' 间':'',t.ref].filter(Boolean).join('　·　'))+'</p>':''
 const detailRows=days.map((i,j)=>{
   const raw=t.raw?.[i-sampleStart],q=t.quotes[j],g=t.guests[j]
   const show=q??(isSample(i)&&raw===0?'零报价':raw==='缺报'?'缺报':'—')
   return `<tr><td>${calendar[i]}</td><td>${isSample(i)?'原表':'模拟'}</td><td>${show}</td><td>${g??'—'}</td><td>${g!=null&&q?cost(g*q/2):'—'}</td></tr>`
 }).join('')
 return `<div class="daily"><p>${escapeText([t.alias&&t.alias!==t.name?t.alias:'',t.company,t.address].filter(Boolean).join(' · '))}</p>${info}<p>原表以外日期为模拟值，不代表该饭店实际经营情况。</p><section class="ledger"><table><thead><tr><th>日期</th><th>来源</th><th>最低报价 / 元</th><th>入住人次</th><th>估算消费 / 元</th></tr></thead><tbody>${detailRows}</tbody></table></section></div>`
}
function drawPage(){
 const start=page*size
 $('#records').innerHTML=rows.slice(start,start+size).map((t,i)=>`<div><button class="hotel-line" data-item="${start+i}" aria-expanded="false">
 <span><strong>${escapeText(t.name)}</strong><small>${escapeText(t.company&&t.company!==t.name?t.company:t.address||'未关联门店')}${t.company&&kind.value!=='firms'?' · 规上':''}</small></span>
 <span>${escapeText(t.city)}<small>${escapeText(t.d)}</small></span><span>${t.grade||'—'}</span><span>${t.rooms||'—'}</span><span>${t.visits==null?'—':countFmt(t.visits)}</span><span>${t.n?spark(t.quotes,days):'<small>'+escapeText(t.status&& !['仅有房价','两项均有'].includes(t.status)?t.status:'暂无报价')+'</small>'}</span><b>${t.n?cost(t.total/t.n):'—'}</b><span>⌄</span></button></div>`).join('')||'<p class="no-data">当前条件下暂无酒店，请调整筛选条件。</p>'
 $('#book').scrollTop=0
 $('#page').textContent=`${page+1} / ${Math.ceil(rows.length/size)||1}`
 $('#prev').disabled=!page;$('#next').disabled=start+size>=rows.length
}
$('#records').onclick=e=>{
 const b=e.target.closest('[data-item]');if(!b)return
 const open=b.getAttribute('aria-expanded')==='true'
 b.setAttribute('aria-expanded',!open)
 if(open)b.nextElementSibling.remove()
 else{b.insertAdjacentHTML('afterend',details(rows[+b.dataset.item]));b.parentNode.scrollIntoView({block:'nearest'})}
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
