/* ECHO — The Hollow Works. Three original Gothic-industrial 3D arenas.
   x/z horizontal, y up, meters. solids use bottom y and centered x/z;
   ramps rise along dir (x+,x-,z+,z-). Elevated floors include a thin
   solid slab at y-.24, so their top remains exactly the walking height. */
function fpsMakeArena(name,theme,bounds,spawn,gate,opt){
 const [xmin,xmax,zmin,zmax]=bounds,wallH=opt.height||8.5
 const solids=[
  {x:xmin-.3,y:0,z:(zmin+zmax)/2,w:.6,h:wallH,d:zmax-zmin+1.2,kind:'wall'},
  {x:xmax+.3,y:0,z:(zmin+zmax)/2,w:.6,h:wallH,d:zmax-zmin+1.2,kind:'wall'},
  {x:(xmin+xmax)/2,y:0,z:zmin-.3,w:xmax-xmin,h:wallH,d:.6,kind:'wall'},
  {x:(xmin+xmax)/2,y:0,z:zmax+.3,w:xmax-xmin,h:wallH,d:.6,kind:'wall'}
 ].concat(opt.solids)
 for(const p of opt.floors)solids.push({x:p.x,y:p.y-.24,z:p.z,w:p.w,h:.24,d:p.d,kind:'platform'})
 return {name,theme,bounds,spawn,gate,solids,ramps:opt.ramps,floors:opt.floors,enemies:opt.enemies,decorations:opt.decorations||[],lights:opt.lights||[],height:wallH}
}
const fpsArenas=[
 fpsMakeArena('I / Литейная','foundry',[-11,11,-14,14],[0,0,11.6,0],{x:0,y:0,z:-12.25,r:1.55},{
  height:8.7,
  floors:[
   {x:0,y:2.05,z:-3,w:11.96,d:2.25},
   {x:-8.05,y:2.05,z:-4,w:4.15,d:10},{x:8.05,y:2.05,z:-4,w:4.15,d:10}
  ],
  ramps:[
   {x:-8.05,y:0,z:4,w:4.0,d:6,rise:2.05,dir:'z-'},
   {x:8.05,y:0,z:4,w:4.0,d:6,rise:2.05,dir:'z-'}
  ],
  solids:[
   {x:-3.8,y:0,z:3.0,w:1.25,h:4.8,d:1.25,kind:'column'},
   {x:3.8,y:0,z:3.0,w:1.25,h:4.8,d:1.25,kind:'column'},
   {x:-3.8,y:0,z:-5.5,w:1.25,h:6.2,d:1.25,kind:'column'},
   {x:3.8,y:0,z:-5.5,w:1.25,h:6.2,d:1.25,kind:'column'},
   {x:-2.2,y:0,z:7.6,w:1.45,h:1.1,d:1.3,kind:'crate'},
   {x:2.4,y:0,z:-1.3,w:1.8,h:1.4,d:1.1,kind:'machine'},
   {x:-2.2,y:0,z:-7.9,w:2.0,h:1.5,d:1.1,kind:'machine'},
   {x:0,y:0,z:-9.7,w:2.4,h:.9,d:1.15,kind:'altar'},
   {x:-9.6,y:2.05,z:-7.9,w:.95,h:1.1,d:1.0,kind:'crate'},
   {x:9.6,y:2.05,z:-2.7,w:.95,h:1.05,d:1.0,kind:'crate'}
  ],
  enemies:[
   {x:0,y:0,z:4.9,type:'hound'},{x:-3.5,y:0,z:-.8,type:'shade'},
   {x:3.0,y:0,z:-3.7,type:'hound'},{x:-8.1,y:2.05,z:-4.8,type:'caster'},
   {x:8.3,y:2.05,z:-6.9,type:'shade'},{x:3.3,y:0,z:-10.2,type:'brute'},
   {x:-4.8,y:0,z:-11.1,type:'shade'}
  ],
  decorations:[
   {kind:'gear',x:-10.45,y:3.5,z:9.0,rot:Math.PI/2},
   {kind:'gear',x:10.45,y:3.5,z:9.0,rot:-Math.PI/2},
   {kind:'forge',x:-7.0,y:0,z:-13.65,rot:0},
   {kind:'forge',x:7.0,y:0,z:-13.65,rot:0}
  ],
  lights:[[-6.3,3.8,8.5],[6.3,3.8,8.5],[-8.3,4.0,-5.7],[8.3,4.0,-5.7],[0,5.3,-10.9],[0,5.2,0]]
 }),
 fpsMakeArena('II / Колокольня','machinery',[-13,13,-15,15],[0,0,12.7,0],{x:0,y:0,z:-13.2,r:1.6},{
  height:9.5,
  floors:[
   {x:0,y:2.6,z:-1.9,w:7.2,d:8.6},
   {x:-10.25,y:1.65,z:-9.65,w:3.65,d:7.0},
   {x:10.25,y:1.65,z:-9.65,w:3.65,d:7.0}
  ],
  ramps:[
   {x:-6.2,y:0,z:-1.9,w:5.2,d:3.6,rise:2.6,dir:'x+'},
   {x:6.2,y:0,z:-1.9,w:5.2,d:3.6,rise:2.6,dir:'x-'},
   {x:-10.25,y:0,z:-2.65,w:3.65,d:7.0,rise:1.65,dir:'z-'},
   {x:10.25,y:0,z:-2.65,w:3.65,d:7.0,rise:1.65,dir:'z-'}
  ],
  solids:[
   {x:-5.0,y:0,z:7.6,w:1.8,h:2.3,d:1.4,kind:'machine'},
   {x:5.0,y:0,z:7.6,w:1.8,h:2.3,d:1.4,kind:'machine'},
   {x:0,y:0,z:5.0,w:2.5,h:1.0,d:1.9,kind:'crate'},
   {x:-8.7,y:0,z:4.9,w:1.05,h:7.2,d:1.05,kind:'column'},
   {x:8.7,y:0,z:4.9,w:1.05,h:7.2,d:1.05,kind:'column'},
   {x:-4.7,y:0,z:-8.2,w:1.2,h:7.1,d:1.2,kind:'column'},
   {x:4.7,y:0,z:-8.2,w:1.2,h:7.1,d:1.2,kind:'column'},
   {x:-3.1,y:0,z:-11.1,w:2.0,h:1.3,d:1.4,kind:'machine'},
   {x:3.2,y:0,z:-11.0,w:2.0,h:1.2,d:1.4,kind:'machine'},
   {x:0,y:2.6,z:-2.4,w:1.35,h:1.15,d:1.35,kind:'machine'},
   {x:-11.1,y:1.65,z:-10.0,w:1.0,h:.95,d:1.1,kind:'crate'},
   {x:11.1,y:1.65,z:-10.9,w:1.0,h:.95,d:1.1,kind:'crate'}
  ],
  enemies:[
   {x:-2.9,y:0,z:8.2,type:'hound'},{x:3.0,y:0,z:5.5,type:'shade'},
   {x:-8.6,y:0,z:5.4,type:'hound'},{x:8.2,y:0,z:3.1,type:'shade'},
   {x:-1.8,y:2.6,z:-3.5,type:'caster'},{x:1.6,y:2.6,z:-4.7,type:'brute'},
   {x:-10.0,y:1.65,z:-7.0,type:'shade'},{x:10.2,y:1.65,z:-7.9,type:'caster'},
   {x:0,y:0,z:-10.9,type:'brute'},{x:7.4,y:0,z:-12.5,type:'hound'}
  ],
  decorations:[
   {kind:'gear',x:-12.45,y:4.0,z:-10.3,rot:Math.PI/2},{kind:'gear',x:12.45,y:4.0,z:-10.3,rot:-Math.PI/2},
   {kind:'gear',x:0,y:4.8,z:-14.65,rot:0},{kind:'pipe',x:-12.6,y:2.4,z:0,rot:Math.PI/2},{kind:'pipe',x:12.6,y:2.4,z:0,rot:-Math.PI/2}
  ],
  lights:[[-6.8,4.0,8.4],[6.8,4.0,8.4],[-7.6,4.8,-7.2],[7.6,4.8,-7.2],[0,6.1,-2.1],[0,5.1,-13]]
 }),
 fpsMakeArena('III / Регент безмолвия','sanctum',[-12,12,-16,16],[0,0,13.4,0],{x:0,y:2.8,z:-10.3,r:1.45},{
  height:10.0,
  floors:[{x:0,y:2.8,z:-7,w:10,d:9}],
  ramps:[
   {x:0,y:0,z:1.5,w:5.0,d:8.0,rise:2.8,dir:'z-'},
   {x:-7.5,y:0,z:-7.0,w:5.0,d:3.8,rise:2.8,dir:'x+'},
   {x:7.5,y:0,z:-7.0,w:5.0,d:3.8,rise:2.8,dir:'x-'}
  ],
  solids:[
   {x:-4.65,y:0,z:9.0,w:1.45,h:7.6,d:1.45,kind:'column'},
   {x:4.65,y:0,z:9.0,w:1.45,h:7.6,d:1.45,kind:'column'},
   {x:-5.65,y:0,z:2.9,w:1.45,h:8.5,d:1.45,kind:'column'},
   {x:5.65,y:0,z:2.9,w:1.45,h:8.5,d:1.45,kind:'column'},
   {x:-9.5,y:0,z:-1.2,w:1.3,h:1.35,d:1.5,kind:'altar'},
   {x:9.6,y:0,z:-1.2,w:1.3,h:1.35,d:1.5,kind:'altar'},
   {x:-1.9,y:2.8,z:-7.2,w:1.4,h:1.2,d:1.3,kind:'altar'},
   {x:1.9,y:2.8,z:-7.2,w:1.4,h:1.2,d:1.3,kind:'altar'},
   {x:-8.9,y:0,z:-12.1,w:1.5,h:1.1,d:1.7,kind:'crate'},
   {x:8.9,y:0,z:-12.1,w:1.5,h:1.1,d:1.7,kind:'crate'},
   {x:-7.2,y:0,z:11.0,w:1.9,h:1.1,d:1.6,kind:'coffin'},
   {x:7.2,y:0,z:11.0,w:1.9,h:1.1,d:1.6,kind:'coffin'}
  ],
  enemies:[
   {x:-2.5,y:0,z:8.7,type:'hound'},{x:2.5,y:0,z:8.7,type:'hound'},
   {x:-7.4,y:0,z:5.0,type:'shade'},{x:7.3,y:0,z:5.1,type:'shade'},
   {x:-4.0,y:0,z:-1.1,type:'brute'},{x:4.3,y:0,z:-1.6,type:'hound'},
   {x:-9.9,y:0,z:-10.1,type:'caster'},{x:9.9,y:0,z:-10.0,type:'caster'},
   {x:-2.4,y:2.8,z:-4.1,type:'shade'},{x:2.5,y:2.8,z:-4.6,type:'shade'},
   {x:0,y:2.8,z:-8.7,type:'brute'},{x:0,y:0,z:-13.25,type:'shade'}
  ],
  decorations:[
   {kind:'shrine',x:-10.9,y:0,z:3.8,rot:Math.PI/2},{kind:'shrine',x:10.9,y:0,z:3.8,rot:-Math.PI/2},
   {kind:'shrine',x:-10.4,y:0,z:-15.45,rot:0},{kind:'shrine',x:10.4,y:0,z:-15.45,rot:0}
  ],
  lights:[[-8.0,4.5,8.8],[8.0,4.5,8.8],[-9.5,4.1,-5.4],[9.5,4.1,-5.4],[0,6.3,-9.6],[0,5.8,0]]
 })
]
