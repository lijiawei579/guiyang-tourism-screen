'use strict'
const $=id=>document.getElementById(id)
const esc=escapeText
const fmt=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d}):'—'
const pct=v=>v==null?'—':fmt(v,2)+'%'
const pages={
  overview:['运行总览','住宿业运行监测','查看接待规模、最低报价与关联门店经营情况'],
  regional:['市州对比','区域经营对比','对比各地接待规模与报价覆盖，点击地区逐级查看'],
  structure:['星级结构','星级旅游饭店结构','按评定星级比较名录数量、房量和有效经营记录'],
  revenue:['住宿营业额','住宿营业额分档','按客房金额划分区间，点击档位查看酒店及逐日经营情况'],
  forecast:['营业额预测','住宿营业额预测','按筛选期间的房价、出租率和可售房量计算，查看营业额分布与单店明细'],
  hotels:['重点酒店','重点酒店分析','查询门店档案、逐日房价与入住走势'],
  sources:['数据与口径','数据与统计口径','核对记录覆盖范围、计算公式与适用范围']
}
const groups={all:'全量汇总',linked:'关联门店',stars:'星级饭店'}
const scenarios={base:['基准',1,1],down:['承压',.97,.98],up:['改善',1.03,1.02]}
const periods={year:['全年',allDates],observed:['8.1 – 8.19',observedDays],month:['8 月',augustDays],week:['8.10 – 8.16',sampleDays]}
for(let i=1;i<=12;i++)if(i!==8)periods['m'+i]=[i+' 月',allDates.filter(j=>+calendar[j].slice(5,7)===i)]
const state={revPage:0,band:-1,revQuery:'',revHotel:null,group:readScope(),page:'overview',scenario:'base',tier:'',metric:'visits',query:'',hotel:null,book:'linked',sort:'visits',order:-1,offset:0}
const areaName=()=>currentDistrict()||activeFilters.region
const regionNames=()=>province()?cityNames:countyNames(activeFilters.region)
const group=()=>state.page==='structure'?'stars':state.page==='hotels'?state.book:state.group
const scopeHotels=k=>localRows(k).filter(h=>!state.tier||h.grade===state.tier)
const numeric=(a,key)=>a.reduce((s,t)=>s+(Number.isFinite(t[key])?t[key]:0),0)
const total=(a,key)=>a.some(t=>t[key]!=null)?numeric(a,key):null
function aggregate(a){
  const n=numeric(a,'n'),capacity=numeric(a,'capacity')
  return {visits:total(a,'visits'),n,sum:numeric(a,'sum'),avg:n?numeric(a,'sum')/n:null,
    pairs:numeric(a,'pairs'),paired:numeric(a,'paired'),amount:total(a,'amount'),
    occ:occupancyPercent(numeric(a,'roomGuests'),capacity)}
}
// Use the same raw series and fitted 2026 values as V6. Only stress unobserved dates.
function dailyFor(ix,k,hotels){
  const [,demand,rate]=scenarios[state.scenario]
  const market=k==='all',quotes=market?marketQuotes():null
  const daily=ix.map(i=>({i,label:calendar[i],visits:null,n:0,sum:0,capacity:0,roomGuests:0,amount:null,pairs:0,paired:0}))
  for(const h of hotels){
    if(!h.g&&!prices.has(h.id))continue
    const data=quoteSeries(h,ix)
    daily.forEach((r,j)=>{
      const g=data.guests[j],p=data.quotes[j]
      const v=g==null?null:hasGuestDate(r.i)?g:Math.round(g*demand)
      const q=p==null?null:hasPriceDate(r.i)?p:Math.round(p*rate*100)/100
      if(q>0){r.sum+=q;r.n++}
      if(v==null)return
      r.visits=(r.visits??0)+v
      if(h.rooms>0&&(!market||['全部类型','酒店'].includes(activeFilters.type))){
        r.roomGuests+=v;r.capacity+=2*h.rooms
      }
      if(q>0){r.pairs++;r.paired+=v;r.amount=(r.amount??0)+v*q/2}
    })
  }
  for(const r of daily){
    if(market){
      const v=dailyFlows[r.i],q=quotes[r.i]
      r.visits=v==null?null:hasGuestDate(r.i)?v:Math.round(v*demand)
      r.n=q.n;r.sum=q.sum*(hasPriceDate(r.i)?1:rate)
    }
    r.avg=r.n?r.sum/r.n:null
    r.occ=occupancyPercent(r.roomGuests,r.capacity)
  }
  return daily
}
function scopeReport(ix,k=group()){
  if(k==='all')refreshFlows()
  const hotels=scopeHotels(k==='all'?'linked':k).filter(h=>state.page==='structure'||matchesStayType(h))
  const daily=dailyFor(ix,k,hotels)
  if(state.page==='overview'||state.page==='regional'){
    const projection=Forecast.current(k,state.tier)
    for(const r of daily){
      const d=projection.daily[r.i]
      r.amount=projection.rows.length?d.amount*(hasGuestDate(r.i)?1:scenarios[state.scenario][1])*(hasPriceDate(r.i)?1:scenarios[state.scenario][2]):null
    }
    return {...aggregate(daily),daily,hotels,projected:projection.rows.length}
  }
  return {...aggregate(daily),daily,hotels}
}
function regionalRows(ix){
  const saved={...activeFilters},result=[]
  try{
    for(const name of regionNames()){
      if(saved.region==='全省')activeFilters.region=name
      else activeFilters.county=name
      const r=scopeReport(ix)
      result.push({...aggregate(r.daily),label:name,count:localRows('stars').length})
    }
  }finally{Object.assign(activeFilters,saved);refreshFlows()}
  return result
}
function header(title,sub,control='') {
  return '<div class="section-head"><div><h2>'+title+'</h2><p class="sub">'+sub+'</p></div>'+control+'</div>';
}
function setupCanvas(canvas) {
  const rect=canvas.getBoundingClientRect();
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(rect.width*ratio);
  canvas.height=Math.round(rect.height*ratio);
  const ctx=canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  return {ctx,w:rect.width,h:rect.height};
}
function line(ctx,points,color,width=2,dash=[]) {
  if(!points.length)return;
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.lineJoin='round';
  ctx.lineCap='round';
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.stroke();
  ctx.setLineDash([]);
}
const hero=document.createElement('canvas');
document.querySelector('.hero-art').append(hero);
function drawHero() {
  const {ctx,w,h}=setupCanvas(hero);
  const cx=w*.83,cy=h*.43;
  const fade=ctx.createLinearGradient(w*.34,0,w,0);
  fade.addColorStop(0,'#b3a5ff00');
  fade.addColorStop(.6,'#ac9efa48');
  fade.addColorStop(1,'#b4a7ff75');
  ctx.strokeStyle=fade;
  ctx.lineWidth=1;
  for(let j=0;j<24;j++){
    const r=20+j*12;
    ctx.beginPath();
    for(let i=0;i<=170;i++){
      const a=i/170*Math.PI*2;
      const distortion=1+Math.sin(a*3+j*.055)*.17+Math.cos(a*5-j*.09)*.08;
      const x=cx+Math.cos(a)*r*distortion*1.58;
      const y=cy+Math.sin(a)*r*distortion*.78+(x-cx)*.18;
      if(i)ctx.lineTo(x,y);
      else ctx.moveTo(x,y);
    }
    ctx.stroke();
  }
}
function downloadCsv(data,name) {
  const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}

const metrics={visits:['接待人次','人次',0,'人次'],occ:['入住率','%',2,'入住率'],avg:['平均最低报价','元',2,'报价'],amount:['住宿消费','元',2,'消费']}
const icon=['人','%','¥','Σ']
const formatMetric=(r,k)=>fmt(r[k],metrics[k][2])+(r[k]==null?'':' '+metrics[k][1])
let chartRows=[],exportRows=[],visibleHotels=[]
function cards(r){
  const sample=group()==='all'?'关联门店 · ':''
  const quoteNote=' 条报价'
  const notes=[group()==='all'?'全量登记 · '+activeFilters.type:group()==='stars'?'星级旅游饭店':'按门店汇总',sample+'按每间 2 人换算',fmt(r.n)+quoteNote,r.projected!=null?Forecast.label(group())+' · '+fmt(r.projected)+' 家':sample+fmt(r.pairs)+' 个有效店日']
  return '<section class="kpis">'+Object.entries(metrics).map(([k,[name,unit,d]],i)=>{
    const scale=k!=='amount'?1:r[k]>=1e8?1e8:r[k]>=1e4?1e4:1
    return `<article class="kpi"><div class="kpi-head"><span class="kpi-icon">${icon[i]}</span>${k==='amount'&&r.projected!=null?'住宿消费预测':name}</div>
    <div class="kpi-value">${fmt(r[k]==null?null:r[k]/scale,d)}<small>${r[k]==null?'':scale===1e8?'亿元':scale===1e4?'万元':unit}</small></div>
    <div class="kpi-foot">${r[k]==null?'暂无可用记录':notes[i]}</div></article>`
  }).join('')+'</section>'
}
function trend(daily){
  const monthly=daily.length>31
  const byMonth=new Map()
  for(const r of daily){
    const key=+r.label.slice(5,7)+' 月'
    if(!byMonth.has(key))byMonth.set(key,[])
    byMonth.get(key).push(r)
  }
  chartRows=monthly?[...byMonth].map(([label,a])=>({...aggregate(a),label})):daily
  const segment='<div class="segment">'+Object.entries(metrics).map(([key,m])=>
    `<button data-metric="${key}" aria-pressed="${key===state.metric}">${m[3]}</button>`).join('')+'</div>'
  return '<section class="panel">'+header('经营指标走势',areaName()+' · '+(monthly?'按月汇总':'逐日数据'),segment)+
    '<div class="chart-wrap"><canvas id="trend" class="trend-canvas" tabindex="0" role="img"></canvas><div class="tooltip" id="tooltip" hidden></div></div><div class="legend" id="legend"></div></section>'
}
function drawTrend(){
  const el=$('trend')
  if(!el)return
  const {ctx,w,h}=setupCanvas(el),key=state.metric,tip=$('tooltip')
  const values=chartRows.map(r=>r[key]),nums=values.filter(Number.isFinite)
  el.setAttribute('aria-label',metrics[key][0]+'走势，按左右键逐点查看')
  $('legend').textContent=metrics[key][0]+' · '+metrics[key][1]
  ctx.font='12px "Microsoft YaHei",sans-serif';ctx.fillStyle='#677189';ctx.textAlign='center'
  if(!nums.length){ctx.fillText('当前范围暂无'+metrics[key][0]+'数据',w/2,h/2);tip.hidden=true;el.onpointermove=el.onkeydown=null;return}
  const max=Math.min(key==='occ'?100:Infinity,Math.max(1,...nums)*1.08),min=Math.min(...nums)*.91
  const scale=max>10000?10000:1
  const x=j=>values.length===1?w/2:65+(w-92)*j/(values.length-1)
  const y=v=>h-29-(h-46)*(v-min)/(max-min)
  ctx.textAlign='right'
  for(let j=0;j<=4;j++){
    const n=min+(max-min)*j/4
    line(ctx,[[62,y(n)],[w-21,y(n)]],'#e9ebf4',1)
    ctx.fillText(fmt(n/scale,scale>1||max<100?1:0)+(scale>1?'万':''),56,y(n)+4)
  }
  ctx.textAlign='center'
  const ticks=Math.min(values.length,Math.max(2,Math.floor((w-60)/55)))
  for(let j=0;j<ticks;j++){
    const i=Math.round((values.length-1)*j/Math.max(1,ticks-1))
    ctx.fillText(chartRows[i].label.replace('2026-',''),x(i),h-5)
  }
  ctx.fillStyle='#6652dd'
  values.forEach((v,j)=>{
    if(v==null)return
    if(values[j-1]!=null)line(ctx,[[x(j-1),y(values[j-1])],[x(j),y(v)]],'#6652dd',2.6)
    ctx.beginPath();ctx.arc(x(j),y(v),3.3,0,2*Math.PI);ctx.fill()
  })
  let pos=0
  function point(i){
    pos=limit(i,0,chartRows.length-1)
    const r=chartRows[pos]
    tip.textContent=r.label+' · '+metrics[key][3]+' '+formatMetric(r,key)
    tip.hidden=false;tip.style.top='8px';tip.style.left=limit(x(pos)-tip.offsetWidth/2,0,w-tip.offsetWidth)+'px'
  }
  el.onpointermove=e=>point(Math.round((e.offsetX-65)*(values.length-1)/(w-92)))
  el.onpointerleave=el.onblur=()=>tip.hidden=true
  el.onfocus=()=>point(0)
  el.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();point(pos+(e.key==='ArrowLeft'?-1:1))}}
}

const columns={label:'日期',count:'星级饭店数',rooms:'已知客房数',visits:'入住人次',occ:'入住率（%）',avg:'平均报价（元）',n:'有效报价数',pairs:'有效店日',paired:'同日人次',amount:'消费（元）',status:'原始记录覆盖'}
const std=['visits','occ','avg','n','pairs','paired','amount']
function cell(r,k,raw=false){
  const v=r[k]
  if(v==null)return raw?'':'—'
  if(typeof v==='string')return raw?v:esc(v)
  if(raw)return ['avg','amount','occ'].includes(k)?v.toFixed(2):v
  return k==='occ'?pct(v):fmt(v,['avg','amount'].includes(k)?2:0)
}
function table(rows,keys,label,action='',save=true){
  const titles=keys.map(k=>k==='label'?label:columns[k])
  if(save)exportRows=[titles,...rows.map(r=>keys.map(k=>cell(r,k,true)))]
  if(!rows.length)return '<p class="note">当前筛选没有匹配的记录。</p>'
  const heads=titles.map((t,i)=>'<th>'+(action&&i?`<button data-sort="${keys[i]}">${t} ${state.sort===keys[i]?(state.order<0?'↓':'↑'):'↕'}</button>`:t)+'</th>').join('')
  return '<div class="scroll-table"><table><thead><tr>'+heads+'</tr></thead><tbody>'+rows.map(r=>
    '<tr>'+keys.map(k=>'<td>'+(k==='label'&&action?`<button class="hotel-name" data-${action}="${esc(r.label)}">${esc(r.label)}</button>`:cell(r,k))+'</td>').join('')+'</tr>'
  ).join('')+'</tbody></table></div>'
}
function dailyTable(rows,save=true){
  const data=rows.map(r=>({...r,status:state.page==='revenue'?r.origin:hasGuestDate(r.i)?'入住及报价':hasPriceDate(r.i)?'仅报价':'—'}))
  const keys=['label','visits','occ','avg','amount','status']
  return '<section class="panel section-gap">'+header('每日经营明细','')+
    table(data,keys,'日期','',save)+'</section>'
}
function sorted(rows){
  const k=state.sort
  return rows.sort((a,b)=>a[k]==null?Number(b[k]!=null):b[k]==null?-1:state.order*(a[k]-b[k]))
}
function rank(rows,key,attr){
  const max=Math.max(1,...rows.map(r=>r[key]))
  return '<div class="rank">'+rows.map((r,i)=>`<button class="rank-row" data-${attr}="${esc(r.label)}"><span class="rank-no">${String(i+1).padStart(2,'0')}</span><span>${esc(r.label)}</span><span class="bar"><i style="width:${100*r[key]/max}%"></i></span><strong>${fmt(r[key])}</strong></button>`).join('')+'</div>'
}
function overview(ix,regional=false){
  const report=scopeReport(ix),rows=regionalRows(ix)
  const label=province()?'市州':'区县'
  const ordered=rows.sort((a,b)=>(b.visits||0)-(a.visits||0))
  const note=group()==='all'?'入住按所属区划汇总，未定位记录仅计入上级。报价仅在全省和可定位地区展示。':'仅统计当前名录内有记录的门店，暂无记录不代表未营业。'
  const link=regional?'<button class="text-button" data-up>返回全省</button>':'<a class="text-button" href="#regional">对比明细 →</a>'
  const graph='<div class="grid">'+trend(report.daily)+'<section class="panel">'+header(label+'接待排名','入住人次 · 点击地区下钻',link)+rank(ordered,'visits','area')+'<p class="note">'+note+'</p></section></div>'
  return cards(report)+graph+(regional?'<section class="panel">'+header(label+'经营对比','点击列名排序 · '+note)+table(sorted(rows),['label','count',...std],label,'area')+'</section>':dailyTable(report.daily))
}
function structure(ix){
  const results=gradeOptions.map(label=>{
    const list=localRows('stars').filter(t=>t.grade===label)
    return {label,count:list.length,rooms:total(list,'rooms'),...aggregate(dailyFor(ix,'stars',list))}
  })
  const r=scopeReport(ix,'stars')
  return cards(r)+'<div class="grid">'+trend(r.daily)+'<section class="panel">'+header('星级饭店构成','去重名录 · 点击星级查看酒店')+
    rank(results,'count','grade')+'</section></div><section class="panel">'+header('星级经营分布','名录数量包含未匹配门店，客房数只汇总有房量记录的酒店，缺报显示为 —。')+
    table(sorted(results),['label','count','rooms',...std],'星级','grade')+'</section>'
}

function hotels(ix){
  const term=state.query.trim().toLowerCase()
  visibleHotels=scopeHotels(state.book).filter(h=>[h.name,h.id,h.company,h.alias,h.d,h.address].join(' ').toLowerCase().includes(term)).map(h=>{
    const stats=aggregate(dailyFor(ix,state.book,[h]))
    return {...stats,h,score:(stats.visits!=null?2:0)+(stats.n?1:0)}
  }).sort((a,b)=>b.score-a.score||b.visits-a.visits||b.n-a.n)
  const selected=visibleHotels.find(r=>r.h===state.hotel)||visibleHotels[0]
  const count=visibleHotels.length
  const query=`<form id="find"><input id="query" value="${esc(state.query)}" placeholder="酒店、企业、区县或编号" aria-label="搜索酒店"><button class="export">搜索</button></form>`
  const list=visibleHotels.map(({h,visits,avg},i)=>`<button data-hotel="${i}" aria-pressed="${selected.h===h}"><b>${esc(h.name)}${h.closed?'（停业）':''}</b><small>${esc(h.d)} · ${esc(h.grade||'未标星')}　${fmt(visits)} 人次 · ¥${fmt(avg,2)}</small></button>`).join('')
  const bar='<section class="panel hotel-list">'+header('门店名录 · '+count+' 家','优先展示有记录的门店')+query+'<div id="hotel-list">'+list+'</div></section>'
  if(!selected)return '<div class="grid book-grid">'+bar+'<section class="panel"><h2>未找到符合条件的酒店</h2><p class="sub">可调整名录、地区和星级，或重置筛选查看全部门店。</p></section></div>'
  const h=state.hotel=selected.h
  const rows=dailyFor(ix,state.book,[h])
  const detail='<section class="panel section-gap">'+header(esc(h.name),esc([h.city,h.d,h.grade,h.rooms?h.rooms+' 间客房':'',h.address].filter(Boolean).join(' · ')))+
    '<div class="hotel-snapshot">'+Object.entries(metrics).map(([k,m])=>'<div>'+m[0]+'<strong>'+formatMetric(selected,k)+'</strong></div>').join('')+'</div>'+
    '</section>'
  return '<div class="grid book-grid">'+bar+'<div class="hotel-main">'+detail+trend(rows)+dailyTable(rows)+'</div></div>'
}
let turnoverRows=[], turnoverCount=0
function revenueView(ix){
  const selection=[activeFilters.region,currentDistrict(),activeFilters.type,ix[0],ix.at(-1),state.group,state.tier].join('|')
  if(state.revSelection!==selection){
    state.revPage=0
    state.revHotel=null
    state.revSelection=selection
  }
  const report=revenueReport(ix,state.group,state.tier)
  const {rows,bands,excluded}=report
  turnoverCount=rows.length
  const selected=bands[state.band]
  const included=rows.filter(r=>!selected||r.band===selected.id)
  const term=state.revQuery.trim().toLowerCase()
  const registered=included.filter(r=>isRosterEntry(r.h))
  turnoverRows=registered.filter(({h})=>[h.name,h.city,h.d,h.alias,h.company].join(' ').toLowerCase().includes(term))
  const amount=turnoverRows.reduce((s,r)=>s+r.amount,0)
  const buttons=bands.map(b=>`<button class="turnover-card" data-band="${b.id}" aria-pressed="${selected===b}" style="--band:${['#088a93','#356dd4','#7857cf','#af690c'][b.id]};--value:${b.pct||0}%">
    <span>${b.name}</span><strong>${b.count} <small>家</small><em>${b.pct==null?'—':b.pct.toFixed(1)+'%'}</em></strong><i></i></button>`).join('')
  const linked=state.group==='linked'
  const prompt=Forecast.label(state.group)
  const sample='停业记录不参与分档。'
  const named=rows.filter(r=>isRosterEntry(r.h)).length
  const coverage=linked?'': ' · 名录可查 '+fmt(named)+' 家'
  const limit=40,pages=Math.max(1,Math.ceil(turnoverRows.length/limit))
  state.revPage=Math.min(state.revPage,pages-1)
  const start=state.revPage*limit
  const pager=pages===1?'':`<div class="turnover-pages"><button class="quiet" data-rev-page="0" ${start?'':'disabled'}>首页</button><button class="quiet" data-rev-page="${state.revPage-1}" ${start?'':'disabled'}>上一页</button><span>${state.revPage+1} / ${pages}</span><button class="quiet" data-rev-page="${state.revPage+1}" ${state.revPage+1===pages?'disabled':''}>下一页</button><button class="quiet" data-rev-page="${pages-1}" ${state.revPage+1===pages?'disabled':''}>末页</button></div>`
  const breakdown=`<section class="panel turnover-section"><div class="section-head"><div><h2>营业额分布 · 按住宿场所数量</h2><p class="sub">${prompt} · ${fmt(rows.length)} 家已分档${coverage} · 预测合计 ${fmt(report.full.total/1e4,2)} 万元。${sample}</p></div>
    <button class="quiet" data-band="-1" aria-pressed="${!selected}">全部档位</button></div>
    <div class="turnover-options">${buttons}</div>
    <p class="sub">按所选期间累计，默认仅计客房收入，不代表财务实收。各档含下限、不含上限。${linked?'按关联门店的价格与入住曲线计算。':'未匹配名录的部分仅计入分档汇总，列表和导出只含名录内门店。'}</p></section>`
  const headers=['住宿场所名称','市州','区县','星级','营业额分档','客房金额（元）','有效天数','入住人次','平均入住率（%）','平均最低报价（元）']
  exportRows=turnoverRows.length?[headers,...turnoverRows.map(r=>[r.h.name,r.h.city,r.h.d,r.h.grade||'',bands[r.band].name,r.amount.toFixed(2),r.pairs,r.visits,r.occ==null?'':r.occ.toFixed(2),r.avg.toFixed(2)])]:[]
  const tableRows=turnoverRows.slice(start,start+limit).map(({h,amount,pairs,visits,occ,avg,band},i)=>`<tr><td><button class="hotel-name" data-turnover="${start+i}">${esc(h.name)} ↗</button></td><td>${esc(h.city)}</td><td>${esc(h.d)}</td><td>${esc(h.grade||'—')}</td><td>${bands[band].name}</td><td><b>${fmt(amount,2)}</b></td><td>${pairs} / ${ix.length}</td><td>${fmt(visits)}</td><td>${pct(occ)}</td><td>${fmt(avg,2)}</td></tr>`).join('')
  const empty=!rows.length?'当前地区和日期没有同店同日的有效报价与入住记录。':!included.length?'这个档位暂无酒店，可切换档位或查看全部。':!registered.length?'当前档位暂无可匹配的名录门店。':'未找到符合搜索条件的酒店。'
  const list=tableRows?'<div class="scroll-table"><table><thead><tr>'+headers.map((h,i)=>'<th>'+(i===8?'平均入住率':h)+'</th>').join('')+'</tr></thead><tbody>'+tableRows+'</tbody></table></div>':'<p class="note">'+empty+'</p>'
  const query=`<form id="find"><input id="query" value="${esc(state.revQuery)}" aria-label="搜索酒店" placeholder="酒店、区县或企业"><button class="export">搜索</button></form>`
  const detail=turnoverRows.find(r=>r.h===state.revHotel)
  let single=''
  if(detail){
    const daily=revenueDaily(detail.h,ix)
    single='<section class="panel turnover-detail" id="turnoverDetail">'+header(esc(detail.h.name),detail.h.city+' · '+detail.h.d+' · '+fmt(detail.h.rooms)+' 间客房 · 区间客房金额 '+fmt(detail.amount,2)+' 元','<button class="quiet" data-close-revenue>收起明细</button>')+'</section>'+trend(daily)+dailyTable(daily,false)
  }
  return breakdown+'<section class="panel turnover-section" id="turnoverList">'+header((selected?.name||'全部档位')+' · 名录 '+fmt(turnoverRows.length)+' 家',turnoverRows.length?'名录内合计 '+fmt(amount/10000,2)+' 万元 · 点击酒店查看逐日明细':'按所选地区和时间筛选',query)+list+pager+'</section>'+single
}

function sources(){
  const coverage=[
    ['全量入住','8 月 1–19 日，15,061 个登记编码，共 5,878,385 人次。按所属区划汇总，不做跨日去重。省级未明确市州的记录不拆分到市。'],
    ['全量报价','8 月 1–31 日，43,099 个酒店 ID，其中 23,983 家有正价。全省使用全部有效报价；仅贵阳有完整区县对照，未定位报价不做地区分摊。'],
    ['已关联门店','共 69 家，64 家有同日正价与入住，合计 1,053 个有效店日、152,909 人次。星级与规上企业有重叠，不能相加。'],
    ['星级与规上','2026 年 12 月 22 日星级酒店名录 '+catalogs.stars.length+' 家，贵阳限上住宿企业 '+catalogs.firms.length+' 家。企业入住不分摊给未经确认的门店。']
  ]
  const formulas=[
    ['入住率','有房量和入住记录的样本人次 ÷（对应店日房量之和 × 2）。全量视角只采用关联门店换算。各统计周期先汇总原始人次和房量，再计算入住率；展示和导出最高为 100%。'],
    ['平均最低报价','有效最低报价合计 ÷ 有效报价条数。零价、空缺均不参与计算，不代表实际成交均价。'],
    ['住宿消费','运行总览与营业额预测按筛选条件逐店逐日计算。默认客房收入为可售房量 × 出租率 × 房价，出租率最高为 100%，不代表实收。'],
    ['营业额分档','全省规模沿用资源概览的 12,162 家酒店、11,105 家民宿和 3,173 家其他场所。三类住宿场所合并分档，3 家停业酒店不计入。已收录门店优先使用同店记录，缺项结合行政区登记客流、同档房量和报价计算；未匹配名录的部分仅计入分档汇总，不进入单店明细和导出。金额按每日最低报价 × 入住人次的一半累计，市场口径每日间夜不超过房量。各店金额只用于市场分析，不属于企业实收。关联门店按同店同日记录单独对照。'],
    ['历年接待人次','以 2026 年所选区间人次为基数，按贵州省游客人次指数折算往年同期。2021–2023 年分别为 6.44、4.92、6.36 亿人次；2024、2025 年分别增长 10.4%、8.9%。2026 年假设增速为上年一半（4.45%）。各地沿用省级增幅；历史值为模型结果，不代表官方住宿登记。<br>贵州省统计公报：'+tourismBulletins.map((url,i)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+(2021+i)+'</a>').join(' · ')],
    ['全年与情景','按 V6 的 8 月记录、星期、淡旺季及节假日系数计算覆盖期外日期；原始缺报不补零。全量汇总中，分类型接待按大屏比例分配，住宿消费预测按场所类型分别计算。承压、改善情景分别对模型人次调整 ±3%、模型报价调整 ±2%，不改变已有记录。返回大屏使用基准情景。']
  ]
  const panel=(name,rows)=>'<section class="panel"><h2>'+name+'</h2><div class="formulas">'+rows.map(([k,v])=>'<div class="formula"><b>'+k+'</b>'+v+'</div>').join('')+'</div></section>'
  return '<div class="grid equal">'+panel('2026 年 8 月 · 覆盖范围',coverage)+panel('指标与情景计算',formulas)+'</div>'
}

const books={linked:'关联门店',stars:'星级饭店',firms:'贵阳规上企业'}
function select(id,choices,value){
  $(id).replaceChildren(...Object.entries(choices).map(([v,label])=>new Option(label,v)))
  $(id).value=value
}
const choices=items=>Object.fromEntries(items.map(x=>[x,x]))
function render(){
  const page=state.page,ix=inScope(),isHotels=page==='hotels',isSource=page==='sources'
  const key=Object.keys(periods).find(k=>{const d=periods[k][1];return ix[0]===d[0]&&ix.at(-1)===d.at(-1)})
  ForecastView.unmount()
  $('export').disabled=false
  const forecast=page==='forecast'
  
  const k=group(),revenue=page==='revenue'||forecast
  if(revenue)state.scenario='base'
  if(!isHotels&&k!=='stars'||page==='structure'||forecast)state.tier=''
  if(ix.every(hasGuestDate))state.scenario='base'
  select('period',{...Object.fromEntries(Object.entries(periods).map(([k,v])=>[k,v[0]])),custom:'自定义'},key||'custom')
  $('start').value=activeFilters.startDate
  $('end').value=activeFilters.endDate
  select('city',choices(['全省',...cityNames]),activeFilters.region)
  select('county',{'':'全部区县',...choices(countyNames(activeFilters.region))},currentDistrict())
  $('county-field').hidden=province()
  select('scope',revenue?{all:'市场全量',linked:'关联门店',stars:'星级饭店'}:isHotels?books:groups,k)
  $('scope-field').hidden=page==='structure'
  $('type-field').hidden=!revenue&&!['overview','regional'].includes(page)&&k!=='all'
  select('type',choices(Object.keys(typeFactors)),activeFilters.type)
  $('tier-field').hidden=forecast||!isHotels&&k!=='stars'||page==='structure'
  select('tier',{'':'全部星级',...choices(gradeOptions)},state.tier)
  select('scenario',Object.fromEntries(Object.entries(scenarios).map(([key,r])=>[key,r[0]])),state.scenario)
  $('scenario-field').hidden=revenue||ix.every(hasGuestDate)
  document.querySelector('.filters').hidden=isSource
  $('data-tag').hidden=isSource
  $('data-tag').textContent=rangeLabel(ix)+(state.scenario==='base'?'':' · '+scenarios[state.scenario][0])+(k==='all'&&activeFilters.type!=='全部类型'?' · 分类型':'')
  $('backScreen').href=Forecast.link('../index.html',supportedGroups.includes(k)?k:state.group)
  $('backScreen').title='保留日期、地区、住宿类型与大屏支持的统计范围，按基准情景返回'
  $('crumb').textContent=pages[page][0]
  $('area').textContent=isSource?'贵州省':areaName()
  $('hero-period').textContent=isSource?'2026 年 8 月':activeFilters.startDate+' 至 '+activeFilters.endDate
  $('page-title').textContent=pages[page][1]
  $('hero-description').textContent=revenue?'按所选期间累计住宿营业额，点击档位查看酒店和逐日经营走势':pages[page][2]
  document.querySelectorAll('[data-nav]').forEach(a=>{
    if(a.dataset.nav===page)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  exportRows=[]
  const scroll=$('hotel-list')?.scrollTop||0
  if(forecast){
    $('data-tag').textContent=Forecast.label(k)+' · '+selectedPeriod(ix).label+'预测'
    $('hero-period').textContent=activeFilters.startDate+' 至 '+activeFilters.endDate
    $('hero-description').textContent=pages[page][2]
    $('hero-label').textContent='参与预测门店'
    $('export').hidden=false
    $('export').textContent='↓ 导出预测明细'
    $('view').replaceChildren($('forecast-template').content.cloneNode(true))
    ForecastView.mount(k,state.band)
    return
  }
  $('view').innerHTML=isSource?sources():revenue?revenueView(ix):isHotels?hotels(ix):page==='structure'?structure(ix):overview(ix,page==='regional')
  if($('hotel-list'))$('hotel-list').scrollTop=scroll
  const stats=revenue?[turnoverCount,'已分档场所']:isSource?[9,'覆盖市州']:isHotels?[visibleHotels.length,'筛选门店']:k==='stars'?[scopeHotels('stars').length,'星级饭店']:k==='linked'?[scopeHotels('linked').length,'关联门店']:province()?[9,'覆盖市州']:currentDistrict()?[1,'所选区县']:[regionNames().length,'下辖区县']
  $('hero-count').textContent=fmt(stats[0])
  $('hero-label').textContent=stats[1]
  $('export').hidden=!exportRows.length
  $('export').textContent=isHotels?'↓ 导出单店明细':'↓ 导出明细'
  drawTrend()
}
function navigate(){
  const [key,band]=location.hash.slice(1).split('/')
  if(key==='revenue'||key==='forecast'){
    state.revPage=0
    state.band=/^[0-3]$/.test(band)?Number(band):-1
    state.revQuery=''
    state.revHotel=null
  }
  state.page=Object.hasOwn(pages,key)?key:'overview'
  if(state.page==='hotels'&&state.group==='stars'&&!state.tier)state.book='stars'
  render()
  window.scrollTo(0,0)
}
$('period').onchange=e=>{
  const selected=periods[e.target.value]
  if(!selected){$('start').focus();return}
  activeFilters.startDate=calendar[selected[1][0]]
  activeFilters.endDate=calendar[selected[1].at(-1)]
  render()
}
for(const id of ['start','end'])$(id).onchange=()=>{
  const date=$(id).value
  if(!calendar.includes(date))return render()
  activeFilters[id+'Date']=date
  if(activeFilters.startDate>activeFilters.endDate)activeFilters[id==='start'?'endDate':'startDate']=date
  render()
}
$('city').onchange=e=>{activeFilters.region=e.target.value;activeFilters.county='';render()}
$('county').onchange=e=>{activeFilters.county=e.target.value;render()}
$('scope').onchange=e=>{state[state.page==='hotels'?'book':'group']=e.target.value;state.tier='';state.query='';state.hotel=null;render()}
$('type').onchange=e=>{activeFilters.type=e.target.value;render()}
$('tier').onchange=e=>{state.tier=e.target.value;render()}
$('scenario').onchange=e=>{state.scenario=e.target.value;render()}
$('reset').onclick=()=>{
  Object.assign(activeFilters,{region:'全省',county:'',type:'全部类型',startDate:calendar[0],endDate:calendar.at(-1)})
  if(state.page==='forecast'){
    Forecast.overrides.clear()
    Object.assign(Forecast.params,Forecast.defaults)
    history.replaceState(null,'','#forecast')
  }
  if(state.page==='revenue'&&state.band!==-1){location.hash='revenue'}
  Object.assign(state,{band:-1,revHotel:null,revQuery:'',tier:'',query:'',hotel:null,group:'all',book:'linked',scenario:'base',metric:'visits',sort:'visits',order:-1})
  render()
}

$('view').onclick=e=>{
  if(state.page==='forecast'){
    const match=location.hash.match(/^#forecast\/([0-3])$/)
    state.band=match?Number(match[1]):-1
    return
  }
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.revPage!==undefined){
    state.revPage=Number(d.revPage)
    state.revHotel=null
    render()
    $('turnoverList').scrollIntoView({block:'start'})
    return
  }
  if(d.band!==undefined){
    const target=+d.band<0?'#revenue':'#revenue/'+d.band
    if(location.hash===target)navigate()
    else location.hash=target
    return
  }
  if(d.turnover!==undefined||b.hasAttribute('data-close-revenue')){
    const list=$('view').querySelector('.scroll-table')
    const position=list?.scrollTop||0
    state.revHotel=turnoverRows[+d.turnover]?.h||null
    render()
    const current=$('view').querySelector('.scroll-table')
    if(current)current.scrollTop=position
    $(state.revHotel?'turnoverDetail':'turnoverList')?.scrollIntoView({block:'start'})
    return
  }
  if(d.metric){
    state.metric=d.metric
    document.querySelectorAll('[data-metric]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
    $('tooltip').hidden=true
    return drawTrend()
  }
  if(d.area){
    if(province()){activeFilters.region=d.area;activeFilters.county=''}
    else activeFilters.county=d.area
  }else if(b.hasAttribute('data-up')){activeFilters.region='全省';activeFilters.county=''}
  else if(d.sort){state.order=d.sort===state.sort?-state.order:-1;state.sort=d.sort}
  else if(d.grade){state.book='stars';state.tier=d.grade;state.query='';location.hash='hotels';return}
  else if(d.hotel!==undefined){state.hotel=visibleHotels[+d.hotel].h}
  else return
  render()
}
$('view').onsubmit=e=>{
  if(state.page==='forecast')return
  e.preventDefault()
  if(state.page==='revenue'){
    state.revPage=0
    state.revQuery=$('query').value
    state.revHotel=null
    return render()
  }
  state.query=$('query').value
  state.hotel=null
  render()
}
$('export').onclick=()=>{
  if(state.page==='forecast')return $('download').click()
  const single=state.page==='hotels'
  const name=single?state.hotel.name:pages[state.page][0]
  const extra=['日期范围','区域','统计范围','情景','住宿类型','星级筛选','明细对象']
  const meta=[activeFilters.startDate+' 至 '+activeFilters.endDate,areaName(),groups[group()]||books[group()],scenarios[state.scenario][0],['overview','regional','revenue'].includes(state.page)?activeFilters.type:'不适用',state.tier||'不限',name]
  if(state.page==='revenue'){
    meta[2]=state.group==='stars'?'星级饭店':state.group==='linked'?'关联门店':'市场全量'
    meta[3]='营业额预测 · 非财务实收'
    meta[4]=activeFilters.type
    meta[6]=revenueBands[state.band]?.name||'全部档位'
  }
  const safe=x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
  const csv=exportRows.map((row,i)=>[...(i?meta:extra),...row].map(safe).join(',')).join('\r\n')
  downloadCsv('\ufeff'+csv,areaName()+'_'+name.replace(/[\\/:*?"<>|]/g,'_')+'_'+activeFilters.startDate+'_'+activeFilters.endDate+'.csv')
}
$('method').onclick=()=>state.page==='forecast'&&$('help')?$('help').click():$('dialog').showModal()
$('close-dialog').onclick=$('open-sources').onclick=()=>$('dialog').close()
window.addEventListener('hashchange',navigate)
new ResizeObserver(()=>{drawHero();drawTrend()}).observe(document.querySelector('.workspace'))
navigate()
