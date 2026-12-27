// Elevation for map mode. The bank, bridge and the bow stay clear of
// the listening points in both wide and tall layouts. No map coordinates
// or postcard photographs imply a historical reconstruction.
export function inkRiver(w:number,h:number){
  const wide=w>h*1.2
  const r=Math.min(w,h*(wide?.91:1.04)),x=w*(wide?.66:.52),y=h*.26
  const light='#f4d49b'
  const field=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('')
  const streaks=field(135,i=>{
    const t=(i*.2737)%1
    const px=w*(i*.618%1),py=y+t*t*h*.64
    return `<path d="M${px} ${py}q${r*(.02+t*.035)} -2 ${r*(.034+t*.071)} 0" opacity="${.07+.11*t}"/>`
  })
  const arch=`<g transform="translate(${x} ${y}) scale(${r*.001})">
    <path d="M-590 0V-11Q0 -256 590 -11V10H198C109 -97 -109 -97 -198 10H-590Z" fill="#213a40"/>
    <g fill="none" stroke="${light}" stroke-width="2">
      <path d="M-504 -61Q0 -274 504 -61M-500 -43Q0 -246 500 -43M-211 2C-110 -118 110 -118 211 2"/>
      ${field(23,i=>{
        const a=(i-11)*43,b=-140+.00041*a*a
        return `<path d="M${a} ${b}v-38" stroke-width="5"/>`
      })}
      <path d="M-500 -71Q0 -269 500 -71" stroke-width="7"/>
    </g>
    <path d="M-320 -55v-134m-28 11h55" stroke="${light}" stroke-width="4"/>
    <rect x="-362" y="-171" width="30" height="44" rx="11" fill="${light}"/>
  </g>`
  return `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" width="100%" height="100%">
    <defs>
      <linearGradient id="wash" x2="0" y2="1">
        <stop stop-color="#1c3542"/>
        <stop offset=".256" stop-color="#81a5a2"/>
        <stop offset=".26" stop-color="#365b61"/>
        <stop offset="1" stop-color="#0a242a"/>
      </linearGradient>
      <radialGradient id="mist"><stop stop-color="#e5c48a" stop-opacity=".34"/><stop offset="1" stop-color="#ecdca2" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#wash)"/>
    <circle fill="${light}" cx="${x+r*.217}" cy="${y-r*.164}" r="${r*.056}"/>
    <path fill="#233c428f" d="M0 ${y}V${y*.7}Q${x*.6} ${y*.68} ${x} ${y} Q${x*1.65} ${y*.78} ${w} ${y*.64}V${y}Z"/>
    <ellipse cx="${x-r*.347}" cy="${h*.414}" rx="${r*.13}" ry="${h*.36}" fill="url(#mist)"/>
    ${arch}<g transform="translate(0 ${y*1.49}) scale(1 -.49)" opacity=".23">${arch}</g>
    <g stroke="#d5eedf" fill="none">${streaks}</g>
    <g transform="translate(${w} ${h*.68}) scale(${r*.001})" stroke="#d3b274" fill="#152e34" stroke-width="3">
      <path d="M9 148Q-211 111 -354 -55Q-209 24 11 -39Z"/>
      <path d="M-312 -31Q-173 53 0 114M-195 -11Q-186 -143 -102 -135Q-28 -126 -40 49M-130 -27Q-120 -153 -38 -134Q27 -96 26 7"/>
      <path d="M-247 -28l-113 95" stroke-width="8"/>
    </g>
  </svg>`
}
