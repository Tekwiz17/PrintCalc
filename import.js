// Read only the package members needed for the estimate.
const decode=b=>new TextDecoder().decode(b)
async function unpack(buf){
 const v=new DataView(buf),u=i=>v.getUint16(i,true),l=i=>v.getUint32(i,true)
 let i=buf.byteLength-22,total=0,files=new Map()
 while(i>=0&&l(i)!==0x06054b50)i--
 if(i<0)throw Error('Invalid 3MF archive.')
 let p=l(i+16)
 for(let n=u(i+10);n--;){
  if(l(p)!==0x02014b50)throw Error('Unsupported ZIP structure.')
  let name=decode(buf.slice(p+46,p+46+u(p+28))).toLowerCase(),start=l(p+42),method=u(p+10),size=l(p+20)
  p+=46+u(p+28)+u(p+30)+u(p+32)
  if(!/metadata\/(plate|top)_\d+\.png$|\.model$|\/(model_settings|slice_info|project_settings)\.config$|\.gcode$/.test(name))continue
  start+=30+u(start+26)+u(start+28)
  let stream=new Blob([buf.slice(start,start+size)]).stream()
  if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
  else if(method!==0)throw Error('Unsupported compression.')
  let reader=stream.getReader(),chunks=[]
  while(true){let {done,value}=await reader.read();if(done)break
   if((total+=value.length)>150000000){reader.cancel();throw Error('Expanded project exceeds 150 MB. Try one plate.')}
   chunks.push(value)}
  files.set(name,name.endsWith('.png')?new Blob(chunks,{type:'image/png'}):await new Blob(chunks).text())
 }
 return files
}
function mesh(){
 let volume=0,area=0,count=0,min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
 const faces=[]
 function tri(a,b,c,color='#ed7047'){
  faces.push([a,b,c,color])
  const [x,y,z]=a,[i,j,k]=b,[r,s,t]=c
  volume+=x*(j*t-k*s)+y*(k*r-i*t)+z*(i*s-j*r)
  area+=Math.hypot((j-y)*(t-z)-(k-z)*(s-y),(k-z)*(r-x)-(i-x)*(t-z),(i-x)*(s-y)-(j-y)*(r-x))/2
  for(let pt of [a,b,c])for(let q=0;q<3;q++){min[q]=Math.min(min[q],pt[q]);max[q]=Math.max(max[q],pt[q])}
  count++
 }
 return {faces,tri,result(){if(!count||!Number.isFinite(volume)||!area)throw Error('No usable triangles found. Export a mesh in millimeters.')
 return {faces,volume:Math.abs(volume/6),area,dimensions:max.map((x,i)=>x-min[i])}}}
}
function standalone(buf,obj){
 let m=mesh(),v=new DataView(buf),n=buf.byteLength>=84?v.getUint32(80,true):0,parts=0
 let groups=[]
 if(!obj&&n&&84+n*50<=buf.byteLength){
  let pt=i=>[0,4,8].map(j=>v.getFloat32(i+j,true))
  for(let i=96;n--;i+=50)m.tri(pt(i),pt(i+12),pt(i+24))
 }else{
  let pts=[]
  for(let line of decode(buf).split(/\r?\n/)){
   let [key,...args]=line.trim().split(/\s+/)
   if(obj&&key==='o'||!obj&&key==='solid'){parts++;groups.push({name:args.join(' ')||'Object '+parts,start:m.faces.length})}
   if(obj&&key==='v')pts.push(args.slice(0,3).map(Number))
   if(obj&&key==='f'){
    let f=args.map(x=>parseInt(x)).map(i=>pts[i<0?pts.length+i:i-1])
    for(let i=2;i<f.length;i++)m.tri(f[0],f[i-1],f[i])
   }
   if(!obj&&key==='vertex'){pts.push(args.map(Number));if(pts.length===3){m.tri(...pts);pts=[]}}
  }
 }
 let {faces,...metrics}=m.result()
 if(!groups.length||groups[0].start)groups.unshift({name:'Object 1',start:0})
 let items=groups.map((g,i)=>({name:g.name,faces:faces.slice(g.start,groups[i+1]?.start),color:'#ed7047'})).filter(g=>g.faces.length)
 for(let item of items){
  if(items.length===1){Object.assign(item,metrics);continue}
  let part=mesh()
  for(let f of item.faces)part.tri(...f)
  Object.assign(item,part.result())
 }
 return {...metrics,parts:items.length,plates:1,colors:[],views:[{id:1,items}]}
}
const tags=(d,s)=>Array.from(d.getElementsByTagNameNS('*',s)),attr=(n,k)=>n.getAttribute(k),meta=(e,key)=>tags(e,'metadata').find(n=>attr(n,'key')===key)?.getAttribute('value')
async function project(buf){
 let files=await unpack(buf),xml=s=>new DOMParser().parseFromString(s||'<config/>','application/xml')
 let slice=xml(files.get('metadata/slice_info.config')),settings=xml(files.get('metadata/model_settings.config'))
 let plates=tags(slice,'plate'),colors=new Set(),grams=0,seconds=0
 let color=c=>{if(/^#[a-f\d]{6}([a-f\d]{2})?$/i.test(c))colors.add(c.slice(0,7).toUpperCase())}
 for(let p of plates){
  seconds+=Number(meta(p,'prediction'))||0
  let mass=0
  for(let f of tags(p,'filament')){color(attr(f,'color'));mass+=+attr(f,'used_g')||0}
  grams+=mass||+meta(p,'weight')||0
 }
 if(!colors.size)try{JSON.parse(files.get('metadata/project_settings.config')).filament_colour.forEach(color)}catch{}
 let gc=[...files].filter(([s])=>s.endsWith('.gcode')).map(([,s])=>s.slice(0,40000)+'\n'+s.slice(-40000))
 if(!grams)for(let s of gc)grams+=s.match(/filament used \[g\]\s*[:=]\s*([\d., ]+)/i)?.[1].split(',').reduce((a,v)=>a+Number(v),0)||0
 if(!seconds)for(let s of gc){
  let time=s.match(/(?:total estimated time|estimated printing time[^=\n]*)\s*[:=]\s*([\dhmsd ]+)/i)?.[1]||''
  for(let [,v,u] of time.matchAll(/(\d+)\s*([dhms])/g))seconds+=v*({d:86400,h:3600,m:60,s:1}[u])
 }
 let docs=new Map(),root='3d/3dmodel.model'
 for(let [path,s] of files)if(path.endsWith('.model')){
  let d=xml(s);docs.set(path,d)
  for(let k of ['base','color'])for(let el of tags(d,k))color(attr(el,'displaycolor')||attr(el,'color'))
 }
 if(!docs.has(root))root=[...docs.keys()][0]
 const layouts=tags(settings,'plate'),objects=tags(settings,'object'),assignments=new Map()
 let palette=[]
 try{palette=JSON.parse(files.get('metadata/project_settings.config')).filament_colour||[]}catch{}
 const safe=c=>/^#[a-f\d]{6}([a-f\d]{2})?$/i.test(c)?c.slice(0,7):null
 let views=Array.from({length:Math.max(1,layouts.length,plates.length,gc.length)},(_,i)=>{
  const layout=layouts[i],info=plates[i],id=layout&&meta(layout,'plater_id')||info&&meta(info,'index')||String(i+1)
  if(layout)for(let inst of tags(layout,'model_instance'))assignments.set(meta(inst,'object_id')+':'+(meta(inst,'instance_id')||0),i)
  const thumb=files.get('metadata/plate_'+id+'.png')||files.get('metadata/plate_'+(i+1)+'.png')||files.get('metadata/top_'+id+'.png')
  const grams=info&&(tags(info,'filament').reduce((n,f)=>n+(+attr(f,'used_g')||0),0)||+meta(info,'weight'))
  const seconds=info&&+meta(info,'prediction')
  return {id,thumb,grams,seconds,items:[],names:info?tags(info,'object').map(o=>attr(o,'name')).filter(Boolean):[],colors:info?tags(info,'filament').map(f=>safe(attr(f,'color'))).filter(Boolean):[]}
 })
 let parts=0,volume=0,area=0,dimensions=[0,0,0],visits=0,triangles=0
 const instances=new Map()
 function visit(item,path,parent,view,setting,depth=0){
  if(depth>30||++visits>10000)throw Error('Too many components.')
  path=(attr(item,'p:path')||path).replace(/^\//,'').toLowerCase()
  const doc=docs.get(path),id=attr(item,'objectid'),ob=doc&&tags(doc,'object').find(o=>attr(o,'id')===id)
  if(!ob)throw Error('Missing 3MF component.')
  let transform=parent
  if(attr(item,'transform')){
   let [a,b,c,d,e,f,g,h,i,j,k,l]=attr(item,'transform').trim().split(/\s+/).map(Number)
   transform=([x,y,z])=>parent([a*x+d*y+g*z+j,b*x+e*y+h*z+k,c*x+f*y+i*z+l])
  }
  for(let child of tags(ob,'component'))visit(child,path,transform,view,setting,depth+1)
  if(!tags(ob,'mesh').length)return
  let part=setting&&tags(setting,'part').find(n=>attr(n,'id')===id)
  let slot=+(part&&meta(part,'extruder')||setting&&meta(setting,'extruder')||1)-1
  let name=part&&meta(part,'name')||setting&&meta(setting,'name')||attr(ob,'name')||'Object '+(parts+1)
  let base=safe(palette[slot])||view.colors[slot]||[...colors][slot]||'#ed7047'
  let m=mesh(),pts=tags(ob,'vertex').map(v=>transform(['x','y','z'].map(k=>+attr(v,k))))
  const groups=new Map()
  for(let d of [docs.get(root),doc])for(let tag of ['basematerials','colorgroup'])for(let g of tags(d,tag))
   groups.set(attr(g,'id'),Array.from(g.children,n=>safe(attr(n,'color')||attr(n,'displaycolor'))))
  let faces=tags(ob,'triangle')
  if((triangles+=faces.length)>2000000)throw Error('Too many triangles. Try a smaller project.')
  for(let t of faces){
   const group=groups.get(attr(t,'pid')||attr(ob,'pid'))
   const tint=group?.[+(attr(t,'p1')||attr(ob,'pindex')||0)]||base
   m.tri(pts[attr(t,'v1')],pts[attr(t,'v2')],pts[attr(t,'v3')],tint)
  }
  let res=m.result();parts++;volume+=res.volume;area+=res.area;dimensions=dimensions.map((x,i)=>Math.max(x,res.dimensions[i]))
  view.items.push({name,volume:res.volume,area:res.area,dimensions:res.dimensions,faces:res.faces,color:res.faces[0][3]})
 }
 if(root){
  let doc=docs.get(root),scale=({inch:25.4,centimeter:10,meter:1000,micron:.001,foot:304.8})[attr(doc.documentElement,'unit')]||1
  for(let item of tags(doc,'item'))if(attr(item,'printable')!=='0'){
   let id=attr(item,'objectid'),index=instances.get(id)||0
   instances.set(id,index+1)
   let view=views[assignments.get(id+':'+index)??0]
   visit(item,root,p=>p.map(x=>x*scale),view,objects.find(o=>attr(o,'id')===id))
  }
 }
 if(!parts&&!grams)throw Error('No printable parts or sliced weight found.')
 return {views,parts:parts||tags(slice,'object').length,plates:views.length,colors:[...colors],grams,seconds,volume,area,dimensions}
}
