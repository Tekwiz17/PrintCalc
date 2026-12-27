const highRes={
 "X1 Carbon": "https://robocraze.com/cdn/shop/files/57_6d1c7c1c-31b1-4e5d-ba48-a050535263a6_1200x.png?v=1760610364",
 "P2S": "https://3dprintersuperstore.com.au/cdn/shop/files/p2s-bambu-lab_1200x.png?v=1760483918",
 "A1": "https://robocraze.com/cdn/shop/files/1_Bambu_Lab_A1_3D_Printer.png?v=1753949250",
 "H2C": "https://mc10318polyalkemi.blob.core.windows.net/mc10318no-polyalkemi-public/mc10318nopolyalkemi/13897/image/ef1edd07-ec50-4e26-b39c-a94f26c756a9/bambu-h2c_4.w1200.png",
 "P1S": "https://cdn-3.makershop.fr/13770-thickbox_default/bambu-lab-p1s.jpg",
 "H2D": "https://cdn.shopify.com/s/files/1/0095/9401/1733/files/h2d.png?v=1745053926",
 "A1 mini": "https://www.mystore.in/s/62ea2c599d1398fa16dbae0a/g/69575a9437d51c51774192fe/bambu-lab-a1-mini-01.jpg"
}
// Remove near-white pixels only when connected to the image boundary.
// Existing transparency and white panels inside the printer stay intact.
function fitPhoto(image){
 const scale=Math.min(1,1100/Math.max(image.naturalWidth,image.naturalHeight))
 const w=Math.round(image.naturalWidth*scale),h=Math.round(image.naturalHeight*scale)
 let base=document.createElement('canvas')
 base.width=w;base.height=h
 const ctx=base.getContext('2d')
 ctx.drawImage(image,0,0,w,h)
 let pixels=ctx.getImageData(0,0,w,h),rgba=pixels.data
 let queue=new Int32Array(w*h),seen=new Uint8Array(w*h),tail=0
 function visit(p){
  if(seen[p])return
  seen[p]=1
  let k=p*4
  if(rgba[k+3]<12||Math.min(rgba[k],rgba[k+1],rgba[k+2])>=246){
   rgba[k+3]=0
   queue[tail++]=p
  }
 }
 for(let i=0;i<w;i++){visit(i);visit((h-1)*w+i)}
 for(let i=0;i<h;i++){visit(i*w);visit(i*w+w-1)}
 for(let head=0;head<tail;head++){
  let p=queue[head]
  if(p%w)visit(p-1)
  if(p%w<w-1)visit(p+1)
  if(p>=w)visit(p-w)
  if(p<w*(h-1))visit(p+w)
 }
 let l=w,t=h,r=0,b=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgba[4*(y*w+x)+3]>38){
  l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
 }
 if(r<=l||b<=t)throw Error('Empty image')
 ctx.putImageData(pixels,0,0)
 let canvas=document.createElement('canvas')
 const cw=r-l+1,ch=b-t+1,zoom=Math.max(1,800/Math.max(cw,ch))
 canvas.width=Math.round(cw*zoom);canvas.height=Math.round(ch*zoom)
 let out=canvas.getContext('2d')
 out.imageSmoothingQuality='high'
 out.drawImage(base,l,t,cw,ch,0,0,canvas.width,canvas.height)
 if(zoom>1.4){
  let sharp=out.getImageData(0,0,canvas.width,canvas.height)
  out.filter='blur(2px)';out.drawImage(canvas,0,0)
  let soft=out.getImageData(0,0,canvas.width,canvas.height).data
  for(let i=0;i<soft.length;i++)if(i%4!==3)sharp.data[i]+=.85*(sharp.data[i]-soft[i])
  out.putImageData(sharp,0,0)
 }
 canvas.setAttribute('aria-label',image.alt);canvas.setAttribute('role','img')
 canvas.className='product'
 return canvas
}
function productPhoto(name,sources){
 let holder=document.createElement('div')
 holder.className='photoFrame'
 art.append(holder)
 let paths=[...sources]
 async function load(url,cors){
  const img=new Image()
  if(cors)img.crossOrigin='anonymous'
  img.alt=name;img.className='product';img.referrerPolicy='no-referrer'
  img.src=url;await img.decode()
  return cors?fitPhoto(img):img
 }
 async function display(){
  for(let url of paths){
   if(!holder.isConnected)return
   try{
    const result=await load(url,true)
    if(holder.isConnected)holder.replaceChildren(result)
    return
   }catch{}
  }
  for(let url of sources){
   if(!holder.isConnected)return
   try{holder.replaceChildren(await load(url,false));return}catch{}
  }
  holder.textContent='Photo unavailable'
 }
 display()
}
