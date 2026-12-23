import {archRing,bridgeHalfWidth,deckStone,pierced} from './arch'
import {Kit,roof,stone,copper,wood,plaster,wet,tint} from './kit'
import {timber,dark,brass,ink,tiles,lattice,standingLamp,lantern,teaTable,basket} from './craft'
import {props,bridges,bridgeHeight,bank} from './places'
import {teaRoom,bracket} from './joinery'
import {screenBamboo,shallows} from './garden'
import {tree,distantPines} from './trees'

export function bridge(k:Kit,major:boolean){
  const rock=0x968a76,cap=0xb5a58a
  const floor=bridgeHeight
  const w=bridgeHalfWidth
  archRing(k,major)
  for(let i=0;i<40;i++){
    const a=(i-20)*.27,b=a+.27,c=tint(rock,.87+.18*k.random())
    const h=floor(a),j=floor(b)
    deckStone(k,a,b,i,c)
    for(const s of [-1,1]){
      const z=s*w
      k.bar([a,h,z],[b,j,z],.108,cap,stone,6)
      k.bar([a,h+.76,z],[b,j+.76,z],.077,cap,stone,6)
      k.detail(1,()=>k.bar([a,h+.61,z],[b,j+.61,z],.044,rock,stone,4))
    }
  }
  for(const s of [-1,1]){
    const z=s*w
    for(let i=0;i<=12;i++){
      const x=(i-6)*.9,y=floor(x)
      k.box(x,y+.422,z,.161,.876,.178,tint(rock,.81),stone,cap)
      k.detail(1,()=>{
        k.box(x,y+.816,z,.215,.079,.213,cap)
        k.lathe(x,y+.851,z,[[0,.092],[.069,.074],[.103,.105],[.169,.097],[.212,.048],[.238,0]],cap,stone,8)
      })
      k.detail(2,()=>{
        k.box(x,y+.144,z,.193,.094,.218,tint(rock,.903),stone,cap)
        k.box(x,y+.725,z,.182,.037,.195,0xcfc3aa)
      })
      if(major&&(i===1||i===4||i===7||i===10))pierced(k,x+.45,z)
      else if(i!==12){
        for(let j=1;j<=3;j++){
          const spindle=()=>k.box(x+.225*j,floor(x+.225*j)+.353,z,.064,.572,.13,rock)
          if(j===2)spindle();else k.detail(1,spindle)
        }
      }
    }
    if(major){
      k.at(0,0,z,s>0?0:Math.PI,()=>{
        k.box(0,3.04,.09,1.48,.44,.14,dark,wood)
        k.sign(0,3.04,.169,1.44,.42,'听雨桥')
        k.detail(1,()=>{
          for(const d of [-1,1]){
            k.box(d*.755,3.04,.109,.055,.531,.142,0x948067,stone)
            k.box(0,3.04+d*.241,.097,1.56,.042,.139,0xc4b199,stone)
          }
        })
      })
    }
  }
  if(major){
    // A small hanging bell at the rail. It evokes the verse without placing the temple here.
    k.at(.84,floor(.84),-w,0,()=>{
      k.bar([.016,.79,0],[.016,1.83,0],.042,timber)
      k.bar([-.12,1.83,0],[.36,1.83,0],.051,timber)
      k.bar([.014,1.546,0],[.187,1.818,0],.022,dark,wood,5)
      k.bar([.274,1.83,0],[.274,1.745,0],.013,brass,copper)
      k.detail(2,()=>k.pole(.018,1.863,0,.044,.068,0x735339,copper))
      // Keep the suspension in every LOD, including the boat reflection.
      const loop=(a:number):[number,number,number]=>[.274+.053*Math.sin(a*Math.PI/6),1.711+.054*Math.cos(a*Math.PI/6),0]
      for(let i=0;i<12;i++)k.bar(loop(i),loop(i+1),.011,brass,copper,5)
      k.hanging(1.751,()=>{
        k.lathe(.274,1.39,0,[[.256,.076],[.091,.112],[.011,.146],[0,.17],[.024,.17],[.047,.147],[.117,.114],[.232,.105],[.282,.086],[.316,.048],[.33,0]],0x8f6834,copper,18)
        k.pole(.274,1.163,0,.392,.009,0x91361d,wood)
        k.ball(.274,1.428,0,.044,.051,.044,0x482f21,copper)
        k.ball(.274,1.159,0,.042,.053,.042,0xa82715,wood)
        k.detail(2,()=>{
          for(const [h,r] of [[.023,.174],[.079,.136],[.21,.11],[.25,.102]])k.lathe(.274,1.39+h,0,[[-.004,r-.007],[0,r],[.009,r],[.013,r-.012]],brass,copper,18)
          for(let i=0;i<12;i++){
            const a=Math.PI*i/6
            k.ball(.274+.113*Math.sin(a),1.551,.113*Math.cos(a),.011,.012,.011,brass,copper,6,3)
          }
          for(const x of [-.018,0,.018])k.bar([.274+x*.4,1.132,0],[.265+x*1.26,1.033,.02+x*.34],.01,0xb0341f,wood,4,.014)
        })
      })
    })
  }
  k.finish()
}
function house(k:Kit,width:number,height:number,up:boolean,idx:number,tea=false){
  const mainColor=tint(up?0xe0d4bb:0xd2c5ae,k.random()*.12+.9)
  const eave=up?height+2.69:height
  if(!tea){
    k.box(0,(height-.04)*.5,-2.8,width,height+.03,5.61,mainColor,plaster)
    k.box(0,.38,.02,width,.76,.26,0x67675d,stone)
    k.box(0,.765,.11,width,.1,.29,0x857968)
    const doorX=idx%2?width*.24:-width*.24
    k.box(doorX,1.24,.09,1.56,2.51,.16,dark,wood)
    k.box(doorX,.062,.32,1.83,.14,.52,0x807667)
    for(const a of [-1,1]){
      k.box(doorX+a*.352,1.26,.18,.667,2.23,.08,timber,wood)
      k.box(doorX+a*.326,.694,.23,.523,.75,.06,0x452820,wood)
      lattice(k,doorX+a*.346,1.692,.225,.532,1.048,(idx%3!==1),false,true)
      k.detail(2,()=>k.ball(doorX+a*.083,1.087,.32,.042,.055,.044,brass,copper,8,4))
    }
    lattice(k,-doorX,1.734,.058,width*.37,1.48,idx%3===1)
    if(idx%3!==2){
      k.box(doorX,2.674,.12,1.62,.36,.16,ink,wood)
      k.sign(doorX,2.674,.209,1.612,.36,['沽酒','绸庄','南货','书肆','渡头客舍'][Math.abs(idx)%5])
    }
    const beams=[-width*.49,width*.49,0]
    for(const x of beams){
      k.pole(x,0,.225,height,.096,timber)
      k.detail(2,()=>bracket(k,x,height-.119,.29,false,.65))
    }
    for(const x of [-width*.47,width*.47])k.pole(x,.01,.22,.35,.16,0x746858,stone,8)
    k.box(0,height-.062,.26,width,.238,.24,timber,wood)
    if(idx%2!==0)lantern(k,doorX+.911,height-.798,.771,.25)
    if(idx%3===0)lantern(k,-doorX,height-.762,.761,.227)
  }else{
    k.box(0,1.71,-4.52,width,3.54,.21,mainColor,plaster)
    teaRoom(k,height,width)
    for(const sign of [-1,1]){
      k.box(sign*width*.5,1.71,-2.4,.21,3.51,4.35,mainColor,plaster)
      lattice(k,sign*1.92,1.84,-4.365,1.18,1.82,true)
      bracket(k,sign*2.824,height-.144,.3,false,.79)
      k.pole(sign*2.83,.01,.21,height,.163,dark)
      k.box(sign*2.39,.433,-2.48,.44,.155,2.91,timber,wood)
      for(const z of [-1.27,-3.65])k.box(sign*2.39,.218,z,.33,.42,.18,dark,wood)
      lantern(k,sign*2.19,height-.76,.82,.33)
    }
    k.box(0,3.05,.18,width,.38,.51,timber,wood)
    k.box(0,3.091,.53,2.39,.563,.17,dark,wood)
    k.sign(0,3.091,.631,2.3,.514,'临水茶寮')
    k.box(2.88,2.197,1.06,.73,1.71,.055,0xe8cc8a,plaster)
    k.sign(2.88,2.25,1.1,.69,1.09,'茶',true)
    k.bar([2.88,3,.11],[2.88,3,1.41],.053,timber)
  }
  if(up){
    k.box(0,height+1.38,-2.79,width,2.81,5.58,mainColor,plaster)
    k.box(0,height+.23,.04,width,.268,.39,ink,wood)
    k.box(0,height+2.54,.04,width,.268,.39,timber,wood)
    for(const sign of [-1,1]){
      lattice(k,sign*width*.24,height+1.493,.05,width*.32,1.5,idx%4===0,false,true)
      k.box(sign*(width*.5-.062),height+1.29,.062,.124,2.46,.183,dark,wood)
    }
    k.box(0,height-.1,.68,width+.26,.151,1.47,0x563b2b,wood)
    // Rafters visible from a walking eye level beneath the projecting upper floor.
    for(let i=-9;i<=9;i++){
      k.detail(1,()=>k.box(i*width/19,height-.201,.804,.074,.085,1.18,0x845335,wood))
    }
    for(const z of [.397,1.213])k.box(0,height-.273,z,width+.18,.087,.084,0x64422e,wood)
    for(let i=0;i<23;i++)k.bar([width*(i/22-.5),height+.15,.14],[width*(i/22-.5),height-.03,1.45],.047,0x474c48,roof,4)
  }
  k.at(0,0,-2.1,0,()=>tiles(k,eave,width+.46,7.15,1.45,false,1))
}
function bankside(k:Kit,side:number){
  const paved=0x878478
  for(let j=0;j<12;j++){
    const z=j*5.39-27.24
    k.box(side*7.76,bank-.71,z,5.5,1.26,5.4,0x4c504a)
    for(let i=0;i<5;i++){
      for(let t=0;t<6;t++){
        const q=z+(t-2.5)*.9
        k.slab(side*(5.646+i*1.067),bank,q,1.05,.889,tint(paved,k.random()*.21+.86),wet)
      }
    }
    for(let i=0;i<5;i++){
      const v=z+(i-2)*1.079
      k.box(side*5.18,bank-.096,v,.38,.237,1.062,tint(0xa59c85,.8+k.random()*.21))
      k.box(side*5.09,bank-.42,v,.26,.388,1.072,tint(0x6a675a,.8+k.random()*.21))
    }
    if(j%4===3)k.finish()
  }
  for(let i=-5;i<=4;i++){
    const tea=side===-1&&i===0
    const z=3.38+i*5.97
    k.at(side*9.971,bank,z,-side*Math.PI*.5,()=>house(k,5.938,tea?3.41:3.14+.23*k.random(),tea||k.random()>.34,i+(side===1?5:0),tea))
    // Walking eyes are often less than two metres from a facade. Do
    // not give the detail level of its tea room to the adjacent shop.
    k.finish()
  }
}
export function riverStage(k:Kit){
  // Keep the space below the water clear for the reflected camera.
  k.slab(-12,bank-.012,3.4,5.8,6.1,0x966c42,wood)
  for(let i=0;i<13;i++)k.slab(-12.336,bank+.008,3.4+.443*(i-6),4.51,.433,tint(0x906042,.83+.26*k.random()),wood)
  k.finish()
  for(const b of bridges)k.at(0,0,b,0,()=>bridge(k,b<0))
  for(const a of [-1,1]){
    k.finish()
    bankside(k,a)
    for(const z of [-22.2,22.2]){
      k.at(a*7.53,bank,z,z<0?0:Math.PI,()=>{
        for(const x of [-1.94,1.94])k.pole(x,0,0,.99,.13,timber)
        k.box(0,.71,0,4.03,.122,.14,timber,wood)
        k.box(0,.28,0,4.03,.085,.12,dark,wood)
      })
    }
  }
  k.finish()
  for(const o of props.river){
    k.at(o.x,bank,o.z,o.x>0?-Math.PI/2:Math.PI/2,()=>{
      if(o.kind==='tree')tree(k,false,.89+k.random()*.33,false,o.z)
      if(o.kind==='lamp')standingLamp(k,0,0,0,false)
      if(o.kind==='basket')basket(k)
      if(o.kind==='bamboo')screenBamboo(k)
      if(o.kind==='table')teaTable(k,'teapot')
      if(o.kind==='stele'){
        k.box(0,.16,0,1.28,.32,.79,0x695f53)
        k.box(0,1.16,0,1.056,1.83,.43,0x84816c)
        k.box(0,1.17,.21,.78,1.47,.027,0x4f4e40)
        k.sign(0,1.17,.239,.627,1.445,'水驿')
        k.box(0,2.13,0,1.28,.19,.63,0x565950)
      }
    })
    if(o.kind==='tree'||o.kind==='table'||o.kind==='basket'||o.kind==='stele'||o.kind==='bamboo'||o.kind==='lamp')k.finish()
  }
  for(const [x,z] of [[-4.427,5.81],[4.449,-.81],[4.46,10.88],[-4.393,-9.4]]){
    shallows(k,x,z)
    k.finish()
  }
  k.finish()
  for(const [x,z] of [[-4.87,8.33],[-4.91,13.67],[4.91,7.65],[4.79,9.29],[4.822,-14.021],[4.823,-18.22]])k.pole(x,-.15,z,1.3,.085,timber)
  for(const a of [-1,1]){
    const z=a<0?8.33:-17.99
    k.bar([a*4.87,1.05,z],[a*5.1,.84,z-.7],.017,brass,wood,5)
    k.box(a*5.04,.425,z+1.58,.93,.31,2.83,0x716252,wet)
  }
  k.finish()
  for(const side of [-1,1]){
    for(let j=0;j<9;j++){
      const x=(j-4)*8.48+3.64
      k.at(x,0,side*(34.6+7*k.random()),side>0?Math.PI:0,()=>{
        const h=3.27+k.random()*4.12
        k.box(0,h*.5,0,8.3,h,7.9,0xa59e89,plaster)
        tiles(k,h,9,9,2.1,false,0)
        for(let i=-1;i<=1;i++)k.box(i*1.925,h-1.436,4.04,1.321,1.85,.08,0x454238,wood)
      })
      distantPines(k,x+.88,0,side*(32.8+9*k.random()),4+k.random()*9,false)
      if(j%3===2)k.finish()
    }
    k.at(side*7.36,4.3,side*41.8,.1,()=>{
      for(let i=0;i<5;i++){
        const r=5.7-i*.72
        k.box(0,i*2.77,0,r,3.04,r,0x493f32,wood)
        tiles(k,i*2.77+1.15,r+3.14,r+3.14,1.69,false,0)
      }
      k.pole(0,13.27,0,3.37,.31,brass,copper,8,.03)
    })
    k.finish()
  }
}
