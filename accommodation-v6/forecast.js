// The forecast reads V6 inputs but keeps its own parameters and report.
const Forecast=(()=>{
  const paired=catalogs.linked.filter(h=>h.rooms && !starById.get(h.id)?.closed &&
    observedDays.some((i,j)=>prices.get(h.id)?.[j]>0 && Number.isFinite(h.g?.[j])))
  const monthIndex=calendar.map(s=>Number(s.slice(5,7))-1)
  const overrides=new Map()
  function population(scope,type='全部类型'){
    if(scope==='linked')return paired.filter(h=>type==='全部类型'||marketTypes[marketType(h)]===type)
    marketPanel??=createMarketPanel()
    return marketPanel.pool.filter(h=>!h.closed && ((scope!=='stars'||!!h.grade)&&(type==='全部类型'||h.marketType===marketTypes.indexOf(type))))
  }
  const empty=()=>({low:0,total:0,high:0,room:0,sold:0,capacity:0,pairs:0,capped:0})
  const months=()=>Array.from({length:12},empty)
  const key=h=>String(h.id||[h.city,h.d,h.name].join('|'))
  function calculate(h,p,monthly,ix,detail=false,daily=null){
    const custom=overrides.get(key(h))||{}
    const rooms=custom.rooms??h.rooms
    const data=prices.get(h.id), isLocal=h.marketType==null
    const model=isLocal?modelFor(h):null
    const year=empty(),days=[]
    let visits=0,sum=0
    for(const i of ix){
      const j=i-augustStart, rawPrice=hasPriceDate(i)&&data?.[j]>0?data[j]:null
      const rawGuests=hasGuestDate(i)?h.g?.[j]??null:null
      const local=isLocal?null:revenueDay(h,i)
      const price=rawPrice??(local?.quote??Math.max(1,Math.round(model.price[weekday(i)]*priceWeights[i])))
      const guests=rawGuests??(local?.guests??projectCount(model.guest,i))
      const rate=custom.rate!=null?custom.rate/100:guests/(p.people*rooms)
      const occupied=Math.min(1,rate)
      const adr=custom.adr??price*p.factor/100
      const sold=rooms*occupied,room=sold*adr,total=room*100/p.share
      const low=total*.9*.95,high=Math.min(1,occupied*1.1)*rooms*adr*1.05*100/p.share
      const pair=Number(rawGuests!=null&&rawPrice!=null),over=Number(rate>1)
      const m=monthly[monthIndex[i]]
      visits+=guests
      sum+=adr
      if(daily){
        const day=daily[i]
        day.amount+=total
        day.room+=room
        day.sold+=sold
        day.guests+=guests
        day.capacity+=rooms
        day.sum+=adr
      }
      for(const bucket of [m,year]){
        bucket.low+=low;bucket.total+=total;bucket.high+=high
        bucket.sold+=sold;bucket.capacity+=rooms;bucket.room+=room
        bucket.pairs+=pair;bucket.capped+=over
      }
      if(detail)days.push({date:calendar[i],rawGuests,rawPrice,price,guests,adr,occupied,sold,room,total,over})
    }
    return {...year,h,rooms,visits,avg:sum/ix.length,band:revenueBandFor(year.total),days,custom,adr:year.sold?year.room/year.sold:null,occ:year.sold/year.capacity}
  }
  function report(hotels,p,ix){
    const monthly=months()
    const daily=[]
    for(const i of ix)daily[i]={amount:0,room:0,sold:0,guests:0,capacity:0,sum:0}
    const rows=hotels.map(h=>calculate(h,p,monthly,ix,false,daily))
    const full=empty()
    for(const m of monthly)for(const k in full)full[k]+=m[k]
    return {...distribution(rows,0),monthly,full,daily}
  }
  function detail(h,p,ix=inScope()){
    const monthly=months()
    return {...calculate(h,p,monthly,ix,true),monthly}
  }
  const defaults={people:2,factor:100,share:100}
  const params={...defaults}
  const within=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max
  try{
    const data=JSON.parse(new URLSearchParams(location.search).get('forecast')||'{}')
    if(within(data.people,1,4)&&within(data.factor,30,250)&&within(data.share,10,100)){
      for(const field of Object.keys(params))params[field]=data[field]
      for(const [id,c] of data.changes||[]){
        const patch={}
        if(within(c.rooms,1,20000)&&Number.isInteger(c.rooms))patch.rooms=c.rooms
        if(within(c.rate,0,100))patch.rate=c.rate
        if(within(c.adr,.01,100000))patch.adr=c.adr
        if(Object.keys(patch).length)overrides.set(id,patch)
      }
    }
  }catch{}
  function link(path,group){
    const base=scopeLink(path,group)
    if(!overrides.size&&Object.keys(params).every(k=>params[k]===defaults[k]))return base
    return base+'&forecast='+encodeURIComponent(JSON.stringify({...params,changes:[...overrides]}))
  }
  let previous,cache
  function current(group,tier=''){
    const code=JSON.stringify([activeFilters.startDate,activeFilters.endDate,group,tier,activeFilters.region,currentDistrict(),activeFilters.type,params,[...overrides]])
    if(code!==previous){
      const hotels=population(group,activeFilters.type).filter(h=>(!tier||h.grade===tier)&&(province()||h.city===activeFilters.region)&&sameArea(h.d,currentDistrict()))
      cache=report(hotels,params,inScope())
      previous=code
    }
    return cache
  }
  function label(group){
    return group==='linked'?'关联门店':group==='stars'?'星级饭店':activeFilters.type==='全部类型'?'全部住宿':activeFilters.type
  }
  return {current,detail,overrides,key,params,defaults,link,label}
})()
