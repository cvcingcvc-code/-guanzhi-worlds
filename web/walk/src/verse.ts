/** The nine suggested pairs have stable IDs. Ink is a line the player chose
 * to write and explicitly saved. No markup, attributes or control characters. */
export const beginnings=['千片梨花','一群白蝶','满天碎玉']
export const endings=['绕灯飞','落满阶','过朱门']
export const isPair=(key:unknown):key is string=>typeof key==='string'&&/^line[0-2][0-2]$/.test(key)
export const isInk=(key:unknown):key is string=>typeof key==='string'&&/^ink:[\p{Unified_Ideograph}〇]{5}(?:[\p{Unified_Ideograph}〇]{2})?$/u.test(key)
export const isLine=(key:unknown):key is string=>isPair(key)||isInk(key)
export function line(key:unknown){
  if(isInk(key))return key.slice(4)
  return isPair(key)?beginnings[Number(key[4])]+endings[Number(key[5])]:''
}
export const authorship='玩家选配 · 当代拟句'
export const creditFor=(key:string)=>isInk(key)?'玩家自题 · 当代拟句':authorship
