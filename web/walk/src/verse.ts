/** Player-selected metaphors. None of these phrases are presented as ancient quotations. */
export const beginnings=['千片梨花','一群白蝶','满天碎玉']
export const endings=['绕灯飞','落满阶','过朱门']
export const isLine=(key:unknown):key is string=>typeof key==='string'&&/^line[0-2][0-2]$/.test(key)
export const line=(key:string)=>isLine(key)?beginnings[Number(key[4])]+endings[Number(key[5])]:''
export const authorship='玩家选配 · 当代拟句'
