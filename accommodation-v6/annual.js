const calendar=Array.from({length:365},(_,i)=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10))
const sampleStart=calendar.indexOf('2026-08-10')
const sampleDays=Array.from({length:7},(_,i)=>sampleStart+i)
const isSample=i=>i>=sampleStart&&i<sampleStart+7
const mean=a=>a.length?a.reduce((n,v)=>n+v,0)/a.length:null
const limit=(v,min,max)=>Math.max(min,Math.min(max,v))
const seasonal=calendar.map((date,i)=>{
  const md=date.slice(5),month=Number(date.slice(5,7))-1
  const day=new Date(date).getUTCDay()
  const holiday=[['01-01','01-03'],['02-15','02-23'],['04-04','04-06'],['05-01','05-05'],['06-19','06-21'],['09-25','09-27'],['10-01','10-07']].some(([a,b])=>md>=a&&md<=b)
  const base=[.43,.48,.51,.59,.63,.64,.79,.83,.61,.63,.49,.46]
  const shift=(Number(date.slice(-2))-15)/31
  const neighbor=base[(month+(shift<0?11:1))%12]
  return limit(base[month]+Math.abs(shift)*(neighbor-base[month])+(holiday ? .25 : day===6 ? .099 : day===5 ? .067 : day===0 ? -.01 : -.035)+.022*Math.sin(i*.47),.29,.96)
})
const cityPremium={'贵阳市':1,'遵义市':.84,'安顺市':.87,'黔东南州':.91,'黔南州':.86,'毕节市':.73,'铜仁市':.8,'六盘水市':.81,'黔西南州':.76}
const defaults={'五星级':910,'四星级':480,'三星级':278,'二星级':186,'一星级':138}
const seedOf=name=>Array.from(name).reduce((s,c)=>(s*31+c.charCodeAt(0))%104729,13)
const syntheticCache=new WeakMap()
function modelFor(row){
  if(syntheticCache.has(row))return syntheticCache.get(row)
  const seed=seedOf(row.name),rooms=Number(row.rooms)||85
  const rawPrices=prices.get(row.id)||[]
  const observedRate=mean(rawPrices.filter(n=>n>0))
  const observedGuests=mean((row.g||[]).filter(Number.isFinite))
  const peak=observedRate||(defaults[row.grade]||320)*(cityPremium[row.city]||1)*(.8+.4*(seed%101)/100)
  const occupancyBias=observedGuests==null?(seed%23-11)/120:limit(observedGuests/(rooms*1.64)-.83,-.24,.13)
  const model=seasonal.map((season,i)=>{
    const local=season+Math.sin(i*.117+seed)*.034+Math.sin(i*1.63+seed)*.043
    const occ=limit(local+occupancyBias,.15,.988)
    const rate=peak*(.47+.63*local+.042*Math.cos(seed+i*.57)+Math.max(0,local-.85)*.74)
    const quote=Math.max(68,Math.round(rate))
    const visits=Math.round(rooms*occ*(1.58+.09*Math.cos(i*.43+seed)))
    return {quote,visits,occ}
  })
  syntheticCache.set(row,model)
  return model
}
function quoteSeries(row,indices){
  const star=row.grade&&(row.num?row:starById.get(row.id))
  const observed=prices.get(row.id)
  const model=star&&!indices.every(isSample)?modelFor(star):null
  const quotes=[],guests=[]
  for(const i of indices){
    const j=i-sampleStart
    const source=isSample(i)
    quotes.push(source?observed?.[j]||null:model?.[i].quote??null)
    guests.push(source?row.g?.[j]??null:model?.[i].visits??null)
  }
  return {quotes,guests}
}
function aggregateSeries(values,indices){
  if(values.length<=14)return {values,labels:indices.map(i=>calendar[i].slice(5))}
  const months=new Map()
  indices.forEach((i,j)=>{
    const key=calendar[i].slice(5,7)+'月'
    if(!months.has(key))months.set(key,[])
    if(Number.isFinite(values[j]))months.get(key).push(values[j])
  })
  return {labels:[...months.keys()],values:[...months.values()].map(a=>a.length?Math.round(mean(a)*100)/100:null)}
}
const modeledStay=indices=>1.32+mean(indices.map(i=>seasonal[i]))*.61
function updateTrendModel(){
  const scope=inScope(),focus=scope.at(-1)
  const dayIndices=scope.length>=12?scope.slice(-12):Array.from({length:12},(_,j)=>limit(focus-11,0,353)+j)
  const flows=seasonal.map((x,i)=>Math.round(264400*x*(1+.029*Math.sin(i*.17)))/10000)
  const months=Array.from({length:12},(_,m)=>calendar.flatMap((date,i)=>Number(date.slice(5,7))===m+1?[i]:[]))
  const total=ix=>ix.reduce((n,i)=>n+flows[i],0)
  const occ=ix=>mean(ix.map(i=>seasonal[i]))*100
  const yearTotal=total(calendar.map((_,i)=>i)),monthIx=Number(calendar[focus].slice(5,7))-1
  const years=[.59,.75,.86,.93,1]
  const entries=[
   ['day',calendar[focus].slice(5)+' 接待',flows[focus],dayIndices.map(i=>flows[i]),dayIndices.map(i=>seasonal[i]*100),dayIndices.map(i=>calendar[i].slice(5).replace('-','/')),seasonal[focus]*100],
   ['month',(monthIx+1)+'月接待',total(months[monthIx]),months.map(total),months.map(occ),months.map((_,i)=>i+1+'月'),occ(months[monthIx])],
   ['year','全年接待',yearTotal,years.map(k=>yearTotal*k),years.map(k=>mean(seasonal)*100*(.62+.38*k)),years.map((_,i)=>String(2022+i)),mean(seasonal)*100]
  ]
  for(const [key,label,value,values,occupancy,axis,current] of entries){
    Object.assign(dashboard.periods[key],{label,value,values,occupancy,axis,current,compare:key==='year'?'历年趋势 · 情景模拟':'全行业模拟 · '+(key==='day'?'区间末日附近':'2026 年')})
  }
}
const tripChains=[
 [['贵阳','安顺','黔西南'],4581],[['贵阳','黔南','黔东南'],3907],[['遵义','贵阳','安顺'],3292],
 [['安顺','六盘水','毕节'],2701],[['贵阳','遵义','铜仁'],2250],[['铜仁','黔东南','黔南'],1794]
]
function tripData(){
  return dashboard.popularRoutes.map(([a,b,n])=>[[a,b],n]).concat(tripChains).sort((a,b)=>b[1]-a[1])
}
function showProvinceRoutes(){
  $('#routeScope').textContent='TOP 15 · 途经 2–3 城'
  const factor=dateFactor()*(typeFactors[activeFilters.type]||1)
  $('#routes').className='trip-window'
  $('#routes').innerHTML='<div class="trip-track">'+tripData().map(([path,n],i)=>
    `<div class="trip-item"><b>${String(i+1).padStart(2,'0')}</b><span>${path.join('<i>→</i>')}</span><strong>${Math.round(n*factor).toLocaleString('zh-CN')}<em> 人</em></strong></div>`).join('')+'</div>'
}
function showStays(){
  const scale=modeledStay(inScope())/1.74
  const values=dashboard.cityStay.map(([name,n])=>[name,n*scale])
  $('#opportunityScope').textContent='全省 9 市州 · 点击下钻'
  $('#opportunityContent').innerHTML='<div class="stay-window"><div class="stay-track">'+values.map(([name,n],i)=>
    `<button data-opportunity-city="${name}"><b>${String(i+1).padStart(2,'0')}</b><span>${name}</span><i style="--fill:${n/values[0][1]*100}%"></i><strong>${n.toFixed(2)} 晚</strong></button>`).join('')+'</div></div>'
}
function beginTour(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const control=$('#tourControl')
  let paused=reduce.matches
  function sync(){
    control.textContent=paused?'▶ 继续轮播':'Ⅱ 暂停轮播'
    control.setAttribute('aria-pressed',String(paused))
    $('#screen').classList.toggle('paused',paused)
  }
  control.onclick=()=>{paused=!paused;sync()}
  sync()
  const until=new WeakMap()
  document.addEventListener('click',e=>{
    const panel=e.target.closest('.panel')
    if(panel&&e.isTrusted)until.set(panel,Date.now()+16000)
  },true)
  function stopped(el){
    const panel=el.closest('.panel')
    return paused||document.hidden||document.querySelector('dialog[open]')||panel.matches(':hover')||panel.querySelector(':focus-visible')||Date.now()<(until.get(panel)||0)
  }
  const groups=['#supplyMode','.supply-tabs','[data-tab-group="period"]','[data-tab-group="operation"]','[data-tab-group="guestView"]']
  function rotate(selector){
    const el=$(selector)
    if(!el||stopped(el))return
    const options=[...el.querySelectorAll('button:not(:disabled)')]
    if(options.length<2)return
    const panel=el.closest('.panel')
    options[(options.findIndex(b=>b.classList.contains('active'))+1)%options.length].click()
    const body=panel.querySelector('.panel-body,.trend-metrics')
    body?.animate([{opacity:.52,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:410})
  }
  function advance(selector,reverse=false,manual=false){
    const track=$(selector)
    if(!track||track.getAnimations().length||(!manual&&stopped(track)))return
    if(reverse)track.prepend(track.lastElementChild)
    const frames=[{transform:'translateY(-20%)'},{transform:'translateY(0)'}]
    const anim=track.animate(reverse?frames:frames.reverse(),{duration:reduce.matches?0:550,easing:'ease-in-out'})
    anim.onfinish=()=>{if(!reverse&&track.isConnected)track.append(track.firstElementChild)}
  }
  for(const selector of ['.stay-track','.trip-track']){
    const root=selector==='.stay-track'?$('#opportunityContent'):$('#routes')
    root.addEventListener('wheel',e=>{
      if(!$(selector))return
      e.preventDefault()
      advance(selector,e.deltaY<0,true)
    },{passive:false})
  }
  let beat=0
  setInterval(()=>{
    if(paused||document.hidden||document.querySelector('dialog[open]'))return
    beat++
    if(beat%4===0)advance('.stay-track')
    if(beat%3===0)advance('.trip-track')
    if(beat%7===0)rotate(groups[1])
    if(beat%32===23||beat%32===0)rotate(groups[0])
    if(beat%10===6)rotate(groups[2])
    if(beat%12===9)rotate(groups[3])
    if(beat%9===8)rotate(groups[4])
  },1000)
}
