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

const typeFactors = { '全部类型': 1, '酒店': .61, '民宿': .3, '客栈及其他': .09 };

const activeFilters = { county:'', region: '全省', type: '全部类型', startDate: '2026-01-01', endDate: '2026-12-31' };

const countyNames = city => window.GUIZHOU_COUNTY_GEOJSON?.[cityAdcodes[city]]?.features?.map(feature => feature.properties.name) || countyCatalog[city] || [];

const calendar=Array.from({length:365},(_,i)=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10))
const sampleStart=calendar.indexOf('2026-08-10')
const sampleDays=Array.from({length:7},(_,i)=>sampleStart+i)
const isSample=i=>i>=sampleStart&&i<sampleStart+7
const mean=a=>a.length?a.reduce((n,v)=>n+v,0)/a.length:null
const limit=(v,min,max)=>Math.max(min,Math.min(max,v))
// Cap only the reported ratio. Aggregates always use the original guest and room counts.
const occupancyPercent=(guests,capacity)=>Number.isFinite(guests)&&capacity>0?Math.min(100,guests*100/capacity):null
// 2026 holiday periods, their peak demand increments and compensating workdays.
const holidays=[
  ['01-01','01-03','元旦',.22],['02-15','02-23','春节',.36],
  ['04-04','04-06','清明',.19],['05-01','05-05','五一',.36],
  ['06-19','06-21','端午',.22],['09-25','09-27','中秋',.21],
  ['10-01','10-07','国庆',.39]
].map(([from,to,name,lift])=>({start:calendar.indexOf('2026-'+from),end:calendar.indexOf('2026-'+to),name,lift}))
const makeupWorkdays=new Set(['01-04','02-14','02-28','05-09','09-20','10-10'])
const holidayAt=i=>holidays.find(h=>h.start<=i&&i<=h.end)
// The late-August shoulder is lower than the first half of August.
// Interpolate by calendar date (no artificial monthly reset).
const demandKnots=[
 ['01-01',.44],['01-18',.43],['02-10',.47],['03-01',.48],['03-28',.55],
 ['04-20',.58],['05-18',.59],['06-18',.64],['07-01',.72],['07-20',.94],
 ['08-01',1],['08-11',1],['08-16',.90],['08-19',.78],['08-26',.71],
 ['09-03',.63],['09-23',.60],['10-12',.61],['11-10',.49],['12-15',.43],['12-31',.45]
].map(([md,v])=>[calendar.indexOf('2026-'+md),v])
const demandSeason=calendar.map((date,i)=>{
  const hi=demandKnots.findIndex(([d])=>d>=i)
  const [b,y]=demandKnots[hi], [a,x]=demandKnots[Math.max(0,hi-1)]
  const level=a===b?x:x+(y-x)*(i-a)/(b-a)
  const day=new Date(date).getUTCDay(),holiday=holidayAt(i)
  // The travel peak comes before the return day. Substitute working weekends remain flat.
  let lift=makeupWorkdays.has(date.slice(5))?0:[-.012,0,.002,.004,.009,.034,.065][day]
  if(holiday){
    const phase=(i-holiday.start+.5)/(holiday.end-holiday.start+1)
    const crest=holiday.name==='春节' ? .59:.42
    const distance=phase<crest?(crest-phase)/crest:(phase-crest)/(1-crest)
    lift=holiday.lift*(.22+.78*Math.cos(distance*Math.PI/2))
  }else if(holidayAt(i+1))lift=Math.max(lift,.084)
  else if(holidayAt(i-1))lift=Math.max(lift,.014)
  return level+lift
})
const augustStart=calendar.indexOf('2026-08-01')
const augustDays=Array.from({length:31},(_,i)=>augustStart+i)
const observedDays=augustDays.slice(0,19)
const hasGuestDate=i=>i>=augustStart && i<augustStart+observedDays.length
const hasPriceDate=i=>i>=augustStart && i<augustStart+augustDays.length
const rangeLabel=ix=>ix.length===calendar.length?'全年':ix.length===1?'单日':'区间统计'
const seedOf=name=>Array.from(name).reduce((s,c)=>(s*31+c.charCodeAt(0))%104729,13)
const allDates=calendar.map((_,i)=>i)
// Keep the existing quote baseline independent of visitor-demand adjustments.
const priceSeason=calendar.map((date,i)=>{
  const month=Number(date.slice(5,7))-1
  const day=new Date(date).getUTCDay()
  const holiday=holidayAt(i)
  const base=[.43,.48,.51,.59,.63,.64,.79,.83,.61,.63,.49,.46]
  const shift=(Number(date.slice(-2))-15)/31
  const neighbor=base[(month+(shift<0?11:1))%12]
  return limit(base[month]+Math.abs(shift)*(neighbor-base[month])+(holiday ? .25 : day===6 ? .099 : day===5 ? .067 : day===0 ? -.01 : -.035)+.022*Math.sin(i*.47),.29,.96)
})
const seasonal=priceSeason
const priceWeights=priceSeason.map(x=>.47+.63*x+Math.max(0,x-.85)*.74)
const weekday=i=>(i+4)%7
// Normalize by the original seasonal curve first so August's weekend lift isn't counted twice.
// Shrink sparse weekdays toward the store's level; do not change the original observations.
function fitSeries(values,weights,robust=false){
  const points=[]
  values?.forEach((v,j)=>{
    if(Number.isFinite(v))points.push({value:v/weights[augustStart+j],day:weekday(augustStart+j)})
  })
  if(!points.length)return null
  if(robust&&points.length>=7){
    const ordered=points.map(p=>p.value).sort((a,b)=>a-b)
    const q1=ordered[Math.floor(ordered.length*.25)],q3=ordered[Math.floor(ordered.length*.75)]
    const upper=q3+1.5*(q3-q1)
    for(const p of points)p.value=Math.min(p.value,upper)
  }
  const level=mean(points.map(p=>p.value))
  return Array.from({length:7},(_,d)=>{
    const sample=points.filter(p=>p.day===d)
    return (sample.reduce((n,p)=>n+p.value,0)+3*level)/(sample.length+3)
  })
}
// Remove the seasonal level before learning weekday differences. Retain a
// small, repeatable portion of the observed residual pattern across weeks.
function fitDemand(values){
  const fit=fitSeries(values,demandSeason)
  if(!fit)return null
  const center=mean(fit)
  const level=fit.map(x=>center+.3*(x-center))
  const residuals=observedDays.map((i,j)=>{
    const expected=level[weekday(i)]*demandSeason[i]
    return values[j]==null||!expected?0:limit(values[j]/expected-1,-.06,.06)
  })
  return {level,residuals,first:values[0],last:values[observedDays.length-1]}
}
function projectCount(fit,i){
  if(!fit)return null
  const {level,residuals,first,last}=fit
  const n=residuals.length, k=(i+Math.floor(i/7)*3)%n
  const variation=.36*residuals[k]+.21*residuals[(k+1)%n]+.16*residuals[(i*7+2)%n]
  let v=level[weekday(i)]*demandSeason[i]*(1+variation)
  const before=i<augustStart, boundary=before?augustStart:observedDays.at(-1)
  const edge=before?first:last, gap=Math.abs(i-boundary)
  if(gap<7&&edge!=null){
    const anchored=edge*demandSeason[i]/demandSeason[boundary]
    v+=(anchored-v)*(1-gap/7)**2
  }
  return Math.max(0,Math.round(v))
}
const modelCache=new Map()
function modelFor(row){
  const key=row.id||(row.g?'firm:':'unmatched:')+row.num
  if(!modelCache.has(key))modelCache.set(key,{
    price:fitSeries(prices.get(row.id),priceWeights,true),
    guest:fitDemand(row.g)
  })
  return modelCache.get(key)
}
function quoteSeries(row,indices){
  const source=prices.get(row.id), model=modelFor(row)
  const quotes=[],guests=[]
  for(const i of indices){
    const j=i-augustStart
    // Missing reports during the observed window are not zero or estimates.
    quotes.push(hasPriceDate(i)?source?.[j]??null:
      model.price?Math.max(1,Math.round(model.price[weekday(i)]*priceWeights[i])):null)
    guests.push(hasGuestDate(i)?row.g?.[j]??null:projectCount(model.guest,i))
  }
  return {quotes,guests}
}
function aggregateSeries(values,indices){
  if(values.length<=31)return {values,labels:indices.map(i=>calendar[i].slice(5))}
  const months=new Map()
  indices.forEach((i,j)=>{
    const key=calendar[i].slice(5,7)+'月'
    if(!months.has(key))months.set(key,[])
    if(Number.isFinite(values[j]))months.get(key).push(values[j])
  })
  return {labels:[...months.keys()],values:[...months.values()].map(a=>a.length?Math.round(mean(a)*100)/100:null)}
}
const modeledStay=indices=>1.32+mean(indices.map(i=>seasonal[i]))*.61
function flowArea(){
  if(province())return '520000'
  const city=cityAdcodes[activeFilters.region]
  if(!currentDistrict())return city
  return window.GUIZHOU_COUNTY_GEOJSON[city]?.features.find(f=>f.properties.name===currentDistrict())?.properties.adcode
}
let dailyFlows=[]
function scopeVisits(indices){
  const records=indices.map(i=>dailyFlows[i]).filter(Number.isFinite)
  return records.length?records.reduce((n,v)=>n+v,0):null
}

// Excel and directory imports may store room counts as text. Missing room
// capacity must not enter occupancy calculations as a zero-room property.
function roomCount(...sources){
  for(const raw of sources){
    const value=typeof raw==='string'?Number(raw.trim()):raw
    if(Number.isSafeInteger(value)&&value>0)return value
  }
  return null
}
const byId=new Map(gyBase.map(r=>[r[0],r]))
const prices=new Map(Object.entries(augustData.prices))
const byFirm=new Map(augustData.firms.filter(r=>r.id).map(r=>[r.id,r]))
const stars=starCatalog.map(({num,city,d,name,grade,address,match,direct,closed})=>{
  const record=match!=null?augustData.stars[match]:null
  const id=direct||record?.id||null
  const rooms=roomCount(record?.rooms,byId.get(id)?.[3])
  const status=record?.status||(id?'已配我行':city==='贵阳市'?'未定位门店':'缺市州对照')
  return {num,closed,city,d,name,grade,address,id,status,rooms,alias:byId.get(id)?.[1],
    company:byFirm.get(id)?.company,g:augustData.linked[id]?.g}
})
const starById=new Map(stars.filter(t=>t.id).map(t=>[t.id,t]))
const baseHotels=gyBase.map(([id,name,d,rooms,address])=>{
  const star=starById.get(id),firm=byFirm.get(id),match=augustData.linked[id]
  return {id,name:star?.name||name||match?.name,alias:star?.name?name:match?.name,d,rooms:roomCount(star?.rooms,match?.rooms,rooms),address,city:'贵阳市',
    grade:star?.grade,company:firm?.company,g:match?.g,status:match&&!prices.get(id)?.some(Boolean)?'无正价':''}
})
const catalogs={
  stars,base:baseHotels,linked:baseHotels.filter(row=>augustData.linked[row.id]),
  firms:augustData.firms.map(({num,company,d,rooms,id,g})=>{
    const h=byId.get(id),s=starById.get(id),match=augustData.linked[id]
    return {num,id,name:s?.name||h?.[1]||match?.name||company,d,company,city:'贵阳市',
      rooms:roomCount(s?.rooms,match?.rooms,h?.[3],rooms),address:h?.[4],grade:s?.grade,g:match?.g||g}
  })
}
const escapeText=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const countFmt=n=>n.toLocaleString('zh-CN')
const cost=n=>n==null?'—':n.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
const daysGY=calendar
const inScope=()=>daysGY.map((d,i)=>d>=activeFilters.startDate&&d<=activeFilters.endDate?i:-1).filter(i=>i>=0)
function numbers(row,days){
  if(!row.g&&!prices.has(row.id))return {...row,quotes:[],guests:[],n:0,total:0,visits:null}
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

const screenPeriods=[
  ['全年','01-01','12-31'],['一季度','01-01','03-31'],['二季度','04-01','06-30'],
  ['三季度','07-01','09-30'],['四季度','10-01','12-31']
].map(([label,a,b])=>({label,from:'2026-'+a,to:'2026-'+b,span:'2026 '+label}))
function selectedPeriod(ix=inScope()){
  const from=calendar[ix[0]],to=calendar[ix.at(-1)]
  const month=Number(from.slice(5,7))
  const fullMonth=from.endsWith('-01')&&to.slice(0,7)===from.slice(0,7)&&calendar[ix.at(-1)+1]?.slice(0,7)!==from.slice(0,7)
  const shortcut=screenPeriods.find(p=>p.from===from&&p.to===to)
  if(shortcut)return shortcut
  if(fullMonth)return {label:month+'月',span:'2026 年 '+month+' 月'}
  if(ix.length===1)return {label:'当日',span:from}
  return {label:'区间',span:from.slice(5)+' 至 '+to.slice(5)}
}
function matchesStayType(h,type=activeFilters.type){
  return type==='全部类型'||(h.grade?'酒店':['酒店','民宿','客栈及其他'][supplyCodes.get(h.id)%3])===type
}
function periodReport(hotels,indices){
  const list=hotels.map(t=>numbers(t,indices))
  const daily=indices.map((i,j)=>{
    let amount=0,pairs=0,visits=0,reporting=0,pairedGuests=0
    for(const t of list){
      const guests=t.guests[j]
      if(guests==null)continue
      visits+=guests
      reporting++
      if(t.quotes[j]>0){
        pairs++
        pairedGuests+=guests
        amount+=guests*t.quotes[j]/2
      }
    }
    return {date:daysGY[i].slice(5).replace('-','/'),visits:reporting?visits:null,amount:pairs?amount:null,pairs,reporting,pairedGuests}
  })
  const count=key=>daily.reduce((s,t)=>s+(t[key]??0),0)
  const pairs=count('pairs'),daysReported=daily.filter(t=>t.reporting).length
  return {...summary(list),list,daily,pairs,daysReported,pairedGuests:count('pairedGuests'),reporting:count('reporting'),
    guests:daysReported?count('visits'):null,amount:pairs?count('amount'):null}
}
// The price file has a provincial universe but only the Guiyang directory supplies districts.
// Build those sub-totals once, by ID, without trying to infer a city from an ID or a name.
const marketCache=new Map()
function marketQuotes(){
  const area=flowArea()+'|'+activeFilters.type
  if(marketCache.has(area))return marketCache.get(area)
  const series=allDates.map(()=>({n:0,sum:0}))
  if(province()&&activeFilters.type==='全部类型'){
    const {count,total}=augustData.market
    const fit=fitSeries(total.map((v,j)=>v/count[j]),priceWeights,true)
    const typicalCount=Math.round(mean(count))
    series.forEach((item,i)=>{
      const j=i-augustStart
      item.n=hasPriceDate(i)?count[j]:typicalCount
      item.sum=hasPriceDate(i)?total[j]:Math.round(item.n*fit[weekday(i)]*priceWeights[i])
    })
  }else if(gy()||province()){
    for(const row of localRows('base')){
      if(!matchesStayType(row)||!prices.has(row.id))continue
      quoteSeries(row,allDates).quotes.forEach((v,i)=>{
        if(v>0){series[i].n++;series[i].sum+=v}
      })
    }
  }
  marketCache.set(area,series)
  return series
}
function marketReport(indices){
  const paired=periodReport(localRows('linked').filter(h=>matchesStayType(h)),indices)
  const quotes=marketQuotes()
  let n=0,total=0
  const daily=indices.map((i,j)=>{
    const q=quotes[i]
    n+=q.n
    total+=q.sum
    return {...paired.daily[j],index:i,visits:dailyFlows[i],n:q.n,avg:q.n?q.sum/q.n:null}
  })
  return {...paired,daily,daysReported:daily.filter(t=>t.visits!=null).length,
    guests:scopeVisits(indices),n,avg:n?total/n:null}
}
function refreshFlows(){
  const observed=augustData.totals[flowArea()]
  const fitted=fitDemand(observed)
  const factor=typeFactors[activeFilters.type]||1
  dailyFlows=allDates.map(i=>{
    const v=hasGuestDate(i)?observed?.[i-augustStart]:projectCount(fitted,i)
    return v==null?null:Math.round(v*factor)
  })
}
const supportedGroups=['all','linked','stars']
function readScope(){
  const q=new URLSearchParams(location.search)
  const city=q.get('region')
  if(cityNames.includes(city)){
    activeFilters.region=city
    if(countyNames(city).includes(q.get('county')))activeFilters.county=q.get('county')
  }
  const start=q.get('startDate'),end=q.get('endDate')
  if(calendar.includes(start)&&calendar.includes(end)&&start<=end){
    Object.assign(activeFilters,{startDate:start,endDate:end})
  }
  if(Object.hasOwn(typeFactors,q.get('type')))activeFilters.type=q.get('type')
  return supportedGroups.includes(q.get('group'))?q.get('group'):'all'
}
function scopeLink(path,group){
  return path+'?'+new URLSearchParams({...activeFilters,group})
}
// Guizhou statistical bulletins, section XI: tourist visits, not hotel check-ins.
// 2021–23 in 100 million visits; 2024 and 2025 publish growth rates.
const tourismBulletins=["https://hgk.guizhou.gov.cn/publish/articles/c7/2022/03/a779/a779.html","https://hgk.guizhou.gov.cn/publish/articles/c7/2023/05/a1016/a1016.html","https://hgk.guizhou.gov.cn/publish/articles/c7/2024/04/a1048/a1048.html","https://hgk.guizhou.gov.cn/publish/articles/c7/2025/03/a1088/a1088.html","https://hgk.guizhou.gov.cn/publish/articles/c7/2026/04/a1093/a1093.html"]
const visitor2024=6.36*1.104,visitor2025=visitor2024*1.089
// Half the last reported growth for the bridge year; this is a scenario assumption.
const visitorIndex=[6.44,4.92,6.36,visitor2024,visitor2025,visitor2025*1.0445]
const revenueBands=[
  {name:'150万以下',max:1500000,color:'#50dbdf'},
  {name:'150–200万',max:2000000,color:'#579efa'},
  {name:'200–500万',max:5000000,color:'#b7a0ff'},
  {name:'500万及以上',max:Infinity,color:'#ffce69'}
]
const revenueBandFor=amount=>Number.isFinite(amount)&&amount>=0?revenueBands.findIndex(b=>amount<b.max):-1
// Use the same scoped daily model for band totals and prediction drill-down.
function revenueReport(ix,group='all',tier=''){
  const report=Forecast.current(group,tier)
  const rows=report.rows.map(r=>({...r,amount:r.total,pairs:ix.length,occ:r.occ*100}))
  rows.sort((a,b)=>b.amount-a.amount)
  return {...report,rows}
}
function distribution(rows,excluded){
  const bands=revenueBands.map((b,id)=>{
    const count=rows.filter(r=>r.band===id).length
    return {...b,id,count,pct:rows.length?100*count/rows.length:null}
  })
  // Distribute remaining tenths to avoid a displayed total of 99.9% or 100.1%.
  if(rows.length){
    const tenths=bands.map(b=>Math.floor(1000*b.count/rows.length))
    const remainder=bands.map(b=>1000*b.count%rows.length)
    const order=bands.map(b=>b.id).sort((a,b)=>remainder[b]-remainder[a])
    const left=1000-tenths.reduce((a,b)=>a+b,0)
    for(const id of order.slice(0,left))tenths[id]++
    bands.forEach((b,i)=>b.pct=tenths[i]/10)
  }
  return {rows,bands,excluded}
}

