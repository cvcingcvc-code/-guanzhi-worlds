import type {ObjectStudy,Brew} from './practice'

// The same observation clues remain legible without WebGL, even when the context
// is lost halfway through an exercise. No separate asset request is necessary.
export function paperView(id:ObjectStudy,level:number,brew:Brew){
  const tea=id==='tea',n=level===1?7:level===2?50:63
  const beads=Array.from({length:n},(_,i)=>{
    const a=i*(level===2?Math.PI*2/n:2.399)
    const fraction=level===2?.927:Math.sqrt((i+.46)/n)*(level===1?.41:.89)
    const x=176+98*Math.cos(a)*fraction,y=92+43*Math.sin(a)*fraction
    const r=level===1?3.8:level===2?2.5+i%3*.5:3+i%5
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" stroke="#efffed" fill="#b2dace" fill-opacity=".28"/>`
  }).join('')
  const foam=brew==='froth'?Array.from({length:46},(_,i)=>{
    const x=105+141*i/46,y=87+8*Math.sin(i*.2)+Math.sin(i*3.8)*7
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${3+i%4}" fill="#ffefbd" opacity=".79"/>`
  }).join(''):''
  return `<svg aria-hidden="true" viewBox="0 0 352 240" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient id="ware"><stop stop-color="#773a21"/><stop offset=".24" stop-color="#dda260"/><stop offset=".7" stop-color="#ac532b"/><stop offset="1" stop-color="#502015"/></linearGradient>
      <linearGradient id="bronze"><stop stop-color="#142f2b"/><stop offset=".25" stop-color="#668a6c"/><stop offset=".67" stop-color="#314e42"/><stop offset="1" stop-color="#162d2a"/></linearGradient>
    </defs>
    <ellipse cx="176" cy="215" rx="103" ry="12" fill="#000" opacity=".2"/>
    ${tea?`<g stroke="#ce9d56" stroke-width="3">
      <path fill="url(#bronze)" d="M89 159q-2 26 18 44q63 23 138 0q20-18 18-44Z"/>
      <ellipse cx="176" cy="168" rx="86" ry="28" fill="#952d16"/>
      <g stroke="#ffbc55" fill="#ec6b25">${Array.from({length:level*6},(_,i)=>`<circle cx="${112+128*i/(level*6-1)}" cy="${174+14*Math.sin(i*Math.PI/(level*6-1))}" r="6"/>`).join('')}</g>
      <path d="M76 92C20 57 16 136 79 124M276 92C332 57 336 136 273 124" stroke-width="9"/>
      <path fill="url(#bronze)" d="M67 90Q67 175 176 175T285 90Z"/>
      <path d="M75 119Q163 182 277 119M80 133Q169 193 272 133" stroke-width="2"/>
      <ellipse cx="176" cy="88" rx="109" ry="54" fill="#513326" stroke-width="5"/>
      <ellipse cx="176" cy="92" rx="100" ry="46" fill="${brew==='water'?'#387470':'#95813b'}" stroke-width="1.4"/>
    </g>
    ${level===3?'<path d="M85 89q22-27 44 0t44 0t44 0t44 0M97 104q19-22 38 0t38 0t38 0t38 0" stroke="#c6e8cb" stroke-width="4"/>':''}
    ${beads}${foam}`:`<g stroke="#f4b875" stroke-width="2">
      <path d="M124 54Q66 28 96 89M200 54Q258 28 228 89" stroke="#a45332" stroke-width="12"/>
      <path d="M128 26v17C44 81 92 174 126 206Q162 213 198 206C232 174 280 81 196 43V26Z" fill="url(#ware)"/>
      <ellipse cx="162" cy="27" rx="38" ry="9" fill="#421d17" stroke-width="5"/>
      <path d="M86 96Q162 114 238 96L238 118Q162 136 86 118Z" fill="#50261a"/>
      <path d="M90 106l13-5 15 10-15 7Zm32 6 16-7 17 8-17 8Zm47 1 17-8 16 7-16 9Zm37-2 15-10 13 5-13 12ZM91 134Q162 154 233 134M96 143Q162 163 228 143"/>
      <g transform="rotate(-12 281 163)"><path d="M281 76v96" stroke="#dc9144" stroke-width="10"/><circle cx="281" cy="69" r="12" fill="#7a3819"/><path d="M275 95h12m-12 6h12m-12 53h12m-12 6h12"/></g>
    </g>`}
  </svg>`
}
