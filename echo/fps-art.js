/* ECHO v21 original hand-built low-poly expedition art.
 * Vertices: x,y,z,nx,ny,nz,r,g,b. Local model front points toward -z.
 * Entirely fictional arcane constructs and emitters; no game assets imported.
 */
const fpsArtModels=(()=>{
 const models=Object.create(null), V=(x,y,z)=>[x,y,z], sub=(a,b)=>a.map((x,i)=>x-b[i]), add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>s*x),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{let l=Math.hypot(...a)||1;return mul(a,1/l)}
 const palette={ink:[.15,.095,.15],coal:[.21,.15,.22],plum:[.35,.20,.31],plumHi:[.44,.27,.39],leather:[.26,.15,.13],wood:[.40,.23,.15],bronze:[.52,.34,.19],bronzeHi:[.69,.49,.25],bone:[.72,.63,.48],boneShade:[.47,.40,.34],amber:[1,.68,.26],light:[1,.88,.57],garnet:[.53,.20,.23],red:[.7,.34,.22],stone:[.29,.29,.32],silver:[.53,.51,.51],cloth:[.42,.32,.28]}
 const color=(key,k=1)=>palette[key].map(c=>Math.min(1,c*k))
 let out=[]
 function tri(a,b,c,co){const n=unit(cross(sub(b,a),sub(c,a)));if(Math.hypot(...n)<.1)return;for(const p of [a,b,c])out.push(...p,...n,...co)}
 function quad(a,b,c,d,co){tri(a,b,c,co);tri(a,c,d,co)}
 function taper(a,b,ra,rb,col,sides=7,ratio=1,twist=0){
  const axis=unit(sub(b,a)),u=unit(cross(Math.abs(axis[1])<.9?[0,1,0]:[0,0,1],axis)),v=cross(axis,u)
  const ring=(p,r)=>Array.from({length:sides},(_,i)=>{let t=2*Math.PI*i/sides+twist;return add(p,add(mul(u,Math.cos(t)*r),mul(v,Math.sin(t)*r*ratio)))})
  const A=ring(a,ra),B=ring(b,rb)
  for(let i=0;i<sides;i++){let j=(i+1)%sides,k=.85+.16*((i*7)%sides)/Math.max(1,sides-1),co=color(col,k);quad(A[i],A[j],B[j],B[i],co);if(ra>0)tri(a,A[j],A[i],color(col,.82));if(rb>0)tri(b,B[i],B[j],color(col,1.08))}
 }
 function ell(c,r,col,sides=8,steps=4,rot=0){
  const rings=[]
  for(let j=0;j<=steps;j++){let g=-Math.PI/2+j*Math.PI/steps; rings.push(Array.from({length:sides},(_,i)=>{let t=i*2*Math.PI/sides+rot;return [c[0]+r[0]*Math.cos(g)*Math.cos(t),c[1]+r[1]*Math.sin(g),c[2]-r[2]*Math.cos(g)*Math.sin(t)]}))}
  for(let j=0;j<steps;j++)for(let i=0;i<sides;i++){let k=(i+1)%sides,co=color(col,.87+.19*((i+j*3)%sides)/(sides-1));quad(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],co)}
 }
 function box(c,s,col,rot=0){
  const [dx,dy,dz]=s.map(n=>n/2), ca=Math.cos(rot),si=Math.sin(rot), p=(x,y,z)=>[c[0]+ca*x+si*z,c[1]+y,c[2]-si*x+ca*z]
  const a=p(-dx,-dy,-dz),b=p(dx,-dy,-dz),d=p(-dx,dy,-dz),e=p(-dx,-dy,dz),f=p(dx,-dy,dz),g=p(dx,dy,dz),h=p(-dx,dy,dz),cc=p(dx,dy,-dz)
  quad(a,d,cc,b,color(col,1.02));quad(e,f,g,h,color(col,.77));quad(a,e,h,d,color(col,.87));quad(b,cc,g,f,color(col,.94));quad(d,h,g,cc,color(col,1.1));quad(a,b,f,e,color(col,.70))
 }
 function segment(a,b,r,col,sides=6){taper(a,b,r,r*.75,col,sides)}
 function spike(a,b,r,col='bone'){taper(a,b,r,0,col,5)}
 function ring(c,R,r,col,sides=16,tubeSides=5,start=0,end=2*Math.PI){
  const p=(a,b)=>[c[0]+(R+r*Math.cos(b))*Math.cos(a),c[1]+(R+r*Math.cos(b))*Math.sin(a),c[2]+r*Math.sin(b)]
  for(let i=0;i<sides;i++){let a=start+(end-start)*i/sides,A=start+(end-start)*(i+1)/sides;for(let j=0;j<tubeSides;j++){let b=j*2*Math.PI/tubeSides,B=(j+1)*2*Math.PI/tubeSides;quad(p(a,b),p(A,b),p(A,B),p(a,B),color(col,.88+.19*(j/tubeSides)))}}
 }
 function eye(x,y,z,r=.045){ell([x,y,z],[r,r*.73,r*.38],'amber',6,3)}
 function talon(a,b,r){segment(a,b,r,'boneShade',5);spike(b,add(b,[0,-.045,-.075]),r*.7,'bone')}
 function robe(y1,y2,r1,r2,z=0,col='plum'){taper([0,y1,z],[0,y2,z],r1,r2,col,9,.62,.22)}
 function mark(name){models[name]=new Float32Array(out);out=[]}
 // SHADE: narrow, horned, crooked mask, long tapered vestments and grasping claws.
 for(let s of [-1,1]){
  segment([s*.10,.12,.02],[s*.075,.60,.015],.085,'ink');ell([s*.11,.07,-.04],[.095,.07,.17],'coal',7,3)
 }
 robe(.18,1.08,.31,.22,.025);robe(.65,1.29,.17,.285,0,'plumHi')
 ell([0,1.16,.015],[.28,.25,.19],'coal');box([0,1.03,-.20],[.085,.15,.045],'bronze')
 for(let s of [-1,1]){
  ell([s*.255,1.26,.015],[.145,.135,.16],'plumHi',7,3)
  segment([s*.26,1.22,0],[s*.43,.89,-.035],.085,'coal')
  segment([s*.43,.89,-.035],[s*.37,.59,-.20],.078,'plum')
  ell([s*.37,.59,-.20],[.08,.092,.075],'boneShade',6,3)
  for(let k=0;k<3;k++)talon([s*.37+(k-1)*.040,.58,-.22],[s*.37+(k-1)*.046,.46,-.26],.021)
  spike([s*.115,1.55,0],[s*.19,1.78,.07],.065,'boneShade')
 }
 ell([0,1.49,-.015],[.225,.265,.19],'ink',8,5)
 ell([0,1.49,-.135],[.132,.173,.10],'boneShade',8,4)
 spike([0,1.40,-.205],[0,1.26,-.20],.075,'bone')
 for(let s of [-1,1])eye(s*.068,1.51,-.224,.035)
 mark('shade')
 // HOUND: low quadrupedal shadow beast, heavy jaw and ridged shell, swept horns.
 for(let s of [-1,1])for(let f of [-1,1]){
  const z=f*.29
  ell([s*.21,.44,z],[.12,.15,.17],'coal',7,3)
  segment([s*.21,.42,z],[s*.25,.23,z+.06*f],.072,'plum')
  segment([s*.25,.23,z+.06*f],[s*.24,.09,z-.035],.064,'boneShade')
  ell([s*.24,.07,z-.10],[.095,.068,.12],'ink',6,3)
  for(let k=-1;k<=1;k++)spike([s*.24+k*.045,.07,z-.17],[s*.24+k*.047,.044,z-.24],.022,'bone')
 }
 ell([0,.52,.06],[.30,.28,.49],'plum',9,4)
 ell([0,.65,.02],[.26,.19,.40],'coal',8,4)
 for(let z of [-.25,-.08,.10,.27,.40])spike([0,.73,z],[0,.91,z+.09],.073,'boneShade')
 segment([0,.53,.44],[0,.55,.72],.085,'coal');spike([0,.55,.72],[0,.74,.98],.049,'plumHi')
 ell([0,.49,-.40],[.23,.20,.25],'ink',8,4)
 ell([0,.41,-.57],[.20,.12,.25],'boneShade',7,3)
 box([0,.41,-.74],[.21,.063,.10],'ink')
 for(let s of [-1,1]){
  spike([s*.17,.65,-.48],[s*.29,.83,-.27],.075,'boneShade')
  eye(s*.128,.54,-.58,.045)
  for(let k=0;k<3;k++)spike([s*.13,.36,-.52-k*.065],[s*.13,.29,-.53-k*.065],.029,'bone')
 }
 mark('hound')
 // BRUTE: broad plated guardian, unequal massive arms and exposed amber core.
 for(let s of [-1,1]){
  ell([s*.25,.09,-.09],[.20,.09,.26],'coal',7,3)
  segment([s*.25,.15,.025],[s*.22,.77,.04],.19,'stone',7)
  ell([s*.25,.47,-.085],[.19,.15,.18],'bronze',6,3)
  spike([s*.29,.49,-.17],[s*.32,.41,-.27],.07,'boneShade')
 }
 ell([0,.93,.025],[.37,.28,.30],'coal')
 taper([0,.81,.035],[0,1.48,.02],.29,.51,'plum',8,.70)
 ell([0,1.33,.02],[.52,.45,.37],'stone',8,4)
 for(let s of [-1,1]){
  ell([s*.46,1.47,.04],[.29,.245,.31],'bronze',7,3)
  spike([s*.53,1.62,.02],[s*.65,1.90,.12],.14,'boneShade')
  const k=s===1?1.18:.82
  segment([s*.50,1.43,.04],[s*.69,.99,-.015],.24*k,'coal')
  ell([s*.73,.89,-.06],[.26*k,.31*k,.25*k],'stone',7,4)
  segment([s*.73,.84,-.06],[s*.78,.59,-.14],.21*k,'bronze')
  ell([s*.79,.58,-.15],[.235*k,.19*k,.21*k],'coal',6,3)
  for(let j=-1;j<=1;j++)spike([s*.79+j*.10,.53,-.25],[s*.80+j*.11,.43,-.35],.067,'boneShade')
 }
 for(let y of [1.01,1.20,1.39])box([0,y,-.31],[.43+(y-1)*.26,.10,.09],'bronze')
 ell([0,1.38,-.39],[.145,.15,.065],'garnet',6,3);ell([0,1.38,-.43],[.075,.09,.042],'amber',6,3)
 ell([0,1.82,-.01],[.23,.27,.20],'ink',7,4)
 ell([0,1.80,-.13],[.20,.185,.13],'boneShade',7,3)
 box([0,1.73,-.235],[.29,.065,.061],'coal')
 for(let s of [-1,1]){eye(s*.095,1.84,-.244,.053);spike([s*.16,1.94,.035],[s*.32,2.14,.095],.10,'boneShade')}
 mark('brute')
 // CASTER: hovering ragged scholar, angular ivory hood, orbiting broken glyphs.
 for(let i=0;i<7;i++){
  const a=i*2*Math.PI/7,b=(i+1)*2*Math.PI/7, P=(r,y,t)=>[r*Math.cos(t),y,r*.58*Math.sin(t)]
  quad(P(.31,.44+(i%2)*.12,a),P(.31,.44+(i%2)*.12,b),P(.19,1.03,b),P(.19,1.03,a),color(i%2?'plum':'coal',.92))
 }
 robe(.59,1.39,.24,.31,0,'plumHi')
 box([0,1.10,-.18],[.075,.27,.07],'bronze')
 ell([0,1.43,.01],[.28,.21,.23],'ink',7,4)
 for(let s of [-1,1]){
  taper([s*.22,1.43,.01],[s*.47,1.23,-.06],.13,.09,'plumHi',6)
  segment([s*.47,1.23,-.06],[s*.46,1.33,-.33],.09,'coal')
  ell([s*.46,1.33,-.34],[.10,.095,.085],'boneShade',6,3)
  for(let k=-1;k<=1;k++)talon([s*.46+k*.04,1.33,-.39],[s*.46+k*.05,1.28,-.45],.024)
  spike([s*.15,1.73,0],[s*.13,2.01,.04],.065,'boneShade')
  eye(s*.079,1.60,-.245,.039)
 }
 ell([0,1.61,.01],[.245,.32,.235],'coal',8,4)
 ell([0,1.61,-.16],[.14,.19,.11],'boneShade',7,3)
 for(let s of [-1,1])eye(s*.079,1.64,-.259,.038)
 spike([0,1.53,-.245],[0,1.40,-.24],.058,'bone')
 ell([0,1.20,-.44],[.11,.12,.11],'amber',7,3)
 ring([0,1.20,-.44],.187,.025,'bronzeHi',12,4,.34,5.75)
 mark('caster')
 // Camera-space hands and sleeve fragments. Each emitter includes a gripped
 // gauntlet and forearm; the red-brown sleeve is the Wanderer's left arm.
 function grip(wide){
  // angular wrapped sleeve enters view from below-right; fist beneath focus.
  taper([.19,-.31,.27],[.09,-.14,.015],.135,.11,'garnet',8,.75)
  taper([.10,-.16,.035],[.06,-.085,-.055],.116,.101,'leather',7,.75)
  ell([.045,-.09,-.07],[.13,.12,.14],'leather',7,4)
  for(let i=0;i<4;i++){ell([-.035+i*.047,-.025,-.13],[.028,.072,.054],'cloth',6,3)}
  box([.115,-.14,.015],[.06,.105,.11],'bronze')
  if(wide){taper([-.38,-.32,.20],[-.21,-.105,-.095],.12,.09,'garnet',7,.72);ell([-.196,-.08,-.14],[.10,.10,.13],'leather',6,3)}
 }
 function focus(x,y,z,sz,col){taper([x,y-sz,z],[x,y,z],0,sz*.62,col,6);taper([x,y,z],[x,y+sz,z],sz*.62,0,col,6)}
 // PULSE: ornate wrist-mounted arc focus; open forked ring holding amber prism.
 grip(false)
 taper([0,-.015,.15],[0,.02,-.26],.145,.10,'coal',8,.77)
 for(let z of [.08,-.085,-.22])taper([0,.01,z+.022],[0,.01,z-.022],.151,.151,'bronze',8,.80)
 for(let s of [-1,1]){
  segment([s*.09,.02,-.19],[s*.135,.065,-.39],.057,'plumHi',6)
  taper([s*.13,.065,-.38],[s*.12,.112,-.60],.061,.026,'bronzeHi',6)
  spike([s*.12,.11,-.60],[s*.075,.17,-.66],.028,'bronze')
  box([s*.12,.068,-.36],[.024,.065,.105],'light')
 }
 ring([0,.105,-.455],.15,.024,'bronzeHi',16,5,.31,5.98)
 focus(0,.1,-.48,.12,'amber');focus(0,.1,-.49,.065,'light')
 mark('pulse')
 // SCATTER: asymmetric two-handed, broad triple-prism arc fan.
 grip(true)
 taper([0,.005,.14],[0,.035,-.23],.18,.15,'plumHi',7,.67)
 taper([0,.03,.085],[0,.035,.035],.19,.19,'bronze',8,.68)
 for(let s of [-1,1]){
  segment([s*.10,.035,-.10],[s*.245,.075,-.32],.083,'coal')
  taper([s*.245,.075,-.31],[s*.235,.13,-.54],.095,.042,'bronze',6)
  spike([s*.235,.13,-.54],[s*.28,.14,-.60],.048,'bronzeHi')
  ring([s*.22,.095,-.45],.095,.018,'bronzeHi',12,4,0,5.85)
  focus(s*.22,.095,-.46,.079,'amber')
 }
 ring([0,.105,-.42],.132,.023,'bronze',14,5,0,6.1)
 focus(0,.105,-.44,.113,'light')
 box([0,.096,-.11],[.07,.08,.23],'bronzeHi')
 mark('scatter')
 // Shared fantasy energy effect meshes for projectiles and transient flashes.
 ell([0,0,0],[.11,.11,.11],'amber',8,4);focus(0,0,0,.115,'light');mark('orb')
 taper([0,0,.18],[0,0,.02],.04,.065,'amber',6);spike([0,0,.02],[0,0,-.16],.065,'light');mark('bolt')
 for(let k=0;k<4;k++){let a=Math.PI*k*.5;spike([0,0,0],[.14*Math.cos(a),.14*Math.sin(a),0],.035,'light')}mark('spark')
 ring([0,0,0],.37,.024,'amber',24,4);mark('ring')
 ell([0,0,0],[.20,.20,.20],'garnet',9,4);for(let k=0;k<6;k++){let a=k*Math.PI/3;spike([0,0,0],[.28*Math.cos(a),.28*Math.sin(a),.05*(k%2?1:-1)],.057,'amber')}mark('burst')
 models.stalker=models.shade;models.weapon=models.pulse
 return Object.freeze(models)
})()
