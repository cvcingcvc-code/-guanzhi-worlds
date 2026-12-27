import {Kit,wood,robe,copper,tint,type V} from './kit'
import {brass} from './craft'
import {TAU} from './places'

// A cord from the waist takes the weight, below the book. The neck
// has a small independent swing following the traveller's stride.
export const hitch:V=[.209,1.002,.229]
export function loop(k:Kit){
  const belt:V=[.114,1.023,.113],eye:V=[.157,1.022,.149]
  k.bar(belt,eye,.014,0x76452c,robe,8)
  k.ball(...eye,.017,.017,.016,brass,copper,8,4)
  for(const d of [-1,1]){
    const turn:V=[.192,.999,.184+d*.008]
    k.bar(eye,turn,.005,0x923926,robe)
    k.bar(turn,hitch,.005,0xac482d,robe)
  }
}

export function flask(k:Kit){
  const shape=[
    [-.255,0,0x8e4927],[-.252,.033,0xb36a27],
    [-.242,.052,0xb8732b],[-.227,.064,0xcb7c29],
    [-.212,.072,0xdb8529],[-.191,.076,0xe2983b],
    [-.173,.075,0xe7a43f],[-.155,.07,0xe9a947],
    [-.131,.054,0xd78a34],[-.118,.036,0xb75a1d],
    [-.109,.032,0xa55c22],[-.096,.043,0xcc7831],
    [-.076,.05,0xe09434],[-.061,.049,0xe4a03f],
    [-.043,.041,0xe8ad55],[-.029,.025,0xd38d31],
    [-.016,.02,0xad6529],[-.012,.014,0x834721]
  ]
  k.rings(14,shape.length,wood,(j,i)=>{
    const [y,r,c]=shape[j],a=TAU*i/14
    const v=r*(1+.024*Math.cos(5*a+.41*j))
    const x=.0077*Math.sin(y*11)
    return [[x-v*Math.sin(a),y,v*Math.cos(a)],tint(c,.982+.047*Math.sin(3*a+.4*j))]
  })
  // Turned neck and a red-brown wooden stopper.
  k.pole(0,-.026,0,.018,.022,0x74391d,wood,12,.019)
  k.pole(0,-.015,0,.008,.0225,brass,copper,12)
  k.pole(0,-.007,0,.012,.013,0x793b26,wood,10,.015)
  k.ball(0,.004,0,.015,.006,.015,0x5b2e1e,wood,10,4)
  // Crossed strands around the natural waist of the gourd.
  const red=0xa83022
  for(const d of [-1,1]){
    k.lathe(-.007,-.111+d*.004,0,[[-.003,.036],[0,.038],[.003,.036]],d<0?red:brass,d<0?robe:copper,14)
    k.bar([0,0,0],[.003+d*.023,-.014,.006],.0045,red,robe)
    k.bar([.003+d*.023,-.014,.006],[-.011+d*.051,-.076,.013],.0045,red,robe)
    k.bar([-.011+d*.051,-.076,.013],[-.005+d*.022,-.11,.029],.0045,red,robe)
    k.bar([-.005+d*.022,-.11,.029],[-.006,-.111,.039],.0036,red,robe)
  }
  k.ball(-.006,-.109,.038,.011,.01,.008,brass,copper)
  k.bar([-.006,-.11,.037],[-.012,-.145,.074],.0045,red,robe)
  k.ball(-.011,-.149,.075,.007,.007,.006,0x1f776b,copper,7,4)
  k.bar([-.011,-.155,.076],[-.022,-.198,.089],.004,red,robe,7,.012)
}
