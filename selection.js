// A quote can span any number of plates. Browsing a plate is independent of scope.
function projectSelection(job){
 const all=[]
 for(const v of job.views){
  v.parts=v.items.length?v.items:(v.names?.length?v.names:['Plate '+v.id]).map((name,i)=>({name,color:v.colors?.[i]}))
  for(const item of v.parts){item.key=all.length;all.push(item)}
 }
 let selected=new Set(all),whole=true
 function toggle(list){
  if(whole){selected=new Set(list);whole=false}
  else if(list.every(x=>selected.has(x)))list.forEach(x=>selected.delete(x))
  else list.forEach(x=>selected.add(x))
 }
 function scope(){
  const groups=job.views.map(v=>({v,parts:v.parts.filter(p=>selected.has(p))})).filter(g=>g.parts.length)
  const key=whole?'all':all.filter(x=>selected.has(x)).map(x=>x.key).join(',')
  const count=selected.size
  const label=whole?'Entire project':!count?'No parts selected':groups.length===1&&groups[0].parts.length===groups[0].v.parts.length?'Plate '+groups[0].v.id:count===1?[...selected][0].name:count+' parts on '+groups.length+' plate'+(groups.length===1?'':'s')
  return {key,label,groups,count,whole}
 }
 return {toggle,scope,includes:p=>selected.has(p),reset(){selected=new Set(all);whole=true}}
}
function measurements(job,scope){
 const density=number('density'),flow=number('flow'),fill=number('infill')/100
 let grams=0,seconds=0,estimatedWeight=false,estimatedTime=false,manualWeight=false,manualTime=false
 for(const {v,parts} of scope.groups){
  const full=parts.length===v.parts.length
  let weight=full&&v.grams,time=full&&v.seconds
  if(!weight){
   estimatedWeight=true
   if(parts.some(p=>!Number.isFinite(p.volume)))manualWeight=true
   weight=0
   for(const p of parts){
    let shell=Math.min(p.volume,p.area*config.tools[0]*2)
    weight+=(shell+(p.volume-shell)*fill)*density/1000
   }
  }
  if(!time){
   estimatedTime=true
   if(!Number.isFinite(weight))manualTime=true
   time=weight*1000/density/flow*1.2+300
  }
  grams+=weight;seconds+=time
 }
 if(scope.whole&&job.grams){grams=job.grams;estimatedWeight=manualWeight=false}
 if(scope.whole&&job.seconds){seconds=job.seconds;estimatedTime=manualTime=false}
 else if(scope.whole&&job.grams&&manualTime){seconds=grams*1000/density/flow*1.2+300*job.plates;manualTime=false}
 return {grams,seconds,estimatedWeight,estimatedTime,manualWeight,manualTime}
}
