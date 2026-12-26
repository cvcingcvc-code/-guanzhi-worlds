/** Themes are editorial pairings of existing tales, not a catalogue of real
 * attractions. An unsupported request must never silently pick a different tale. */
export const themes=[
  {id:'choice',title:'去与留',cue:'什么值得走一夜，什么又值得停下来？',pins:['boat','terrace'],
    readings:['王子猷为什么到门前却不进？','汉文帝为什么停下造台的打算？']},
  {id:'listening',title:'听见远方',cue:'声音穿过水面，也走进史书。是谁听见，又是谁记录？',pins:['bell','drum'],
    readings:['在客船上听，钟声从哪里来？','在会盟的记述中，缶声成了谁的证词？']},
  {id:'attention',title:'看见细微',cue:'借水与雪，练习辨别那些很快会过去的细节。',pins:['tea','catkin'],
    readings:['看水怎样从细声小泡走向翻涌。','把盐与柳絮放到风里，比较两种比喻。']},
  {id:'care',title:'如何回应',cue:'面对身边人的难处，一饭与一封书信会带来什么？',pins:['rice','letter'],
    readings:['漂母多日分饭，期待什么回应？','缇萦如何把父亲的处境写给皇帝？']},
  {id:'common',title:'共同生活',cue:'从河道到御道，什么把人连在一起？',pins:['canal','law'],
    readings:['顺着水路找寻开渠的人。','走上御道，听张释之谈法的尺度。']}
] as const
export type Theme=typeof themes[number]
export const getTheme=(id:unknown)=>themes.find(t=>t.id===id)
