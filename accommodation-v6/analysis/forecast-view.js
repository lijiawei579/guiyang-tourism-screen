const ForecastView=(()=>{
let dispose=()=>{}
function mount(group,initialBand){
  dispose()
  const root=document.getElementById('projection')
  const el=id=>root.querySelector('#'+id),put=(id,html)=>el(id).innerHTML=html
  const market=()=>group!=='linked'
  const period=selectedPeriod(),annual=period.label==='全年'
  const periodName=period.label
  const p=Forecast.params
  root.querySelector('.list .title h2').textContent=periodName+'营业额分布'
  root.querySelectorAll('thead th').forEach(th=>th.textContent=th.textContent.replace('全年',periodName).replace('年均','平均'))
  const note=root.querySelector('.note')
  if(!annual)note.textContent='分档按所选日期累计营业额计算，不能用于判断全年是否达限。'
const esc=escapeText,fmt=(x,k=2)=>x==null?'—':x.toLocaleString('zh-CN',{minimumFractionDigits:k,maximumFractionDigits:k})
const wan=x=>fmt(x/1e4)+' 万',pct=x=>fmt(100*x,1)+'%'
const metric=(name,value,unit,note)=>`<article><span>${name}</span><b>${value}<em>${unit}</em></b><p>${note}</p></article>`
const opt=(v,t)=>`<option value="${esc(v)}">${esc(t)}</option>`
const table=(columns,rows)=>`<div class="scroll"><table><thead><tr>${columns.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(a=>`<tr>${a.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
let result,filtered,band=initialBand,page=0,month=7
const size=12
function refresh(){
  result=Forecast.current(group)
  document.getElementById('backScreen').href=Forecast.link('../index.html',group)+'#forecast'
  const n=result.rows.length
  document.getElementById('hero-count').textContent=countFmt(n)
  if(!n){
    root.innerHTML='<div class="card">当前地区与统计范围暂无可预测的门店，请切换地区或统计范围。</div>'
    document.getElementById('export').hidden=true
    return
  }
  const {rows,full:f}=result,unit=f.total>=1e8?1e8:1e4,label=unit===1e8?'亿元':'万元'
  const custom=rows.filter(r=>Forecast.overrides.has(Forecast.key(r.h))).length
  el('coverage').textContent=Forecast.label(group)+' · '+(market()?`名录可查 ${countFmt(rows.filter(r=>isRosterEntry(r.h)).length)} 家 · `:'')+
    `入住记录 8月1–19日 · 报价 8月1–31日 · 同日匹配 ${countFmt(f.pairs)} 个店日`+(custom?' · 已调整 '+custom+' 家':'')
  put('stats',metric(periodName+'营业额预测',fmt(f.total/unit),label,`客房收入占比 ${p.share}%`)+
    metric('审慎情景',fmt(f.low/unit),label,'出租率 −10% · 成交价 −5%')+
    metric('乐观情景',fmt(f.high/unit),label,'出租率 +10% · 成交价 +5%')+
    metric('营业额 ≥ 200 万元',countFmt(result.bands[2].count+result.bands[3].count),'家',`共 ${countFmt(rows.length)} 家 · 平均出租率 ${pct(f.sold/f.capacity)}`))
  plot()
  showBands()
}
function plot(){
  const data=result.monthly.map((m,i)=>({...m,label:(i+1)+'月'})).filter(m=>m.capacity),max=Math.max(...data.map(m=>m.high))||1
  const div=max>=1e8?1e8:1e4
  el('unit').textContent=div===1e8?'亿元':'万元'
  const canvas=el('plot'),w=Math.max(258,canvas.clientWidth),h=Math.max(200,canvas.clientHeight)
  const step=(w-48)/data.length,x=i=>42+step*(i+.5),y=v=>h-29-v/max*(h-45)
  const points=k=>data.map((m,i)=>[x(i),y(m[k])].join(','))
  put('plot',`<svg aria-label="各月营业额及上下行情景" viewBox="0 0 ${w} ${h}" fill="none" font-size="12">
    ${[0,.25,.5,.75,1].map(t=>`<path d="M42 ${y(t*max)} H${w-4}" stroke="#dae7e7" stroke-dasharray="3 3"/><text x="36" y="${y(t*max)+4}" fill="#557480" text-anchor="end">${fmt(max*t/div,max/div<10?2:max/div<100?1:0)}</text>`).join('')}
    <polygon fill="#c6ede3" points="${points('high').concat(points('low').reverse()).join(' ')}"/>
    <polyline stroke="#007e70" stroke-width="3" points="${points('total').join(' ')}"/>
    <line id="guide" stroke="#236276" stroke-dasharray="3 4" y1="6" y2="${h-27}"/>
    ${data.map((m,i)=>`<circle cx="${x(i)}" cy="${y(m.total)}" r="4" stroke="#007e70" stroke-width="2" fill="white"/><text x="${x(i)}" y="${h-7}" fill="#3c6173" text-anchor="middle">${m.label}</text>`).join('')}
    </svg>${data.map((m,i)=>`<button aria-label="${m.label}" style="left:${x(i)-step/2}px;width:${step}px"></button>`).join('')}`)
  function focus(i){
    month=i
    for(const k of ['x1','x2'])el('guide').setAttribute(k,x(i))
    const m=data[i]
    put('readout',`<b>${m.label}</b><span>营业额 <b>${wan(m.total)}</b></span><span>出租率 ${pct(m.sold/m.capacity)}</span><span>区间 ${fmt(m.low/1e4,1)} – ${fmt(m.high/1e4,1)} 万</span>`)
  }
  canvas.querySelectorAll('button').forEach((b,i)=>b.onfocus=b.onmouseenter=b.onclick=()=>focus(i))
  focus(Math.min(month,data.length-1))
}
function showBands(){
  const hash='#forecast'+(band<0?'':'/'+band)
  if(location.hash!==hash)history.replaceState(null,'',hash)
  put('bands',result.bands.map(b=>`<button aria-pressed="${band===b.id}" data-band="${b.id}"><strong>${fmt(b.pct,1)}%</strong>${b.name}<span>${countFmt(b.count)} 家</span><i><u style="width:${b.pct}%;background:${['#449a8a','#448bb2','#426580','#c9933c'][b.id]}"></u></i></button>`).join(''))
  filter()
}
function filter(){
  const q=el('search').value.toLowerCase().trim(),sort=el('sort').value
  filtered=result.rows.filter(r=>isRosterEntry(r.h)&&(band<0||r.band===band)&&[r.h.name,r.h.d,r.h.city].join(' ').toLowerCase().includes(q))
  filtered.sort((a,b)=>(sort==='gap'?Math.abs(a.total-2e6)-Math.abs(b.total-2e6):sort==='days'?b.pairs-a.pairs:0)||b.total-a.total)
  page=0
  list()
}
function list(){
  const n=filtered.length,last=Math.max(0,Math.ceil(n/size)-1)
  document.getElementById('export').disabled=!n
  el('count').textContent=(band<0?'全部档位':revenueBands[band].name)+' · 名录 '+countFmt(n)+' 家'
  put('rows',filtered.slice(page*size,page*size+size).map((r,i)=>`<tr><td><button class="link" style="text-align:left" data-row="${i}">${esc(r.h.name)}</button><small>${esc(r.h.city)} · ${esc(r.h.d)} · ${marketTypes[marketType(r.h)]}${Object.keys(r.custom).length?' · 已调整':''}</small></td>
    <td>${r.pairs} 天</td><td>${r.rooms}</td><td>${pct(r.occ)}</td><td>${fmt(r.adr)}</td><td>${wan(r.room)}</td><td><b>${wan(r.total)}</b></td><td>${r.total>=2e6?'已达到':wan(2e6-r.total)}</td><td><button class="link" data-row="${i}">详情 ›</button></td></tr>`).join('')||'<tr><td colspan="9">当前条件下暂无匹配的名录门店，请调整档位或关键词。</td></tr>')
  put('pages',`<button id="prev" ${page?'':'disabled'}>上一页</button>${page+1} / ${last+1}<button id="next" ${page<last?'':'disabled'}>下一页</button>`)
  el('prev').onclick=()=>{page--;list()}
  el('next').onclick=()=>{page++;list()}
  el('rows').parentElement.parentElement.scrollTop=0
}
function open(title,html){
  el('heading').textContent=title
  put('content',html)
  if(!el('modal').open)el('modal').showModal()
  el('modal').scrollTop=0
}
function detail(h){
  const r=Forecast.detail(h,p),c=r.custom,goal=r.adr?2e6*p.share/100/r.adr/r.capacity:null
  const required=goal==null?'无法计算':goal>1?'满房仍不足':pct(goal)
  open(h.name,`<p>${esc(h.city)} · ${esc(h.d)} · ${r.rooms} 间 · ${r.pairs} 天有同日报价及入住记录 · ${market()?'市场模型':'贵阳匹配样本'} · ${period.span}</p>
  <div class="mini">${metric(periodName+'营业额',fmt(r.total/1e4),'万元',revenueBands[r.band].name)+metric('平均成交价',fmt(r.adr),'元','按售出间夜加权')+metric('平均出租率',pct(r.occ),'','达到 200 万需 '+required)+metric('客房收入',fmt(r.room/1e4),'万元','占营业额 '+p.share+'%')}</div>
  <p>营业额 = 每日可售房量 × 出租率 × 成交房价 ÷ 客房收入占比，逐日累加。所选期间情景：${wan(r.low)} 至 ${wan(r.high)}。${r.capped?'所选期间有 '+r.capped+' 天按房量上限计入。':''}</p>
  <h3>单店参数</h3><p>留空沿用逐日曲线。填写后以固定值覆盖全年对应参数，同时更新汇总；点击「还原单店」可撤销。</p>
  <form class="adjust" id="custom">
  <label>可售房间<input type="number" id="rooms" min="1" max="20000" value="${c.rooms??''}" placeholder="${h.rooms}"></label>
  <label>出租率 %<input type="number" id="rate" min="0" max="100" step="0.01" value="${c.rate??''}"></label>
  <label>成交价 ¥<input type="number" id="adr" min=".01" max="100000" step=".01" value="${c.adr??''}"></label>
  <button class="primary" style="width:auto;margin:0">应用</button><button type="button" id="clear">还原单店</button></form>
  <div class="tools"><h2>经营明细</h2><select id="detailMonth" aria-label="查看月份">${opt('','按月汇总')+r.monthly.map((m,i)=>m.capacity?opt(i,(i+1)+'月逐日'):'').join('')}</select><button id="daily">导出所选期间逐日表 ↓</button></div>
  <div id="breakdown"></div><p>原始字段缺失显示「—」。出租率按人次折算时，超出容量的日期标为「封顶」。</p>`)
  const rebuild=()=>{refresh();detail(h)}
  el('custom').onsubmit=e=>{
    e.preventDefault()
    const v={}
    for(const k of ['rooms','rate','adr'])if(el(k).value!=='')v[k]=+el(k).value
    if(Object.keys(v).length)Forecast.overrides.set(Forecast.key(h),v)
    else Forecast.overrides.delete(Forecast.key(h))
    rebuild()
  }
  el('clear').onclick=()=>{Forecast.overrides.delete(Forecast.key(h));rebuild()}
  el('detailMonth').onchange=()=>{
    const v=el('detailMonth').value
    put('breakdown',v===''?table(['月份','匹配天数','出租率','成交价（元）','审慎（万）','基准（万）','乐观（万）'],r.monthly.map((m,i)=>[i+1+'月',m.pairs,pct(m.sold/m.capacity),fmt(m.sold?m.room/m.sold:null),fmt(m.low/1e4),fmt(m.total/1e4),fmt(m.high/1e4)]).filter((_,i)=>r.monthly[i].capacity)):
      table(['日期','原始报价','原始人次','成交价','出租率','售出间夜','营业额（元）'],r.days.filter(d=>Number(d.date.slice(5,7))===+v+1).map(d=>[d.date,fmt(d.rawPrice),fmt(d.rawGuests,0),fmt(d.adr),pct(d.occupied)+(d.over?' · 封顶':''),fmt(d.sold),fmt(d.total)])))
  }
  el('detailMonth').onchange()
  el('daily').onclick=()=>csv('单店逐日预测',['酒店','日期','原始报价','原始人次','可售房量','成交价','出租率','间夜','客房收入','营业额预测','客房占比%','容量封顶'],r.days.map(d=>[h.name,d.date,d.rawPrice,d.rawGuests,r.rooms,d.adr.toFixed(2),pct(d.occupied),d.sold.toFixed(2),d.room.toFixed(2),d.total.toFixed(2),p.share,d.over?'是':'否']))
}
function csv(name,columns,rows){
  const encode=x=>'"'+String(x??'').replace(/^\s*[=+@\u002d]/,"'$&").replaceAll('"','""')+'"'
  const data=[['统计期间','范围',...columns],...rows.map(r=>[activeFilters.startDate+' 至 '+activeFilters.endDate,Forecast.label(group)+(market()?' · 市场模型':' · 贵阳匹配样本'),...r])].map(row=>row.map(encode).join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}))
  a.download=activeFilters.startDate+'_'+activeFilters.endDate+'_'+name+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
el('download').onclick=()=>csv('住宿营业额预测',['市州','区县','名称','住宿类型','匹配天数','房量','预测出租率','成交价','客房收入元','审慎元','基准元','乐观元','营业额档位','距200万元差额（元）','客房占比%','成交价系数%','每间人数','固定出租率%','固定成交价元','身份'],filtered.map(r=>[r.h.city,r.h.d,r.h.name,marketTypes[marketType(r.h)],r.pairs,r.rooms,pct(r.occ),r.adr?.toFixed(2),r.room.toFixed(2),r.low.toFixed(2),r.total.toFixed(2),r.high.toFixed(2),revenueBands[r.band].name,Math.max(0,2e6-r.total).toFixed(2),p.share,p.factor,p.people,r.custom.rate,r.custom.adr,'名录']))
el('bands').onclick=e=>{
  const b=e.target.closest('button')
  if(b){band=band===+b.dataset.band?-1:+b.dataset.band;showBands()}
}
el('all').onclick=()=>{band=-1;showBands()}
el('rows').onclick=e=>{
  const b=e.target.closest('button')
  if(b)detail(filtered[page*size+Number(b.dataset.row)].h)
}
el('search').oninput=filter
el('sort').onchange=filter
el('close').onclick=()=>el('modal').close()
el('help').onclick=()=>open('数据与口径',`
<h3>贵阳匹配样本</h3><p>取 2026 年 8 月有同日最低正报价、入住人数及有效房量的 64 家住宿场所，含民宿等业态。入住记录覆盖 1–19 日，报价覆盖 1–31 日。未采集的日期按本店记录、淡旺季、周末及节假日曲线补齐。全年假设每天均可售。缺少已结算营业额，全年为经营预测，不能视为实收。</p>
<h3>全省市场模型</h3><p>全省包含酒店 12,162 家、民宿 11,105 家、客栈及其他住宿场所 3,173 家，剔除 3 家停业酒店。可按日期、地区和住宿类型筛选。未匹配名录的部分仅计入汇总，列表和导出只含名录内门店。房量与价格缺失时参考同类酒店，未匹配的入住需求按地区客流及房量分配。两种范围有重叠，不能相加。全省结果适合观察分布，不宜用于认定单店经营状况。</p>
<h3>从房价到收入</h3><p>出租率 = 入住人次 ÷ 每间人数 ÷ 可售房间，上限 100%。登记人次无法直接反映续住间夜。成交价按最低报价乘以价格系数计算。客房收入 = 售出间夜 × 成交价。默认客房收入占比为 100%；单店固定值优先于通用参数。</p>
<h3>如何读结果</h3><p>审慎与乐观情景分别将每日出租率相对下调、上调 10%，同时将房价下调、上调 5%，不是统计置信区间。达到 200 万所需出租率按当前加权成交价计算。档位含下限、不含上限。地区筛选影响全页；档位与搜索仅筛选名录和导出。金额单位为人民币。</p>`)
refresh()
if(!el('plot'))return
const observer=new ResizeObserver(plot)
observer.observe(el('plot'))
dispose=()=>observer.disconnect()
}
return {mount,unmount:()=>dispose()}
})()
