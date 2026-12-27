import type {Facet} from './knowledge'

// Modern index labels, never translations of the quotations. Chinese labels
// are the existing graph keys. The two Wenyuan names need their written forms.
export const glossary:Record<Facet,Record<string,string>>={
  person:{
    王子猷:'Wang Ziyou',戴安道:'Dai Andao',陆羽:'Lu Yu',张继:'Zhang Ji',隋炀帝:'Emperor Yang of Sui',
    渠工:'Canal workers',漂母:'The washerwoman',韩信:'Han Xin',汉文帝:'Emperor Wen of Han',张释之:'Zhang Shizhi',
    蔺相如:'Lin Xiangru',秦王:'King of Qin',赵王:'King of Zhao',两国御史:'The two court scribes',工匠:'Artisans',
    缇萦:'Tiying',太仓公:'Taicang Gong',谢太傅:'Grand Tutor Xie',谢朗:'Xie Lang',谢氏兄女:'Xie’s niece',
    范钦:'Fan Qin',朱彝尊:'Zhu Yizun',全祖望:'Quan Zuwang',范氏二子:'Two sons of the Fan family',王世贞:'Wang Shizhen',
    钱大昕:'Qian Daxin',张芭堂:'Zhang Batang',苇舟:'Weizhou',弘历:'Hongli'
  },
  place:{
    山阴:'Shanyin',剡:'Shan',煮茶法未指一地:'No specific site',姑苏:'Gusu',寒山寺:'Hanshan Temple',通济渠:'Tongji Canal',
    板渚:'Banzhu',淮河:'Huai River',史传中的城下水边:'Bank by the city',中渭桥:'Zhongwei Bridge',
    渑池:'Mianchi',史载拟建露台:'Proposed terrace',长安:'Chang’an',谢氏家中:'Xie family home',
    宁波:'Ningbo',天一阁:'Tianyi Pavilion',文源阁:'Wenyuan Ge (源)',文渊阁:'Wenyuan Ge (淵)'
  },
  object:{
    乌篷船:'Canopied boat',船灯:'Boat lantern',茶盏:'Tea bowl',水壶:'Kettle',悬铃:'Hanging bell',客船:'Passenger boat',
    水驿碑:'Post station stele',船只:'Boats',竹篮:'Bamboo basket',饭食:'Food',宫灯:'Palace lantern',御道:'Imperial avenue',
    陶缶:'Earthenware jar',击具:'Beater',石阶:'Stone steps',重檐:'Double eaves',木梁:'Timber beam',书案:'Desk',卷轴:'Scroll',
    梅枝:'Plum branch',月窗:'Round window',盐:'Salt',柳絮:'Willow fluff',藏书:'Book collection',藏书楼:'Library',
    抄本:'Manuscript copy',书目:'Catalogue',回信:'Reply',拓本:'Rubbing',题签:'Label',碑目:'Stele catalogue',水池:'Pond'
  },
  period:{
    东晋:'Eastern Jin',唐:'Tang',隋:'Sui',秦末汉初:'Late Qin, early Han',西汉:'Western Han',战国:'Warring States',明:'Ming',清:'Qing'
  },
  event:{
    雪夜访友:'A visit in the snow',候汤煮茶:'Boiling water for tea',枫桥夜泊:'Night at Maple Bridge',
    开通济渠:'Digging the canal',漂母饭信:'A meal for Han Xin',惊马案:'The startled horse',渑池会:'Mianchi meeting',
    文帝止建露台:'A cancelled terrace',缇萦上书:'Tiying’s petition',谢家咏雪:'Talking about snow',
    天一阁聚书:'Collecting at Tianyi',序文述宁波藏书:'A Ningbo preface',追记建阁:'Dating the library',
    分书转述:'A reported division',购书与抄书:'Buying and copying',书目互补提议:'Comparing lists',
    重读回信:'Rereading a reply',全祖望编目:'Quan’s catalogue',入藏题签:'Acquisition labels',
    同好往来:'Visits by collectors',钱大昕等编目:'Qian and his team',取天一阁式:'Following Tianyi'
  },
  theme:{
    去与留:'Stay or leave',行旅:'Travel',选择:'Choice',看见细微:'Noticing details',候时:'Timing',手艺:'Craft',
    听见远方:'Sound at a distance',乡愁:'Homesickness',共同生活:'Living together',劳作:'Work',取舍:'Trade-offs',
    如何回应:'How to respond',感念:'Gratitude',传递:'Passing things on',公正:'Justice',权力:'Power',
    记录:'Keeping records',家庭:'Family',比喻:'Metaphor',传承:'Inheritance',范钦与藏书:'Fan Qin’s library',
    建筑:'Architecture',分与不分:'Dividing an estate',借抄与往来:'Lending and copying',
    为后人编目:'Cataloguing for others',一池与一阁:'Pond and pavilion'
  }
}
export const indexHeading:Record<Facet,string>={
  person:'People',place:'Places',object:'Objects',period:'Periods',event:'Events',theme:'Themes'
}
export function englishIndex(type:Facet,label:string){
  return Object.hasOwn(glossary[type],label)?glossary[type][label]:undefined
}
