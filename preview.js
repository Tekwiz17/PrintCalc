// Orthographic renderer with a local depth buffer. No external model service.
function renderPlate(canvas,items){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 let min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity)
 for(let item of items)for(let f of item.faces)for(let i=0;i<3;i++)for(let k=0;k<3;k++){
  min[k]=Math.min(min[k],f[i][k]);max[k]=Math.max(max[k],f[i][k])
 }
 const [cx,cy,cz]=min.map((x,i)=>(x+max[i])/2)
 const width=max[0]-min[0],depth=max[1]-min[1],height=max[2]-min[2]
 let yaw=-.48,pitch=.48,drag,frame
 function draw(){
  const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.sin(pitch),u=Math.cos(pitch)
  const span=Math.max(width,depth,height,1),side=Math.max(width,depth,span*.64)*1.18
  const scale=Math.min(.91*w/(side*(Math.abs(c)+Math.abs(s))),.9*h/(height*u+side*(Math.abs(c)+Math.abs(s))*v))
  function point(x,y,z){
   let a=(x-cx)*scale,b=(y-cy)*scale,t=(z-cz)*scale
   let r=b*c+a*s
   return [w/2+a*c-b*s,h/2-r*v-t*u,t*v-r*u]
  }
  ctx.clearRect(0,0,w,h)
  const grid=(x,y)=>point(cx+side*(x-.5),cy+side*(y-.5),min[2])
  ctx.beginPath()
  for(let [x,y] of [[0,0],[1,0],[1,1],[0,1]])ctx.lineTo(...grid(x,y))
  ctx.closePath();ctx.fillStyle='#fff9';ctx.fill();ctx.strokeStyle='#9e817e88';ctx.stroke()
  ctx.beginPath()
  for(let i=1;i<12;i++){
   ctx.moveTo(...grid(i/12,0));ctx.lineTo(...grid(i/12,1))
   ctx.moveTo(...grid(0,i/12));ctx.lineTo(...grid(1,i/12))
  }
  ctx.strokeStyle='#835a5226';ctx.stroke()
  const pixels=ctx.getImageData(0,0,w,h),data=pixels.data,buffer=new Float32Array(w*h).fill(-Infinity)
  for(let item of items)for(let face of item.faces){
   const [x,y,z]=point(...face[0]),[a,b,d]=point(...face[1]),[e,f,g]=point(...face[2])
   let ax=a-x,ay=b-y,az=d-z,bx=e-x,by=f-y,bz=g-z
   let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
   if(Math.abs(nz)<.00001)continue
   let light=.53+.53*Math.max(0,(-nx*.42-ny*.65+nz*.62)*Math.sign(nz)/Math.hypot(nx,ny,nz))
   let rgb=parseInt(face[3].slice(1),16),r=(rgb>>16)*light+6,green=((rgb>>8)&255)*light+6,blue=(rgb&255)*light+6
   let x0=Math.max(0,Math.ceil(Math.min(x,a,e))),x1=Math.min(w-1,Math.max(x,a,e)),y1=Math.min(h-1,Math.max(y,b,f))
   for(let j=Math.max(0,Math.ceil(Math.min(y,b,f)));j<=y1;j++)for(let i=x0;i<=x1;i++){
    let m=((i-x)*by-(j-y)*bx)/nz,n=((j-y)*ax-(i-x)*ay)/nz
    if(m<0||n<0||m+n>1)continue
    let pos=j*w+i,t=z+m*az+n*bz
    if(t<buffer[pos])continue
    buffer[pos]=t;pos*=4;data[pos]=r;data[pos+1]=green;data[pos+2]=blue;data[pos+3]=255
   }
  }
  ctx.putImageData(pixels,0,0)
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]}
 canvas.onpointermove=e=>{
  if(!drag)return
  yaw=drag[2]+(e.clientX-drag[0])*.013
  pitch=Math.min(1.52,Math.max(.13,drag[3]+(e.clientY-drag[1])*.01))
  cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
 }
 canvas.onlostpointercapture=()=>drag=null
 draw()
}
function mountPreview(job){
 document.querySelector(".preview")?.remove()
 if(!job.views)return
 const panel=document.createElement('div')
 panel.className='preview'
 art.before(panel)
 let index=0,selected=-1,original=true
 function show(){
  let view=job.views[index],items=view.items
  panel.innerHTML='<div class=row id=plates></div><div id=scene></div><div class=row id=objects></div>'
  function chip(container,label,active,fn,color){
   let b=document.createElement('button')
   b.textContent=label;b.title=label;b.setAttribute('aria-pressed',active);b.onclick=fn
   if(color){let dot=document.createElement('i');dot.style.background=color;b.prepend(dot)}
   $(container).append(b)
  }
  job.views.forEach((v,i)=>chip('#plates','Plate '+v.id,i===index,()=>{index=i;selected=-1;original=true;show()}))
  const scene=$('#scene')
  if(view.thumb&&original&&selected<0){
   let img=new Image(),url=URL.createObjectURL(view.thumb)
   img.onload=()=>URL.revokeObjectURL(url)
   img.onerror=()=>{URL.revokeObjectURL(url);original=false;show()}
   img.alt='Slicer preview for plate '+view.id;img.src=url;scene.append(img)
   if(items.length)chip('#objects','Rotate in 3D',false,()=>{original=false;show()})
  }else if(items.length){
   let canvas=document.createElement('canvas');canvas.width=640;canvas.height=400
   canvas.setAttribute('aria-label','3D preview, drag to rotate');canvas.title='Drag to rotate'
   scene.append(canvas);renderPlate(canvas,selected<0?items:[items[selected]])
   if(view.thumb)chip('#objects','Slicer image',false,()=>{selected=-1;original=true;show()})
   if(items.length>1)chip('#objects','All',selected===-1,()=>{selected=-1;show()})
  }else scene.textContent='No preview embedded for this plate.'
  items.forEach((o,i)=>chip('#objects',o.name,selected===i,()=>{original=false;selected=selected===i?-1:i;show()},o.color))
  if(!items.length)$('#objects').textContent=view.names?.join(' · ')||''
  if(!job.colors.length&&items.length)scene.insertAdjacentHTML('beforeend','<small>Display color · no material assigned</small>')
  $('#plates [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 show()
}
function sampleViews(){
 let faces=[],color='#ff683a'
 function p(i,j){
  let a=i*Math.PI/48,r=27+5*Math.cos(8*a+j*.17)+6*Math.sin(j*.14)
  return [r*Math.cos(a),r*Math.sin(a),j*2]
 }
 for(let i=0;i<96;i++)for(let j=0;j<40;j++){
  let a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1)
  faces.push([a,b,c,color],[a,c,d,color])
 }
 return [{id:1,items:[{name:'Spiral vase',faces,color}]}]
}
