/* ECHO / The Hollow Works — self-contained WebGL renderer, v21.
   Original static low-poly geometry, no loader/network dependency.
   Mesh format: interleaved position.xyz, normal.xyz, color.rgb. */
const fpsR={gl:null,canvas:null,program:null,loc:null,meshes:new Map(),arenas:[],ready:false,error:'',w:0,h:0}
const fpsC=s=>typeof s==='string'?[parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255]:s
const fpsShade=(c,f)=>fpsC(c).map(n=>Math.max(0,Math.min(1,n*f)))
function fpsMeshBuilder(seed=1){
 const v=[];let r=seed>>>0
 const rand=()=>{r=(r*1664525+1013904223)>>>0;return r/4294967296}
 const triangle=(a,b,c,color,n)=>{
  if(!n){const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),nn=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...nn)||1;n=nn.map(x=>x/l)}
  color=fpsC(color)
  for(const p of [a,b,c])v.push(...p,...n,...color)
 }
 const quad=(a,b,c,d,col,n)=>{triangle(a,b,c,col,n);triangle(a,c,d,col,n)}
 const transform=(p,x,y,z,rot=0)=>[x+p[0]*Math.cos(rot)+p[2]*Math.sin(rot),y+p[1],z-p[0]*Math.sin(rot)+p[2]*Math.cos(rot)]
 function box(x,y,z,w,h,d,color,rot=0){
  let a=w/2,b=d/2;const p=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b],[-a,h,-b],[a,h,-b],[a,h,b],[-a,h,b]].map(k=>transform(k,x,y,z,rot))
  const faces=[[0,1,2,3,.75,[0,-1,0]],[4,7,6,5,1.12,[0,1,0]],[0,4,5,1,.87,[0,0,-1]],[3,2,6,7,1,[0,0,1]],[0,3,7,4,.91,[-1,0,0]],[1,5,6,2,.97,[1,0,0]]]
  for(const [a,b,c,d,m,n] of faces){let nn=transform(n,0,0,0,rot);quad(p[a],p[b],p[c],p[d],fpsShade(color,m),nn)}
 }
 function cylinder(x,y,z,radius,h,color,n=8){
  for(let i=0;i<n;i++){let a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n,p=[x+radius*Math.cos(a),y,z+radius*Math.sin(a)],q=[x+radius*Math.cos(b),y,z+radius*Math.sin(b)],pp=[p[0],y+h,p[2]],qq=[q[0],y+h,q[2]]
   const norm=[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]
   quad(p,pp,qq,q,fpsShade(color,.89+rand()*.16),norm)
   triangle([x,y+h,z],qq,pp,fpsShade(color,1.11),[0,1,0])
  }
 }
 function beam(a,b,w,d,color){
  let dir=b.map((x,i)=>x-a[i]),len=Math.hypot(...dir);if(len<.001)return
  dir=dir.map(x=>x/len);let ref=Math.abs(dir[1])>.86?[1,0,0]:[0,1,0]
  let cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  let u=cross(dir,ref),l=Math.hypot(...u)||1;u=u.map(x=>x/l)
  let s=cross(dir,u),points=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>p.map((x,k)=>x+u[k]*w/2*i+s[k]*d/2*j))
  let p=points(a),q=points(b)
  for(let i=0;i<4;i++){let j=(i+1)%4;quad(p[i],q[i],q[j],p[j],fpsShade(color,.88+i*.07))}
  quad(p[0],p[3],p[2],p[1],color);quad(q[0],q[1],q[2],q[3],color)
 }
 function flat(x0,z0,x1,z1,y,col){quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],col,[0,1,0])}
 function strip(x0,z0,x1,z1,y,w,col){let dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz)||1,ux=-dz/l*w/2,uz=dx/l*w/2
  quad([x0+ux,y,z0+uz],[x1+ux,y,z1+uz],[x1-ux,y,z1-uz],[x0-ux,y,z0-uz],col,[0,1,0])
 }
 return {v,rand,triangle,quad,box,cylinder,beam,flat,strip,transform,array:()=>new Float32Array(v)}
}
function fpsArenaGeometry(arena,index){
 const b=fpsMeshBuilder(7419+index*814),{box,quad,triangle,cylinder,beam,flat,strip,transform,rand}=b
 const [xmin,xmax,zmin,zmax]=arena.bounds,w=xmax-xmin,d=zmax-zmin,H=arena.height||8.7
 const palettes=[
  {stone:'#635b63',mortar:'#26232b',floor:'#595058',edge:'#836b63',metal:'#4c4851',wood:'#674c43',rug:'#5b303c',amber:'#cda35c'},
  {stone:'#4f535d',mortar:'#20232b',floor:'#4b4f59',edge:'#8a8172',metal:'#414854',wood:'#4a4547',rug:'#513447',amber:'#cca66b'},
  {stone:'#675861',mortar:'#2c222d',floor:'#5c4c56',edge:'#8e776e',metal:'#504652',wood:'#654746',rug:'#72323e',amber:'#d4ac66'}
 ],p=palettes[index%3]
 // Broad irregularly colored flags with tiny beveled edges and incised cracks.
 function flags(x0,z0,x1,z1,y,scale=1){
  flat(x0,z0,x1,z1,y,p.mortar);const dx=1.3*scale,dz=1.0*scale
  for(let j=0,z=z0;z<z1;j++,z+=dz)for(let x=x0-(j%2)*dx/2;x<x1;x+=dx){
   const a=Math.max(x0,x)+.018,c=Math.min(x1,x+dx)-.018,e=z+.018,f=Math.min(z1,z+dz)-.018;if(c-a<.08||f-e<.08)continue
   let contact=1,tx=(a+c)*.5,tz=(e+f)*.5
   // Tile-level baked contact shadow, only near actual opaque blockers.
   for(const q of arena.solids){if(q.kind==='wall'||q.kind==='platform'||q.y>y+.12||q.y+q.h<y+.08)continue
    let dist=Math.hypot(Math.max(0,Math.abs(tx-q.x)-q.w*.5),Math.max(0,Math.abs(tz-q.z)-q.d*.5))
    contact=Math.min(contact,.60+.40*Math.min(1,dist/1.35))
   }
   const color=fpsShade(p.floor,(.85+rand()*.29)*contact)
   flat(a,e,c,f,y+.008,color)
   strip(a+.03,e+.025,c-.029,e+.025,y+.012,.018,fpsShade(color,1.21))
   strip(a+.02,e+.025,a+.02,f-.025,y+.012,.014,fpsShade(color,1.11))
   if(rand()<.20){const x0=a+(c-a)*(.25+rand()*.25),z0=e+(f-e)*(.35+rand()*.2),x1=x0+.15+(rand()-.5)*.24
    strip(x0,z0,x1,f-.05,y+.013,.009,fpsShade(color,.64))}
  }
 }
 flags(xmin,zmin,xmax,zmax,0)
 // Ground inlays/runners remain flat and decorative. No fake raised obstacle.
 function carpet(cx,cz,ww,dd,y,col=p.rug){
  let a=cx-ww/2,c=cx+ww/2,e=cz-dd/2,f=cz+dd/2
  flat(a,e,c,f,y,col);flat(a+.10,e+.10,c-.10,f-.10,y+.002,fpsShade(col,1.10))
  for(let s of [.09,.20]){const brass=fpsShade(p.amber,s===.09?.73:.51);strip(a+s,e+s,c-s,e+s,y+.003,.033,brass);strip(a+s,f-s,c-s,f-s,y+.003,.033,brass);strip(a+s,e+s,a+s,f-s,y+.003,.033,brass);strip(c-s,e+s,c-s,f-s,y+.003,.033,brass)}
  let count=Math.floor(dd/1.35)
  for(let j=0;j<count;j++){let z=e+.7+j*(dd-1.4)/Math.max(1,count-1),r=ww*.23,rr=Math.min(.48,dd*.13)
   const points=[[cx-r,z],[cx,z-rr],[cx+r,z],[cx,z+rr]];for(let k=0;k<4;k++){const a=points[k],b=points[(k+1)%4];strip(a[0],a[1],b[0],b[1],y+.005,.022,fpsShade(p.amber,.69))}
  }
 }
 if(arena.theme==='foundry')carpet(0,9.1,2.4,6.6,.019)
 else if(arena.theme==='machinery'){carpet(-2.2,12.1,2.1,3.8,.019);carpet(2.2,12.1,2.1,3.8,.019)}
 else carpet(0,9.7,3.25,8.5,.019)
 // Perimeter masonry, hand-tooled stone courses and raised pilaster faces.
 function panelQuad(x,z,rot,a,y0,c,y1,depth,col){
  const pt=(u,v)=>transform([u,v,depth],x,0,z,rot)
  quad(pt(a,y0),pt(c,y0),pt(c,y1),pt(a,y1),col,transform([0,0,1],0,0,0,rot))
 }
 function planePoly(x,z,rot,pts,yBias,depth,col){
  const t=pts.map(([u,v])=>transform([u,v+yBias,depth],x,0,z,rot))
  for(let i=1;i<t.length-1;i++)triangle(t[0],t[i],t[i+1],col,transform([0,0,1],0,0,0,rot))
 }
 function inPlaneLine(x,z,rot,a,c,depth,width,col){
  const dx=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dx,dy)||1,u=-dy/l*width/2,v=dx/l*width/2,pt=(a,b)=>transform([a,b,depth],x,0,z,rot)
  quad(pt(a[0]+u,a[1]+v),pt(c[0]+u,c[1]+v),pt(c[0]-u,c[1]-v),pt(a[0]-u,a[1]-v),col,transform([0,0,1],0,0,0,rot))
 }
 function lancet(x,z,rot,cx,y0,ww,hh,depth,glass=true){
  // Pointed arch carved into wall. Stone molding and dim tinted inner panels.
  const a=ww*.5,shoulder=hh*.55
  const shape=[[-a,0],[a,0],[a,shoulder],[a*.87,hh*.68],[a*.58,hh*.83],[a*.29,hh*.94],[0,hh],[-a*.29,hh*.94],[-a*.58,hh*.83],[-a*.87,hh*.68],[-a,shoulder]].map(([x,y])=>[x+cx,y+y0])
  planePoly(x,z,rot,shape,0,depth,'#26202d')
  const border=fpsShade(p.edge,1.22)
  for(let j=0;j<shape.length;j++)inPlaneLine(x,z,rot,shape[j],shape[(j+1)%shape.length],depth+.015,.10,border)
  if(glass){
   for(let j=-1;j<=1;j++){
    const u=cx+j*ww*.25,u0=u-ww*.10,u1=u+ww*.10
    panelQuad(x,z,rot,u0,y0+.20,u1,y0+shoulder-.06,depth+.003,arena.theme==='machinery'?'#514855':arena.theme==='sanctum'?'#794452':'#6d5351')
    inPlaneLine(x,z,rot,[u,y0+.22],[u,y0+shoulder-.08],depth+.02,.035,fpsShade(p.amber,.67))
   }
   inPlaneLine(x,z,rot,[cx-a+.12,y0+shoulder*.56],[cx+a-.12,y0+shoulder*.56],depth+.02,.045,border)
   const jewel=[[cx,y0+hh*.82],[cx+ww*.125,y0+hh*.70],[cx,y0+hh*.58],[cx-ww*.125,y0+hh*.70]]
   planePoly(x,z,rot,jewel,0,depth+.012,arena.theme==='sanctum'?'#ad7658':'#8c7358')
   for(let j=0;j<4;j++)inPlaneLine(x,z,rot,jewel[j],jewel[(j+1)%4],depth+.023,.03,border)
  }else{
   for(let k=0;k<4;k++)inPlaneLine(x,z,rot,[cx-a+.14,y0+.35+k*.35],[cx+a-.14,y0+.35+k*.35],depth+.01,.06,fpsShade(p.edge,.75))
  }
 }
 function wall(x,z,rot,length){
  // A solid wall lies behind the veneer. Polygon faces are separated by mortar.
  const course=.72,brick=1.42
  for(let j=0,y=.03;y<H;j++,y+=course){
   for(let u=-length/2-(j%2)*brick/2;u<length/2;u+=brick){
    const a=Math.max(-length/2,u)+.022,c=Math.min(length/2,u+brick)-.022,f=Math.min(H,y+course)-.023
    if(c-a<.10||f-y<.10)continue
    let color=fpsShade(p.stone,.82+rand()*.31)
    panelQuad(x,z,rot,a,y+.022,c,f,.015,color)
    panelQuad(x,z,rot,a+.015,f-.039,c-.015,f-.018,.019,fpsShade(color,1.18))
    if(rand()<.19)inPlaneLine(x,z,rot,[a+.19,y+.08],[a+.08+(c-a)*.53,f-.05],.022,.018,fpsShade(color,.61))
   }
  }
  function place(u,y,ww,hh,dd,col){const pt=transform([u,y,dd*.35],x,0,z,rot);box(pt[0],pt[1],pt[2],ww,hh,dd,col,rot)}
  place(0,0,length,.25,.24,p.edge);place(0,1.08,length,.11,.14,fpsShade(p.edge,.83))
  place(0,H-.35,length,.35,.28,p.edge);place(0,H*.77,length,.09,.16,fpsShade(p.edge,.90))
  const bays=Math.max(2,Math.floor(length/4.5)),step=length/bays
  for(let j=0;j<=bays;j++){
   const u=-length/2+j*step
   if(j===0||j===bays)continue
   place(u,.25,.47,H-.55,.27,fpsShade(p.stone,.88));place(u,.24,.71,.18,.40,p.edge);place(u,H-.65,.77,.27,.39,p.edge)
   place(u,H*.52,.55,.10,.31,fpsShade(p.edge,.94))
  }
  // Every hall has a specifically authored facade treatment.
  for(let j=0;j<bays;j++){
   const u=-length/2+(j+.5)*step
   if(arena.theme==='machinery'){
    // Recessed iron condenser panels, bronze pistons and readable pipe ribs.
    const ww=Math.min(step*.68,2.45),lo=1.42,hi=H*.83
    panelQuad(x,z,rot,u-ww/2,lo,u+ww/2,hi,.045,'#262831')
    panelQuad(x,z,rot,u-ww/2+.11,lo+.11,u+ww/2-.11,hi-.11,.048,'#414854')
    for(let k=0;k<6;k++){let yy=lo+.3+k*(hi-lo-.6)/5
     inPlaneLine(x,z,rot,[u-ww/2+.17,yy],[u+ww/2-.17,yy],.06,.10,'#777061')
    }
    for(const side of [-1,1]){
     const xx=u+side*ww*.34
     inPlaneLine(x,z,rot,[xx,lo+.16],[xx,hi-.16],.065,.16,'#977f5e')
     inPlaneLine(x,z,rot,[xx+.045,lo+.16],[xx+.045,hi-.16],.071,.037,'#bba181')
    }
    lancet(x,z,rot,u,hi-.05,ww*.75,H*.12,.061,false)
    // A long maintenance pipe ties separate bays together.
    place(u,.94,step*.91,.15,.22,'#615749');place(u,H*.86,step*.91,.16,.22,'#615749')
    place(u-step*.38,.87,.10,.29,.26,'#94826c');place(u+step*.38,H*.86-.05,.10,.28,.26,'#94826c')
   }else if(arena.theme==='sanctum'){
    // Tall jeweled lancets above long garnet banners, with split-tail hem.
    lancet(x,z,rot,u,H*.57,Math.min(step*.71,2.68),H*.34,.043,true)
    const ww=Math.min(step*.48,1.7),top=H*.52,bottom=1.18
    const banner=[[u-ww/2,top],[u+ww/2,top],[u+ww/2,bottom+.38],[u,bottom],[u-ww/2,bottom+.38]]
    planePoly(x,z,rot,banner,0,.075,'#683143')
    for(let k=0;k<banner.length;k++)inPlaneLine(x,z,rot,banner[k],banner[(k+1)%banner.length],.084,.048,'#b38b63')
    place(u,top,ww+.24,.085,.12,'#8a6c4d')
    for(let k=0;k<3;k++)inPlaneLine(x,z,rot,[u-.28+k*.28,bottom+.55],[u-.28+k*.28,top-.11],.079,.024,'#7b4151')
    const yy=(top+bottom)*.52,sp=[[u,yy+.60],[u+.31,yy],[u,yy-.60],[u-.31,yy]]
    for(let k=0;k<4;k++)inPlaneLine(x,z,rot,sp[k],sp[(k+1)%4],.087,.053,'#bf9b70')
    inPlaneLine(x,z,rot,[u,yy-.44],[u,yy+.44],.088,.032,'#bda17b')
   }else{
    lancet(x,z,rot,u,H*.40,Math.min(step*.63,2.35),H*.37,.043,true)
    if(j%2===0){
     panelQuad(x,z,rot,u-.64,1.24,u+.64,3.08,.031,'#45313e')
     inPlaneLine(x,z,rot,[u-.62,1.26],[u+.62,1.26],.039,.042,fpsShade(p.amber,.57));inPlaneLine(x,z,rot,[u-.62,3.05],[u+.62,3.05],.039,.042,fpsShade(p.amber,.57))
     for(let k=0;k<3;k++)inPlaneLine(x,z,rot,[u-.3+k*.3,1.31],[u-.3+k*.3,3.0],.04,.02,fpsShade(p.edge,.73))
    }
   }
  }
  if(arena.theme==='machinery'){
   // Monumental wall cogs and brass spokes read clearly across the chamber.
   const centers=rot===0?[-length*.25,length*.25]:[-length*.27,length*.27]
   for(const cx of centers){
    const cy=H*.50,R=1.48,n=18
    const circle=(r,k)=>[cx+Math.cos(k*Math.PI*2/n)*r,cy+Math.sin(k*Math.PI*2/n)*r]
    const backing=Array.from({length:n},(_,k)=>circle(R,k));planePoly(x,z,rot,backing,0,.106,'#30313a')
    for(let k=0;k<n;k++){
     const a=circle(R*.64,k),c=circle(R,k),d0=circle(R,k+1),e=circle(R*.64,k+1)
     planePoly(x,z,rot,[a,c,d0,e],0,.123,k%2?'#a38b67':'#927653')
     const t=circle(R*1.07,k+.5),v=circle(R*.81,k+.5)
     inPlaneLine(x,z,rot,v,t,.130,.25,'#b19b78')
     if(k%2===0)inPlaneLine(x,z,rot,[cx,cy],circle(R*.73,k+.5),.135,.11,'#81705b')
    }
    const hub=Array.from({length:10},(_,k)=>[cx+Math.cos(k*Math.PI/5)*.24,cy+Math.sin(k*Math.PI/5)*.24])
    planePoly(x,z,rot,hub,0,.15,'#c2a67b')
   }
  }
  if(arena.theme==='sanctum'&&rot===0){
   // A rose-window seal above the high altar serves as a far visual landmark.
   const cy=H*.69,R=1.75,n=20,P=(r,k)=>[Math.cos(k*Math.PI*2/n)*r,cy+Math.sin(k*Math.PI*2/n)*r]
   planePoly(x,z,rot,Array.from({length:n},(_,k)=>P(R,k)),0,.128,'#462936')
   for(let j=0;j<n;j++){
    planePoly(x,z,rot,[[0,cy],P(R*.87,j),P(R*.87,j+1)],0,.135,j%2?'#815151':'#ad7958')
    inPlaneLine(x,z,rot,P(R*.87,j),P(R*.87,j+1),.147,.075,'#c2a176')
    inPlaneLine(x,z,rot,P(R,j),P(R,j+1),.148,.105,'#b79a78')
    if(j%2===0)inPlaneLine(x,z,rot,P(R*.20,j),P(R*.87,j),.15,.050,'#d0b38b')
   }
   const jewel=Array.from({length:10},(_,j)=>[Math.cos(j*Math.PI/5)*.36,cy+Math.sin(j*Math.PI/5)*.36])
   planePoly(x,z,rot,jewel,0,.16,'#d0a971')
  }
 }
 // Base collision walls plus inner detailed masonry. No visible exterior gaps.
 for(const s of arena.solids)if(s.kind==='wall')box(s.x,s.y,s.z,s.w,s.h,s.d,p.mortar)
 wall(0,zmin,0,w);wall(0,zmax,Math.PI,w);wall(xmin,0,Math.PI/2,d);wall(xmax,0,-Math.PI/2,d)
 // Lofted roof and Gothic truss beams occupy only space well above player.
 if(arena.theme==='sanctum'){
  // Pointed cathedral vault with curved section and expressive ribbed stone.
  const profile=[[-1,0],[-.82,1.1],[-.60,2.02],[-.36,2.75],[-.14,3.13],[0,3.28],[.14,3.13],[.36,2.75],[.60,2.02],[.82,1.1],[1,0]].map(([x,y])=>[x*w*.5,H+y])
  for(let k=0;k<profile.length-1;k++){
   const a=profile[k],c=profile[k+1]
   quad([a[0],a[1],zmin],[c[0],c[1],zmin],[c[0],c[1],zmax],[a[0],a[1],zmax],fpsShade(p.stone,.55+(k%2)*.08))
   triangle([a[0],H,zmin],[a[0],a[1],zmin],[c[0],c[1],zmin],fpsShade(p.stone,.66))
   triangle([a[0],H,zmin],[c[0],c[1],zmin],[c[0],H,zmin],fpsShade(p.stone,.66))
   triangle([a[0],H,zmax],[c[0],c[1],zmax],[a[0],a[1],zmax],fpsShade(p.stone,.66))
   triangle([a[0],H,zmax],[c[0],H,zmax],[c[0],c[1],zmax],fpsShade(p.stone,.66))
  }
  for(let j=0;j<6;j++){
   const z=zmin+.6+j*(d-1.2)/5
   for(let k=0;k<profile.length-1;k++){const a=profile[k],c=profile[k+1];beam([a[0],a[1]-.14,z],[c[0],c[1]-.14,z],.33,.26,p.edge)}
  }
  beam([0,H+3.1,zmin],[0,H+3.1,zmax],.25,.25,p.edge)
 }else if(arena.theme==='machinery'){
  // Low iron roof, intersecting metal gantries and overhead brass tubing.
  quad([xmin,H,zmin],[xmax,H,zmin],[xmax,H,zmax],[xmin,H,zmax],'#414650')
  for(let j=0;j<5;j++){
   const z=zmin+1+j*(d-2)/4
   beam([xmin+.1,H-.7,z],[xmax-.1,H-.7,z],.42,.25,'#504c50')
   beam([xmin+.1,H-.28,z],[xmax-.1,H-.28,z],.17,.23,'#68625b')
   for(const side of [-1,1])beam([side*w*.43,H-.78,z],[side*w*.22,H-.27,z],.22,.20,'#68625b')
  }
  for(const x of [-4.25,-3.78,3.78,4.25]){
   beam([x,H-1.05,zmin],[x,H-1.05,zmax],.18,.18,'#8f7657')
   for(let j=0;j<6;j++){const z=zmin+1+j*(d-2)/5;beam([x,H-.87,z],[x,H-1.22,z],.27,.23,'#625954')}
  }
 }else{
  const ridge=H+2.0
  quad([xmin,H,zmin],[0,ridge,zmin],[0,ridge,zmax],[xmin,H,zmax],fpsShade(p.wood,.53))
  quad([0,ridge,zmin],[xmax,H,zmin],[xmax,H,zmax],[0,ridge,zmax],fpsShade(p.wood,.58))
  triangle([xmin,H,zmin],[xmax,H,zmin],[0,ridge,zmin],fpsShade(p.stone,.70))
  triangle([xmin,H,zmax],[0,ridge,zmax],[xmax,H,zmax],fpsShade(p.stone,.70))
  for(let i=0;i<5;i++){
   const z=zmin+1.5+i*(d-3)/4
   beam([xmin+.2,H-.34,z],[0,ridge-.25,z],.26,.22,p.wood)
   beam([0,ridge-.25,z],[xmax-.2,H-.34,z],.26,.22,p.wood)
   beam([xmin+.25,H-.8,z],[xmax-.25,H-.8,z],.30,.26,fpsShade(p.wood,.74))
   beam([0,H-.8,z],[0,ridge-.25,z],.22,.19,fpsShade(p.wood,.83))
   for(const side of [-1,1])beam([side*w*.25,H-.75,z],[0,ridge-.3,z],.15,.17,p.wood)
  }
 }
 // Elevated walkable surfaces: top tile and supporting slab must coincide
 // with gameplay heights. Ramp treads are inlaid into the actual incline.
 for(const f of arena.floors){
  box(f.x,f.y-.24,f.z,f.w,.24,f.d,fpsShade(p.stone,.68))
  flags(f.x-f.w/2,f.z-f.d/2,f.x+f.w/2,f.z+f.d/2,f.y,.75)
  const xx=f.x-f.w/2,zz=f.z-f.d/2,x2=f.x+f.w/2,z2=f.z+f.d/2
  strip(xx+.07,zz+.07,x2-.07,zz+.07,f.y+.018,.035,fpsShade(p.amber,.68));strip(xx+.07,z2-.07,x2-.07,z2-.07,f.y+.018,.035,fpsShade(p.amber,.68))
 }
 for(const r of arena.ramps){
  const X=r.x-r.w/2,Z=r.z-r.d/2,x1=r.x+r.w/2,z1=r.z+r.d/2,axis=r.dir[0],plus=r.dir[1]==='+'
  const height=(x,z)=>r.y+r.rise*(plus?(axis==='x'?(x-X)/r.w:(z-Z)/r.d):(axis==='x'?(x1-x)/r.w:(z1-z)/r.d))
  const corners=[[X,Z],[X,z1],[x1,z1],[x1,Z]],top=corners.map(([x,z])=>[x,height(x,z),z])
  for(let i=0;i<4;i++){let j=(i+1)%4;quad([top[i][0],r.y,top[i][2]],[top[j][0],r.y,top[j][2]],top[j],top[i],fpsShade(p.stone,.67))}
  const steps=Math.ceil((axis==='x'?r.w:r.d)/.48)
  for(let k=0;k<steps;k++){
   let a=k/steps,c=(k+1)/steps
   const xa=axis==='x'?X+a*r.w:X,xb=axis==='x'?X+c*r.w:x1,za=axis==='z'?Z+a*r.d:Z,zb=axis==='z'?Z+c*r.d:z1
   const pts=[[xa,za],[xa,zb],[xb,zb],[xb,za]].map(([x,z])=>[x,height(x,z)+.006,z])
   quad(...pts,fpsShade(p.floor,.89+rand()*.16))
   // thin brass/stone strip across each tread, on the ramp's plane.
   const vv=.023
   if(axis==='x'){let x=xa+vv,xx=xa+vv+.025;quad([x,height(x,Z)+.010,Z],[x,height(x,z1)+.010,z1],[xx,height(xx,z1)+.010,z1],[xx,height(xx,Z)+.010,Z],fpsShade(p.edge,1.12))}
   else{let z=za+vv,zz=za+vv+.025;quad([X,height(X,z)+.010,z],[X,height(X,zz)+.010,zz],[x1,height(x1,zz)+.010,zz],[x1,height(x1,z)+.010,z],fpsShade(p.edge,1.12))}
  }
 }
 // Solid architecture and props. Geometry is built from the same blockers.
 function crate(s,coffin=false){
  const {x,y,z,w,h,d}=s,wood=coffin?'#504652':p.wood
  box(x,y,z,w,h,d,wood)
  box(x,y+.045,z,w*1.012,.075,d*1.012,fpsShade(p.edge,.76))
  box(x,y+h-.075,z,w*1.013,.078,d*1.013,fpsShade(p.edge,.86))
  for(let k=1;k<4;k++){const yy=y+h*k/4;box(x,yy,z+d/2+.011,w*.98,.022,.021,fpsShade(wood,.55));box(x,yy,z-d/2-.011,w*.98,.022,.021,fpsShade(wood,.55))}
  for(const side of [-1,1]){
   box(x+side*w*.37,y+.08,z+d/2+.018,.09,h-.16,.045,p.edge);box(x+side*w*.37,y+.08,z-d/2-.018,.09,h-.16,.045,p.edge)
  }
  if(coffin){box(x,y+h+.001,z,w*.54,.034,d*.72,fpsShade(p.edge,.9));box(x,y+h+.032,z,.09,.035,d*.5,p.amber);box(x,y+h+.032,z,w*.34,.035,.075,p.amber)}
 }
 function prop(s){
  const {x,y,z,w,h,d,kind}=s
  if(kind==='wall'||kind==='platform')return
  if(kind==='column'){
   box(x,y,z,w,.16,d,p.edge);box(x,y+.16,z,w*.87,.18,d*.87,p.stone)
   cylinder(x,y+.34,z,Math.min(w,d)*.38,h-.69,p.stone,8)
   for(let k=1;k<5;k++)cylinder(x,y+.34+(h-.68)*k/5,z,Math.min(w,d)*.399,.055,p.edge,8)
   box(x,y+h-.36,z,w*.88,.15,d*.88,p.edge);box(x,y+h-.21,z,w,.21,d,p.stone)
  }else if(kind==='machine'){
   box(x,y,z,w,h,d,p.metal)
   box(x,y+.07,z,w*.98,.13,d*1.01,p.edge);box(x,y+h-.18,z,w*.99,.16,d*1.02,p.edge)
   for(let k=-1;k<=1;k++){const xx=x+k*w*.25;box(xx,y+.33,z+d/2+.018,w*.12,h*.43,.04,'#2c2833');box(xx,y+.39,z+d/2+.042,w*.062,h*.33,.032,'#ac8358')}
   cylinder(x,y+h,z,Math.min(w,d)*.27,.14,'#89705d',12)
   for(const side of [-1,1]){box(x+side*w*.41,y+.14,z,.10,h*.70,d*.9,fpsShade(p.metal,1.25));box(x+side*w*.34,y+h-.03,z,.06,.085,d*.8,fpsShade(p.amber,.74))}
  }else if(kind==='altar'){
   box(x,y,z,w,.18,d,p.edge);box(x,y+.18,z,w*.9,h-.35,d*.9,p.stone);box(x,y+h-.17,z,w,.17,d,p.edge)
   box(x,y+.32,z+d*.46,w*.73,h*.42,.035,'#603444');box(x,y+.40,z+d*.48,w*.52,h*.25,.023,fpsShade(p.amber,.69))
   box(x,y+h,z,w*.26,.03,d*.55,'#5d3448')
  }else crate(s,kind==='coffin')
 }
 for(const s of arena.solids)prop(s)
 // Visible mechanical gears and small shrines add arena-specific silhouettes.
 for(const o of arena.decorations||[]){
  const {x,y,z,kind,rot=0}=o,pt=(u,v,t)=>transform([u,v,t],x,y,z,rot)
  if(kind==='gear'){
   let n=14,R=.88,inner=.62
   for(let j=0;j<n;j++){let a=j*2*Math.PI/n,c=(j+1)*2*Math.PI/n,m=(a+c)*.5
    quad(pt(Math.cos(a)*inner,Math.sin(a)*inner,.06),pt(Math.cos(a)*R,Math.sin(a)*R,.06),pt(Math.cos(c)*R,Math.sin(c)*R,.06),pt(Math.cos(c)*inner,Math.sin(c)*inner,.06),fpsShade(p.edge,.88+rand()*.19))
    const q=pt(Math.cos(m)*1.0,Math.sin(m)*1.0,.03);box(q[0],q[1]-.11,q[2],.22,.22,.11,p.edge,rot)
    if(j%2===0)beam(pt(0,0,.07),pt(Math.cos(m)*inner,Math.sin(m)*inner,.07),.085,.06,p.metal)
   }
   const q=pt(0,0,.08);box(q[0],q[1]-.13,q[2],.26,.26,.12,p.amber,rot)
  }else if(kind==='pipe'){
   for(let k=0;k<2;k++){beam(pt(-2.0,k*.46,.06),pt(2.0,k*.46,.06),.20,.20,fpsShade(p.metal,1.14));for(let j=-2;j<=2;j++)beam(pt(j*.85,k*.46-.10,.09),pt(j*.85,k*.46+.10,.09),.28,.21,p.edge)}
  }else{
   const q=pt(0,0,0)
   box(q[0],q[1],q[2],1.45,.22,.44,p.edge,rot);box(q[0],q[1]+.22,q[2],1.2,1.15,.34,p.stone,rot)
   const r=pt(0,1.45,.05);box(r[0],r[1],r[2],1.35,.15,.46,p.edge,rot)
   const shape=[[-.42,.34],[.42,.34],[.42,.91],[0,1.31],[-.42,.91]]
   planePoly(x,z,rot,shape,y,.22,'#251925');for(let k=0;k<shape.length;k++)inPlaneLine(x,z,rot,[shape[k][0],shape[k][1]+y],[shape[(k+1)%shape.length][0],shape[(k+1)%shape.length][1]+y],.24,.04,p.edge)
   if(kind==='forge')panelQuad(x,z,rot,-.30,y+.35,.30,y+.87,.25,'#8e543b')
  }
 }
 // Suspended bronze lanterns, each corresponding to a real light in shader.
 for(const [x,y,z] of arena.lights){
  beam([x,y+.32,z],[x,H-.9,z],.026,.026,p.metal)
  cylinder(x,y-.07,z,.20,.09,p.edge,6);cylinder(x,y,z,.135,.26,'#d7ad6f',6)
  cylinder(x,y+.26,z,.22,.065,p.metal,6)
  for(let k=0;k<6;k++){let a=k*Math.PI/3,xx=x+Math.cos(a)*.151,zz=z+Math.sin(a)*.151;beam([xx,y,zz],[xx,y+.28,zz],.025,.025,p.edge)}
 }
 // Gate architecture is static. A separate dynamic portal color depicts clear.
 const gate=arena.gate,gx=gate.x,gy=gate.y,gz=gate.z-.60
 for(const sign of [-1,1]){
  const x=gx+sign*1.42;box(x,gy,gz,.52,.19,.68,p.edge);box(x,gy+.19,gz,.38,2.45,.48,p.stone);box(x,gy+2.61,gz,.45,.16,.55,p.edge)
 }
 const arc=[[-1.42,2.77],[-1.31,3.05],[-1.05,3.38],[-.70,3.70],[-.35,3.94],[0,4.14],[.35,3.94],[.70,3.70],[1.05,3.38],[1.31,3.05],[1.42,2.77]]
 for(let j=0;j<arc.length-1;j++){
  const a=arc[j],c=arc[j+1]
  beam([gx+a[0],gy+a[1],gz],[gx+c[0],gy+c[1],gz],.26,.50,p.stone)
  beam([gx+a[0],gy+a[1],gz+.27],[gx+c[0],gy+c[1],gz+.27],.06,.08,p.edge)
 }
 // Inlaid navigation seal (flat, not blocking).
 for(let r of [.69,1.02])for(let j=0;j<32;j++){let a=j*Math.PI/16,c=(j+1)*Math.PI/16;strip(gate.x+Math.cos(a)*r,gate.z+Math.sin(a)*r,gate.x+Math.cos(c)*r,gate.z+Math.sin(c)*r,gate.y+.03,.045,fpsShade(p.amber,.70))}
 return b.array()
}
// The meshes already have finely divided bricks, tiles, props and facets.
 // Calculate the six warm lamps and distance fog at vertices rather than
 // repeating normalisations and exponentials for every Retina fragment.
const fpsVtxSource=`
attribute vec3 aPos;
attribute vec3 aNor;
attribute vec3 aCol;
uniform mat4 uModel;
uniform mat4 uVP;
uniform vec3 uEye;
uniform vec3 uLights[6];
uniform vec3 uLampColor;
uniform float uFog;
uniform float uBaked;
uniform float uSimple;
varying mediump vec3 vPos;
varying mediump vec3 vCol;
varying mediump vec3 vLighting;
varying mediump float vFogAmount;
void main(){
 vec4 world=uModel*vec4(aPos,1.0);
 vPos=world.xyz;vCol=aCol;
 vec3 n=normalize(mat3(uModel)*aNor);
 float diffuse=max(dot(n,normalize(vec3(-.25,.84,.38))),0.0);
 vec3 light=vec3(.36,.34,.43)+diffuse*vec3(.30,.27,.25);
 if(uBaked>.5){light=vec3(1.0);}
 else if(uSimple>.5){light+=uLampColor*.24;}
 else for(int i=0;i<6;i++){
  vec3 d=uLights[i]-world.xyz;
  float dd=dot(d,d),dist=sqrt(dd);
  float att=1.0/(1.0+.08*dist+.075*dd);
  float f=max(.17,dot(n,d/max(dist,.001)));
  light+=uLampColor*f*att*2.15;
 }
 vLighting=light;
 float dist=length(world.xyz-uEye);
 vFogAmount=uFog*(1.0-exp(-pow(dist*.031,1.65)));
 gl_Position=uVP*world;
}`
const fpsFragSource=`
precision mediump float;
uniform vec3 uFogColor;
uniform vec3 uTint;
uniform float uBlend;
uniform float uUnlit;
varying mediump vec3 vPos;
varying mediump vec3 vCol;
varying mediump vec3 vLighting;
varying mediump float vFogAmount;
void main(){
 vec3 c=mix(vCol,uTint,uBlend);
 float grain=fract(dot(fract(vPos*vec3(19.73,23.41,31.17)),vec3(17.37,11.19,7.23)));
 c*=mix(.94+.12*grain,1.0,uUnlit);
 c=mix(c*vLighting,c,uUnlit);
 gl_FragColor=vec4(clamp(mix(c,uFogColor,min(.93,vFogAmount)),0.0,1.0),1.0);
}`
const fpsIdentity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
function fpsMulM(a,b){
 const c=new Float32Array(16)
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)c[j*4+i]=a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3]
 return c
}
function fpsPerspective(fov,aspect,near=.065,far=64){
 const f=1/Math.tan(fov/2),r=1/(near-far)
 return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*r,-1,0,0,2*far*near*r,0])
}
function fpsView(eye,yaw,pitch){
 const d=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],z=d.map(x=>-x)
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 let x=cross([0,1,0],z),l=Math.hypot(...x)||1;x=x.map(v=>v/l)
 let y=cross(z,x),dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0)
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])
}
function fpsModel(x=0,y=0,z=0,yaw=0,sx=1,sy=sx,sz=sx,pitch=0){
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
 return new Float32Array([c*sx,0,s*sx,0,-s*sp*sy,cp*sy,c*sp*sy,0,-s*cp*sz,-sp*sz,c*cp*sz,0,x,y,z,1])
}
function fpsLineModel(a,b,w){
 let dir=b.map((x,i)=>x-a[i]),len=Math.hypot(...dir);if(len<.001)return fpsIdentity
 dir=dir.map(x=>x/len);let ref=Math.abs(dir[1])>.86?[1,0,0]:[0,1,0]
 let cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 let u=cross(dir,ref),l=Math.hypot(...u)||1;u=u.map(x=>x/l);let v=cross(dir,u),center=a.map((x,i)=>(x+b[i])*.5)
 return new Float32Array([...u.map(x=>x*w),0,...v.map(x=>x*w),0,...dir.map(x=>x*len),0,...center,1])
}
// Lamps and architecture are static; bake exactly the same per-vertex
// Lambert/attenuation into static colors once. The shader interpolates
// these values and applies live distance fog, while actors retain lighting.
function fpsBakeArenaLighting(data,arena,index){
 const lightColor=index===1?[.76,.70,.65]:index===2?[1,.60,.38]:[1,.73,.43],sun=[-.25,.84,.38],sn=Math.hypot(...sun)
 for(let i=0;i<data.length;i+=9){
  const x=data[i],y=data[i+1],z=data[i+2],nn=Math.hypot(data[i+3],data[i+4],data[i+5])||1,nx=data[i+3]/nn,ny=data[i+4]/nn,nz=data[i+5]/nn
  const diffuse=Math.max(0,(nx*sun[0]+ny*sun[1]+nz*sun[2])/sn),rgb=[.36+diffuse*.30,.34+diffuse*.27,.43+diffuse*.25]
  for(const lamp of arena.lights){const dx=lamp[0]-x,dy=lamp[1]-y,dz=lamp[2]-z,dd=dx*dx+dy*dy+dz*dz,dist=Math.sqrt(dd),att=1/(1+.08*dist+.075*dd),f=Math.max(.17,(nx*dx+ny*dy+nz*dz)/Math.max(dist,.001)),k=f*att*2.15;for(let j=0;j<3;j++)rgb[j]+=lightColor[j]*k}
  for(let j=0;j<3;j++)data[i+6+j]*=rgb[j]*(index===1?[.87,1.18,1.6]:[1.28,.92,.93])[j]
 }
 return data
}
function fpsMakeGLMesh(data){
 const gl=fpsR.gl;if(!data?.length)return null
 const vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data instanceof Float32Array?data:new Float32Array(data),gl.STATIC_DRAW)
 return {vbo,count:data.length/9}
}
function fpsGateGeometry(open){
 const b=fpsMeshBuilder(open?14:7),{quad,triangle,strip,box}=b
 const color=open?'#95785e':'#493343',dark=open?'#3b3943':'#271d2b'
 // translucent-looking opaque interior with layered facets (depth-correct).
 const shape=[[-1.16,.19],[1.16,.19],[1.16,2.77],[.9,3.26],[0,3.79],[-.9,3.26],[-1.16,2.77]]
 for(let i=1;i<shape.length-1;i++)triangle([shape[0][0],shape[0][1],0],[shape[i][0],shape[i][1],0],[shape[i+1][0],shape[i+1][1],0],dark,[0,0,1])
 for(let i=0;i<4;i++){
  const y=.42+i*.73,w=1.89-i*.13
  if(open){
   const pts=[[-w/2,y],[0,y+.34],[w/2,y],[0,y-.20]]
   triangle([pts[0][0],pts[0][1],.012],[pts[1][0],pts[1][1],.012],[pts[2][0],pts[2][1],.012],fpsShade(color,.89+i*.08),[0,0,1])
   triangle([pts[0][0],pts[0][1],.012],[pts[2][0],pts[2][1],.012],[pts[3][0],pts[3][1],.012],fpsShade(color,.76+i*.06),[0,0,1])
  }else{
   box(0,y,.025,2.22,.075,.05,color)
  }
 }
 if(!open)for(let k=-2;k<=2;k++)box(k*.42,.23,.038,.071,2.83,.07,color)
 return b.array()
}
function fpsRendererInit(canvas){
 if(!canvas)return false
 if(fpsR.ready&&fpsR.canvas===canvas&&!fpsR.gl?.isContextLost())return true
 let gl
 try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:true,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl',{alpha:false,depth:true})}catch(e){fpsR.error=String(e);return false}
 if(!gl)return false
 if(fpsR.canvas!==canvas)canvas.addEventListener('webglcontextlost',()=>{fpsR.ready=false;fpsR.lastMesh=null})
 let software=false;try{const ext=gl.getExtension('WEBGL_debug_renderer_info');software=!!ext&&/swiftshader|llvmpipe|software renderer|softpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))}catch{}
 fpsR.ready=false;fpsR.gl=gl;fpsR.canvas=canvas;fpsR.quality={software,scale:software?.65:null,min:software?.45:.70,base:1,last:0,ema:16.7,slow:0,fast:0,coolUntil:0,room:-1};fpsR.meshes=new Map();fpsR.arenas=[];fpsR.lastMesh=null
 const compile=(type,source)=>{let shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error('ECHO shader: '+e)}return shader}
 const vs=compile(gl.VERTEX_SHADER,fpsVtxSource),fs=compile(gl.FRAGMENT_SHADER,fpsFragSource),program=gl.createProgram()
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('ECHO WebGL link: '+gl.getProgramInfoLog(program))
 fpsR.program=program;gl.useProgram(program)
 fpsR.loc={pos:gl.getAttribLocation(program,'aPos'),nor:gl.getAttribLocation(program,'aNor'),col:gl.getAttribLocation(program,'aCol')}
 for(const n of ['uModel','uVP','uEye','uLights[0]','uLampColor','uFogColor','uFog','uTint','uBlend','uUnlit','uBaked','uSimple'])fpsR.loc[n]=gl.getUniformLocation(program,n)
 for(const i of [fpsR.loc.pos,fpsR.loc.nor,fpsR.loc.col])gl.enableVertexAttribArray(i)
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND)
 // Art models are generated by the local, original fps-art module.
 if(typeof fpsArtModels!=='undefined')for(const [key,val] of Object.entries(fpsArtModels))fpsR.meshes.set(key,fpsMakeGLMesh(val))
 const cube=fpsMeshBuilder();cube.box(0,-.5,0,1,1,1,'#ffffff');fpsR.meshes.set('beam',fpsMakeGLMesh(cube.array()))
 const ring=fpsMeshBuilder();for(let i=0;i<48;i++){const a=i*Math.PI/24,c=(i+1)*Math.PI/24;ring.quad([Math.cos(a),0,Math.sin(a)],[Math.cos(c),0,Math.sin(c)],[.91*Math.cos(c),0,.91*Math.sin(c)],[.91*Math.cos(a),0,.91*Math.sin(a)],'#d2a16f',[0,1,0])}
 fpsR.meshes.set('floorRing',fpsMakeGLMesh(ring.array()))
 fpsR.meshes.set('gateLocked',fpsMakeGLMesh(fpsGateGeometry(false)));fpsR.meshes.set('gateOpen',fpsMakeGLMesh(fpsGateGeometry(true)))
 fpsR.ready=true;return true
}
function fpsAdaptResolution(state){
 const q=fpsR.quality;if(!q)return
 const now=performance.now(),room=state.arenaIndex||0
 // Ignore menus, transitions, suspended tabs and initial mesh uploads.
 if(state.mode!=='play'||document.hidden){q.last=0;q.slow=q.fast=0;return}
 if(q.room!==room){q.room=room;q.last=0;q.slow=q.fast=0;q.coolUntil=now+1500;return}
 if(!q.last){q.last=now;return}
 const dt=now-q.last;q.last=now
 if(dt<3||dt>2000){q.slow=q.fast=0;return}
 q.ema+=.075*(Math.min(150,dt)-q.ema)
 if(now<q.coolUntil)return
 if(q.ema>30.5){q.slow+=dt;q.fast=0}else if(q.ema<19){q.fast+=dt;q.slow=0}else{q.fast=q.slow=0}
 const base=q.base||1,min=Math.min(q.min||.70,base),scale=Math.min(base,q.scale??base)
 if(q.slow>1800&&scale>min+.01){
  q.scale=Math.max(min,scale*.86);q.slow=q.fast=0;q.coolUntil=now+2300;q.ema=25
 }else if(q.fast>5500&&scale<base-.01){
  q.scale=Math.min(base,scale+.10);q.slow=q.fast=0;q.coolUntil=now+4000;q.ema=20
 }
}
function fpsResizeRender(){
 const c=fpsR.canvas,gl=fpsR.gl
 // Bound Retina canvas size for sustained performance; WebGL remains crisp.
 let w=Math.max(2,c.clientWidth||innerWidth),h=Math.max(2,c.clientHeight||innerHeight)
 const maxPixels=1450000,base=Math.min(devicePixelRatio||1,1.5,Math.sqrt(maxPixels/(w*h)))
 const q=fpsR.quality;if(q)q.base=base
 const automatic=Math.max(Math.min(q?.min||.70,base),Math.min(base,q?.scale??base)),scale=q?.manual?Math.min(.65,automatic):automatic,cw=Math.round(w*scale),ch=Math.round(h*scale)
 if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch;fpsR.w=cw;fpsR.h=ch}
 gl.viewport(0,0,c.width,c.height)
}
function fpsDrawMesh(mesh,model=fpsIdentity,tint=[1,1,1],blend=0,unlit=0){
 if(!mesh||!mesh.count)return
 const gl=fpsR.gl,l=fpsR.loc
 if(fpsR.lastMesh!==mesh){
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vbo);gl.vertexAttribPointer(l.pos,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(l.nor,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(l.col,3,gl.FLOAT,false,36,24);fpsR.lastMesh=mesh
 }
 gl.uniformMatrix4fv(l.uModel,false,model);gl.uniform1f(l.uBaked,mesh.baked?1:0);gl.uniform3fv(l.uTint,tint);gl.uniform1f(l.uBlend,blend);gl.uniform1f(l.uUnlit,unlit);gl.drawArrays(gl.TRIANGLES,0,mesh.count)
}
function fpsRendererDraw(state){
 if(!fpsR.ready||!state.player||fpsR.gl.isContextLost())return false
 const gl=fpsR.gl,l=fpsR.loc,p=state.player,arena=state.arena||fpsArenas[state.arenaIndex||0],index=state.arenaIndex||0
 if(fpsR.quality)fpsR.quality.manual=!!state.lowResolution;fpsAdaptResolution(state);fpsResizeRender();gl.useProgram(fpsR.program);gl.uniform1f(l.uSimple,fpsR.quality?.software?1:0)
 const fog=fpsC(index===0?'#42151b':index===1?'#152b42':'#290b1a')
 gl.clearColor(...fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 const now=Number(state.elapsed??state.time)||0,low=!!state.lowMotion,moving=Math.hypot(p.vx||0,p.vz||0)
 const bob=low?0:Math.min(.045,moving*.007)*Math.sin((p.walk||now*6)*1.6)
 const eye=[p.x,p.y+(p.eyeHeight||1.65)+bob,p.z]
 const fov=(p.dashTime>0&&!low?77:72)*Math.PI/180
 const projection=fpsPerspective(fov,fpsR.canvas.width/fpsR.canvas.height),vp=fpsMulM(projection,fpsView(eye,p.yaw||0,p.pitch||0))
 gl.uniformMatrix4fv(l.uVP,false,vp);gl.uniform3fv(l.uEye,eye);gl.uniform3fv(l.uFogColor,fog);gl.uniform1f(l.uFog,1)
 let lights=[];for(let i=0;i<6;i++)lights.push(...(arena.lights?.[i]||[0,99,0]));gl.uniform3fv(l['uLights[0]'],new Float32Array(lights));gl.uniform3fv(l.uLampColor,index===1?[.76,.70,.65]:index===2?[1.0,.60,.38]:[1.0,.73,.43])
 if(!fpsR.arenas[index]){const mesh=fpsMakeGLMesh(fpsBakeArenaLighting(fpsArenaGeometry(arena,index),arena,index));mesh.baked=true;fpsR.arenas[index]=mesh}
 fpsDrawMesh(fpsR.arenas[index]);choirDraw(state,now)
 const gate=arena.gate
 if(gate){const open=!!state.gateOpen
  fpsDrawMesh(fpsR.meshes.get(open?'gateOpen':'gateLocked'),fpsModel(gate.x,gate.y||0,gate.z-.60),open?[.92,.74,.48]:[.42,.25,.32],open?.17:0,open?.44:.1)
  fpsDrawMesh(fpsR.meshes.get('floorRing'),fpsModel(gate.x,(gate.y||0)+.043,gate.z,0,1.02,1,1.02),open?[.94,.76,.49]:[.52,.36,.33],.8,open?.8:.24)
 }
 // Monsters use one cached mesh per original design. No per-frame vertex build.
 for(const e of state.enemies||[]){
  if(e.hp<=0||state.gateOpen)continue
  const mesh=fpsR.meshes.get(e.type)||fpsR.meshes.get('shade'),isHound=e.type==='hound'
  if(!mesh)continue
  const walk=Math.hypot(e.vx||0,e.vz||0),phase=e.phase||'idle'
  const bob=low?0:e.type==='caster'?.07*Math.sin(now*3+e.id):Math.min(.035,walk*.012)*Math.sin((e.walk||now*4)*2+e.id)
  const attacking=phase==='windup'||phase==='wind'||(e.windup||0)>0
  const squash=low?1:isHound&&walk>1?1+.045*Math.sin(now*12+e.id):1
  const flash=Math.min(1,Math.max(0,(e.flash||0)*6))
  const tint=flash>0?[1,.78,.62]:attacking?[.84,.48,.33]:[1,1,1],blend=flash>0?Math.min(.78,flash):attacking?.28:0
  fpsDrawMesh(mesh,fpsModel(e.x,e.y+bob,e.z,e.yaw||0,1,squash,1),tint,blend,flash*.2)
  if(attacking)fpsDrawMesh(fpsR.meshes.get('floorRing'),fpsModel(e.x,e.y+.032,e.z,0,(e.radius||.45)+.72,1,(e.radius||.45)+.72),[.84,.46,.30],.92,.68)
 }
 // Caster bolts and transient, bounded impact/recovery effects.
 for(const q of state.projectiles||[]){
  const mesh=fpsR.meshes.get(q.type)||fpsR.meshes.get('orb'),yaw=Math.atan2(q.vx||0,-(q.vz||0))
  const pul=low?1:1+.16*Math.sin(now*15+q.id)
  fpsDrawMesh(mesh,fpsModel(q.x,q.y,q.z,yaw,pul,pul,pul),[.83,.61,.47],.18,.75)
 }
 for(const e of state.effects||[]){
  const ratio=Math.max(0,Math.min(1,(e.ttl||0)/(e.maxTtl||.2))),grow=1-ratio,tint=e.color?fpsC(e.color):[.95,.76,.49]
  if(e.type==='beam'){
   const a=[e.x,e.y,e.z],b=[e.tx,e.ty,e.tz]
   if(b.every(Number.isFinite))fpsDrawMesh(fpsR.meshes.get('beam'),fpsLineModel(a,b,(low?.018:.038)*Math.max(.24,ratio)),tint,.94,.85)
  }else if(e.type==='ring'){
   const scale=(e.radius||.8)*(.65+.48*grow)
   fpsDrawMesh(fpsR.meshes.get('floorRing'),fpsModel(e.x,e.y+.012,e.z,0,scale,1,scale),tint,.9,.55)
  }else{
   const mesh=fpsR.meshes.get(e.type)||fpsR.meshes.get('spark'),scale=(e.radius||.45)*(.56+grow*1.6)
   fpsDrawMesh(mesh,fpsModel(e.x,e.y,e.z,low?0:now*4,scale),tint,.74,.64)
  }
 }
 // Camera-space fantasy resonator and hands, independent depth so the view
 // model never clips through the real level. Respect reduced motion.
 gl.clear(gl.DEPTH_BUFFER_BIT)
 gl.uniformMatrix4fv(l.uVP,false,projection);gl.uniform3fv(l.uEye,[0,0,0]);gl.uniform1f(l.uFog,0)
 gl.uniform3fv(l['uLights[0]'],new Float32Array([.6,.6,-.2,0,99,0,0,99,0,0,99,0,0,99,0,0,99,0]));gl.uniform3fv(l.uLampColor,[1.0,.73,.43])
 const mesh=fpsR.meshes.get(state.weapon==='scatter'?'scatter':'pulse')||fpsR.meshes.get('weapon')
 if(mesh){
  const recoil=Math.min(.18,Math.max(0,state.recoil||0))*(low?.18:1.6),walk=low?0:Math.min(.034,moving*.005)*Math.sin((p.walk||now*5)*1.6)
  let x=.36+walk*.35,y=-.36+walk+(p.sliding&&!low?-.055:0),z=-.73+recoil
  fpsDrawMesh(mesh,fpsModel(x,y,z,0,1,1,1,recoil*.7),[1,1,1],0,.25)
  if((state.muzzle||0)>.001&&!low){const flash=Math.min(1,state.muzzle/.08);fpsDrawMesh(fpsR.meshes.get('spark'),fpsModel(x,y+.10,z-.52,now*6,.75+flash*.65),[.98,.78,.50],.85,1)}
 }
 return true
}

// Emissive wire sigils are real world geometry, occluded by walls.
function choirDraw(g,now){
 const r=g.choir
 if(!r||g.gateOpen)return
 const p=g.player,mesh=k=>fpsR.meshes.get(k)
 function line(a,b,w,col){fpsDrawMesh(mesh('beam'),fpsLineModel(a,b,w),col,1,1)}
 function ring(n,size,col,sides,phase,w){
  const u=Math.atan2(p.x-n.x,p.z-n.z)
  const pos=i=>{
   const a=phase+i*2*Math.PI/sides,h=size*Math.sin(a)
   return [n.x+h*Math.cos(u),n.y+size*Math.cos(a),n.z-h*Math.sin(u)]
  }
  for(let i=0;i<sides;i++)line(pos(i),pos(i+1),w,col)
 }
 if(r.relay){
  fpsDrawMesh(mesh('floorRing'),fpsModel(0,2.65,.65,0,1.9,1,1.9),[.25,1,.76],1,1)
  line([0,2.63,.65],[0,8,.65],.17,[.25,1,.76])
  return
 }
 for(const n of r.notes){
  if(!g.arenaIndex&&g.phrase.includes(n.i))continue
  let col=fpsC(choirColors[n.i])
  let pulse=r.preview&&choirOrder(g)[r.played]===n.i
  if(r.exposed||r.charged)col=[.24,.14,.18]
  const size=pulse?1.32:1
  ring(n,size,col,[3,4,16][n.i],0,.115)
  ring(n,size*.82,col,[3,4,16][n.i],0,.035)
  if(!g.arenaIndex){
   fpsDrawMesh(mesh('floorRing'),fpsModel(n.x,n.y-1.31,n.z,0,1.63,1,1.63),col,1,1)
   line([n.x,n.y+1.24,n.z],[n.x,8,n.z],.055,col)
  }else{
   line([n.x,n.y+1.4,n.z],[n.x,9,n.z],.045,col)
   fpsDrawMesh(mesh('beam'),fpsModel(n.x,n.y,n.z,now,.28,.28,.28,now),col,1,1)
  }
 }
 if(g.arenaIndex!==2)return
 const n=r.core,t=g.lowMotion?0:now,open=r.exposed>0
 const hot=r.flash?[1,1,1]:open?[1,.92,.35]:[1,.07,.07]
 ring(n,1.53,hot,8,t*.7,.09);ring(n,1.29,[1,.52,.18],6,-t,.045)
 fpsDrawMesh(mesh('beam'),fpsModel(n.x,n.y,n.z,t,1.48,1.48,1.48,.78),hot,.84,.48)
 const face={...n,z:n.z+1.17}
 ring(face,.89,[1,.97,.8],4,0,.13)
 ring(face,.45,[.05,.02,.08],12,0,.27)
 line([0,4.52,face.z+.12],[0,5.18,face.z+.12],.18,[1,1,.82])
 for(let s of [-1,1])for(let i=0;i<6;i++){
  const x=s*(1.55+i*.42),y=4.5+.27*i+.13*Math.cos(t*3+i)
  line([x,y-1.3,-7],[x,y+1.9,-7.5],.32,[.31,.04,.055])
  line([x,y-1,-6.8],[x,y+1.8,-7.3],.06,hot)
 }
 if(!open&&!r.preview&&r.wave<1.6){
  const radius=r.wave*5+.35
  fpsDrawMesh(mesh('floorRing'),fpsModel(p.x,p.y+.04,p.z,0,radius,1,radius),[1,.05,.03],1,1)
 }
}
