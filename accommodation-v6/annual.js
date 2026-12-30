function updateTrendModel(){
  const scope=inScope()
  refreshFlows()
  // The check-in file covers all premises. Occupancy needs a separate, known room denominator.
  const sample=['全部类型','酒店'].includes(activeFilters.type)?localRows('linked').filter(t=>t.rooms>0):[]
  const capacity=calendar.map(()=>0),guests=calendar.map(()=>0)
  for(const row of sample){
    quoteSeries(row,allDates).guests.forEach((v,i)=>{
      if(v==null)return
      capacity[i]+=2*row.rooms
      guests[i]+=v
    })
  }
  function rate(ix){
    const denominator=ix.reduce((s,i)=>s+capacity[i],0)
    return occupancyPercent(ix.reduce((s,i)=>s+guests[i],0),denominator)
  }
  const daily=scope.map(i=>[i])
  const byPeriod=n=>{
    const groups=new Map()
    for(const i of scope){
      const key=calendar[i].slice(0,n)
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(i)
    }
    return [...groups.values()]
  }
  const months=byPeriod(7)
  const entries=[
    ['day',daily,i=>calendar[i].slice(5).replace('-','/'),'日'],
    ['month',months,i=>Number(calendar[i].slice(5,7))+'月','月']
  ]
  for(const [key,groups,tick,unit] of entries){
    const values=groups.map(ix=>{const n=scopeVisits(ix);return n==null?null:n/10000})
    const occupancy=groups.map(rate),axis=groups.map(ix=>tick(ix[0]))
    const flags=groups.map(ix=>key==='day'?holidayAt(ix[0])?.name||'':'')
    const compare=key==='day'?'逐日接待':'逐月接待'
    Object.assign(dashboard.periods[key],{title:unit+'接待人次与入住率趋势',values,occupancy,axis,flags,compare,
      dates:groups.map(ix=>calendar[ix[0]]),offset:Math.max(0,groups.length-dayWindowSize),
      label:axis.at(-1)+'接待',value:values.at(-1),current:occupancy.at(-1)})
  }
  const total=scopeVisits(scope), partial=scope.length!==calendar.length
  const axis=visitorIndex.map((_,j)=>(2021+j)+'年')
  const values=visitorIndex.map(v=>total==null?null:Math.round(total*v/visitorIndex.at(-1))/10000)
  const current=rate(scope)
  const span=scope.length===1?calendar[scope[0]].slice(5):calendar[scope[0]].slice(5)+' 至 '+calendar[scope.at(-1)].slice(5)
  Object.assign(dashboard.periods.year,{
    title:partial?'历年同期接待人次':'历年接待人次',axis,values,dates:axis,
    occupancy:axis.map(()=>null),flags:axis.map(()=>partial?span:''),
    compare:partial?'历年同期 · '+span:'2021 – 2026 年',
    label:partial?'2026 同期接待':'2026 年接待',value:values.at(-1),current
  })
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
  $('#routes').className='trip-window'
  $('#routes').innerHTML='<div class="trip-track">'+tripData().map(([path,n],i)=>
    `<button ${routeButton(path,n)} class="trip-item"><b>${String(i+1).padStart(2,'0')}</b><span>${path.join('<i>→</i>')}</span><strong>${countFmt(totalOnScreen(n))}<em> 人</em></strong></button>`).join('')+'</div>'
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
  const groups=['[data-tab-group="period"]','[data-tab-group="operation"]','[data-tab-group="guestView"]']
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
    if(beat%7===0&&activeFilters.type==='全部类型')rotate('.supply-tabs')
    if(beat%10===6)rotate(groups[0])
    if(beat%12===9)rotate(groups[1])
    if(beat%9===8)rotate(groups[2])
  },1000)
}
