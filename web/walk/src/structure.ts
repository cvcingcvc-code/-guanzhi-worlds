import type {V} from './kit'
import type {Observation} from './culture'

export type Member={name:string;at:V;cue:string;learn:string;close:Observation}
export const outlook:Observation={
  name:'从柱身到檐下',cue:'找一根朱柱。顺着它往上看，木件怎样从柱顶一层层伸到屋檐？',
  from:[5.41,5.03,-14.41],aim:[8.23,7.281,-17.81],fov:42
}

// World coordinates on the east wing. These points are checked against
// the authored woodwork, not screen positions on a fixed image.
export const members:Member[]=[
  {
    name:'朱柱',at:[7.997,6.449,-18.164],
    cue:'朱红色的柱子是竖着的。柱身到哪里才开始变宽？',
    learn:'沿柱向上看。细金线环绕柱身，柱顶接着向两边展开的木件。',
    close:{name:'沿柱上望',cue:'顺着金线看柱头。',from:[7.42,4.73,-16.357],aim:[7.997,6.857,-18.207],fov:43}
  },
  {
    name:'柱头承托',at:[7.453,7.623,-17.341],
    cue:'找找柱顶伸出来的短木，数一数这里的颜色。',
    learn:'青色木件向外挑，朱色小块垫在其上。上下、内外的木件交错，柱头看起来就比柱身宽了。',
    close:{name:'绕到柱旁',cue:'看木件在柱头如何交错。',from:[5.977,7.163,-16.47],aim:[7.521,7.711,-17.689],fov:37}
  },
  {
    name:'檐椽',at:[9.555,7.804,-16.741],
    cue:'在檐下找一排朝外的细长木件，看看它们的端头。',
    learn:'这一排细木从里向外伸，端头沿着檐口排开。试试从斜下方数过几根，再看靠近屋角的地方。',
    close:{name:'斜望檐口',cue:'辨认一根根椽子。',from:[8.023,6.953,-15.927],aim:[9.551,7.81,-16.963],fov:32}
  }
]
