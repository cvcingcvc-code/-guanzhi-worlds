import {citations,volumes,type FanId} from './editions'

// English passages are signed as modern reading notes, never transcriptions.
// The evidence class belongs to each claim, even within the same essay.
export type Key='keeper'|'continuity'|'circulation'|'catalogue'|'buildings'
export const lines={
  keeper:['范钦与藏书','The collector'],
  continuity:['分与不分','Keeping a collection together'],
  circulation:['借抄与往来','Copies and correspondence'],
  catalogue:['为后人编目','Cataloguing for others'],
  buildings:['一池与一阁','Pond and pavilion']
} as const
type Annotation=[Key,string,string,string,string]
const reading:Record<FanId,Annotation>={
  'fan.identity':['keeper','聚书天一阁','A library takes shape','Local gazetteer quoting a county history','The Zhejiang gazetteer names Fan Qin as a collector at Tianyi Pavilion. This is the gazetteer’s account. We have not independently collated its county source.'],
  'fan.place':['keeper','书在宁波','A name on the map','Qing essay','A preface by Zhu Yizun links Ningbo with the library. The visitor in the passage is the subject of the preface. It tells us nothing about access today.'],
  'fan.origin':['keeper','始于何时','When did it begin?','Later account','Quan Zuwang places the beginning in the Jiajing reign of the Ming. The passage gives no exact date for the completion of the present building.'],
  'fan.copy':['circulation','购来，也抄来','Buying and copying','Later account','Quan Zuwang describes how Fan Qin acquired books and made copies. This phrase alone cannot date an exchange.'],
  'fan.pool':['buildings','阁前一池','A pond in front','Later account','Quan writes that the library and its pond drew on the idea of water restraining fire. This Qing interpretation of a Ming building is neither Fan’s own statement nor a fire safety report.'],
  'fan.letter':['circulation','互补所缺','What is missing?','Reply to a letter','Wang Shizhen welcomes the idea of sharing catalogues to fill gaps. The reply does not prove that books actually changed hands. A later count in the letter describes Wang’s own library.'],
  'fan.gossip':['continuity','谁说书不可分','Who says the books must stay together?','Reported speech','Quan introduces a story about two sons dividing the estate with the words “I have heard”. It cannot establish the wording of a will or the sons’ motives.'],
  'fan.rubbings':['catalogue','散如棼丝','Sorting a tangle','First-person account','Quan describes sorting a group of ink rubbings and appending a catalogue. The rubbings were impressions taken from inscriptions, distinct from the stones.'],
  'fan.labels':['catalogue','题签上的时间','Two kinds of date','Report on objects seen','According to Quan, Fan noted when he acquired items. An acquisition date differs from the date on the original inscription.'],
  'fan.team':['catalogue','一同看碑帖','Working together','First-person account','Qian Daxin describes visits with Zhang Batang and Weizhou, a descendant of the Fan family. A full family tree would need additional sources.'],
  'fan.record':['catalogue','拂尘、翻检、去重','Checking for duplicates','First-person account','Qian and his companions examined and sorted entries. Removing duplicates in a catalogue does not imply destroying original objects.'],
  'fan.sort':['catalogue','俾后来有考','For those who follow','First-person account','The catalogue orders inscriptions by date and records names connected with composing and writing them. Its count concerns inscriptions, not the number of books in the library.'],
  'fan.link':['circulation','后人如何读信','A later reader','Later interpretation','Qian read Wang’s note as an agreement to lend books for copying. Qian’s interpretation and the words of Wang’s reply must be read separately.'],
  'fan.imitation':['buildings','取其阁式','A model for other libraries','Imperial account','The Qianlong Emperor writes of ordering the library design to be studied for storing the Complete Library of the Four Treasuries. No identity of present-day buildings follows from that.'],
  'fan.wenyuan':['buildings','两座同音的阁','Two pavilions with similar names','Imperial account','The account of Wenyuan Ge (文淵閣) links its form to Tianyi Pavilion and directs readers to an essay on Wenyuan Ge (文源閣). The two names do not refer to a single structure.']
}
export function fanSource(id:FanId){
  const c=citations[id]
  const [topic,title,enTitle,enKind,en]=reading[id]
  const {edition,revision,sha256}=volumes[c.key]
  const work=c.key.split('_')[0]
  const url=`https://github.com/kanripo/${work}/blob/${revision}/${c.key}.txt#L${c.lines[0]}-L${c.lines[1]}`
  return {...c,id,topic,title,enTitle,enKind,en,edition,revision,sha256,url}
}
export const fanSources=(Object.keys(citations) as FanId[]).map(fanSource)
export type FanSource=ReturnType<typeof fanSource>
