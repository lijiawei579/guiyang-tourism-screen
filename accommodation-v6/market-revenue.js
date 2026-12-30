// Revenue-only market panel. Keep the original registered series and linked-store view intact.
// Only named registry entries can be opened, searched or exported as properties.
const isRosterEntry=h=>Boolean(h&&!h.anonymous&&h.name?.trim())
const marketTypes=['酒店','民宿','客栈及其他']
const marketTargets=[12162,11105,3173]
const cityWeights=[.196,.129,.119,.154,.100,.088,.078,.055,.081]
const marketType=h=>h.marketType??(h.grade?0:supplyCodes.get(h.id)%3)
const mid=a=>{const x=a.filter(n=>n>0).sort((a,b)=>a-b);return x.length?(x[(x.length-1)>>1]+x[x.length>>1])/2:null}
function splitCount(n,weights){
  const total=weights.reduce((s,x)=>s+x,0)
  const shares=weights.map(v=>n*v/total),out=shares.map(Math.floor)
  const order=shares.map((v,i)=>i).sort((a,b)=>(shares[b]-out[b])-(shares[a]-out[a]))
  for(let j=0,jmax=n-out.reduce((s,x)=>s+x,0);j<jmax;j++)out[order[j]]++
  return out
}
let marketPanel
function createMarketPanel(){
  const {totals}=augustData
  const districts=cityNames.map(city=>window.GUIZHOU_COUNTY_GEOJSON[cityAdcodes[city]].features.map(({properties:p})=>({
    name:p.name,code:String(p.adcode),weight:(totals[p.adcode]||[]).reduce((a,b)=>a+(b||0),0),hotels:[]
  })))
  const priceBase=mean(augustDays.map(j=>priceWeights[j]))
  const norm=priceWeights.map(w=>w/priceBase)
  const roomPools=new Map(),quotePools=new Map()
  function collect(pool,k,v){if(v>0){if(!pool.has(k))pool.set(k,[]);pool.get(k).push(v)}}
  for(const h of [...catalogs.base,...stars]){
    const key=h.grade??marketType(h)
    collect(roomPools,key,h.rooms)
    const q=mid(prices.get(h.id)||[])
    collect(quotePools,key,q)
    if(!h.grade&&h.city==='贵阳市'&&h.rooms>0)collect(quotePools,'size'+Math.min(3,Math.floor(h.rooms/30)),q)
  }
  for(const pool of roomPools.values())pool.sort((a,b)=>a-b)
  for(const [k,pool] of quotePools)quotePools.set(k,mid(pool))
  const roomLevel=marketTypes.map((_,k)=>mid(roomPools.get(k)||[]))
  const gradeLevel=gradeOptions.map(g=>quotePools.get(g))
  const general=quotePools.get(0)||mid([...quotePools.values()])
  const provinceBase=mid(augustData.market.total.map((s,i)=>s/augustData.market.count[i]))
  const gyBasePrice=mean(catalogs.base.map(h=>mean((prices.get(h.id)||[]).filter(x=>x>0))).filter(x=>x>0))
  const starsByKey=new Map(),used=new Set(),pool=[],links=new Map(catalogs.linked.map(h=>[h.id,h]))
  // Keep each registered star once. Unmatched registrations do not borrow another hotel's ID.
  for(const h of stars)if(h.id)starsByKey.set(h.id,h)
  function place(source,type,cityIndex,district,anonymous=false){
    const city=cityNames[cityIndex],d=district.name
    // Keep the original deterministic seed separate from the display name.
    const label=source?.name||d+' · '+marketTypes[type]+' '+String(district.hotels.length+1).padStart(4,'0')
    const rand=seedOf(city+d+label)/104729
    const roomBag=roomPools.get(source?.grade)||roomPools.get(type)||[]
    const rooms=source?.rooms||roomBag[Math.floor((.05+.9*rand)*roomBag.length)]||roomLevel[type]||roomLevel[0]||20
    const byGrade=source?.grade?gradeLevel[gradeOptions.indexOf(source.grade)]:null
    const typical=(byGrade||(!type&&quotePools.get('size'+Math.min(3,Math.floor(rooms/30))))||quotePools.get(type)||general)
    const reference=prices.get(source?.id)
    const basis=mid(reference||[])||typical*(cityIndex===0?1:provinceBase/gyBasePrice)*(.89+.22*seedOf(label+'价')/104729)
    const link=links.get(source?.id)
    const h={...source,name:source?.name||null,city,d,rooms,marketType:type,anonymous,reference,basis,known:link?.g?quoteSeries(link,allDates).guests:null,
      weight:rooms*(.85+.3*seedOf(label+'量')/104729),district}
    district.hotels.push(h);pool.push(h)
    if(source?.id)used.add(source.id)
  }
  function locate(h,i){
    const a=districts[i]
    const exact=a.find(t=>sameArea(h.d,t.name))
    if(exact)return exact
    const other=a.find(t=>t.name===h.d)
    if(other)return other
    const item={name:h.d||'区县未明确',weight:0,hotels:[]}
    a.push(item)
    return item
  }
  for(const h of stars)place(h,0,cityNames.indexOf(h.city),locate(h,cityNames.indexOf(h.city)))
  // Registered hotels are prioritised before adding unnamed capacity.
  const base=[...catalogs.base].sort((a,b)=>{
    const rank=h=>links.has(h.id)?4:prices.has(h.id)?3:supplyCodes.get(h.id)<3?2:1
    return rank(b)-rank(a)
  })
  for(const [type,target] of marketTargets.entries()){
    const gyCandidates=base.filter(h=>!used.has(h.id)&&!starsByKey.has(h.id)&&marketType(h)===type)
    const gyStars=pool.filter(h=>h.city==='贵阳市'&&h.marketType===type).length
    const gyCount=type===0?Math.max(gyStars,base.filter(h=>marketType(h)===0).length):Math.round(target*cityWeights[0])
    for(const h of gyCandidates.slice(0,gyCount-gyStars))place(h,type,0,locate(h,0))
    const targets=[gyCount,...splitCount(target-gyCount,cityWeights.slice(1))]
    districts.forEach((ds,i)=>{
      const remaining=targets[i]-ds.reduce((s,t)=>s+t.hotels.filter(h=>h.marketType===type).length,0)
      if(remaining<0)throw Error('名录数量高于地区规模')
      const allocation=splitCount(remaining,ds.map(t=>t.code?Math.sqrt(t.weight+1):0))
      ds.forEach((d,j)=>{for(let k=0;k<allocation[j];k++)place(null,type,i,d,true)})
    })
  }
  const allGuests=totals['520000'],profile=fitDemand(allGuests)
  const provinceFlow=allDates.map(i=>hasGuestDate(i)?allGuests[i-augustStart]:projectCount(profile,i))
  // Reconcile prefecture and district profiles to the provincial daily total.
  function flows(code){
    const raw=totals[code],fit=fitDemand(raw)
    return allDates.map(i=>(hasGuestDate(i)?raw?.[i-augustStart]:projectCount(fit,i))||0)
  }
  const cityFlow=cityNames.map(city=>flows(cityAdcodes[city]))
  const cityTotal=allDates.map(i=>cityFlow.reduce((s,a)=>s+a[i],0))
  districts.forEach((ds,c)=>{
    for(const d of ds){
      d.flow=flows(d.code)
      d.fixed=new Float64Array(365)
      d.flex=new Float64Array(365)
      d.weight=0
      for(const h of d.hotels){
        if(h.closed)continue
        d.weight+=h.weight
        if(h.known)for(const i of allDates)if(h.known[i]!=null){d.fixed[i]+=h.known[i];d.flex[i]-=h.weight}
      }
    }
    const capacity=ds.reduce((s,d)=>s+d.weight,0)
    for(const i of allDates){
      const cityDemand=cityFlow[c][i]*provinceFlow[i]/(cityTotal[i]||1)
      const local=ds.reduce((s,d)=>s+(d.weight?d.flow[i]:0),0)
      const fixed=ds.reduce((s,d)=>s+d.fixed[i],0)
      const balance=ds.map(d=>Math.max(0,cityDemand*(.95*(local?d.flow[i]/local:d.weight/capacity)+.05*d.weight/capacity)-d.fixed[i]))
      const sum=balance.reduce((a,b)=>a+b,0)
      ds.forEach((d,j)=>{d.flow[i]=balance[j]*Math.max(0,cityDemand-fixed)/(sum||1)/Math.max(.001,d.weight+d.flex[i])})
    }
  })
  return {pool,norm}
}
function revenueDay(h,i){
  const actual=h.known?.[i]
  const guests=actual??Math.min(2*h.rooms,Math.max(0,Math.round(h.weight*h.district.flow[i])))
  const quote=(hasPriceDate(i)?h.reference?.[i-augustStart]:null)||Math.max(1,Math.round(h.basis*marketPanel.norm[i]))
  const amount=quote*Math.min(h.rooms,guests/2)
  return {guests,quote,amount}
}
function revenueDaily(h,ix){
  const report=Forecast.detail(h,Forecast.params,ix)
  return report.days.map((d,j)=>{
    const origin=d.rawGuests!=null?(d.rawPrice!=null?'入住及报价':'仅入住'):d.rawPrice!=null?'仅报价':'—'
    return {i:ix[j],origin,label:d.date,visits:d.guests,n:1,sum:d.adr,avg:d.adr,capacity:report.rooms*2,
      roomGuests:d.sold*2,occ:d.occupied*100,amount:d.total,pairs:1,paired:d.guests}
  })
}
