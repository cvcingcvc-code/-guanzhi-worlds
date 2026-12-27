/** A family question can have several reasonable readings. This only
 * orders the five prompts. The player chooses which story path to take. */
export type Lens='succession'|'effort'|'gift'|'practice'|'freedom'
const family=/子女|孩子|下一代|后代|后人|晚辈|闺女|女儿|儿子|娃|父母|父辈|祖辈|孙辈|子侄|小辈|外孙|孙儿|祖父|祖母|家父|爸妈|上一[代辈]|老一辈|两代|这[一辈]*代|亲人|小孩|家人|长辈|子孙|父亲|母亲|后辈|孙子|孙女|长子|长女/
const generation=/下一代|后代|后人|后辈|祖辈|孙辈|祖[父母]|父辈|爸妈|爷爷|奶奶|父母|上一[代辈]|老一辈|长辈|两代|这[一辈]*代/
const awareness=/看见|懂得|知道|明白|理解|记得|体谅|体会|记住|懂[点些]?|读懂/
const business=/事业|生意|公司|家业|家族|厂[子里]?|小店|作坊|摊子|铺子|家里|祖业|企业|品牌|字号|老铺|门店|店铺|店面|铺面|家店|小馆/
// Family + livelihood + disagreement can imply succession with no verb
// for inheritance. An empty office or someone alone at home cannot.
const livelihood=/事业|生意|工厂|厂[子里]?|公司|小店|门店|作坊|摊子|家业|祖业|店铺|老字号|家店|铺子?|企业|品牌|买卖/
const conflict=/不想|不愿意?|不肯|不打算|不乐意|另有|有分歧|不感兴趣|冲突|意见不一|不同打算/
const choice=/接手|接管|来接|接着干|谁来(经营|管)|(?:没人|无人|不愿意?|不乐意|不想|不肯).{0,4}接(?!送|车|人|电)/
// Transfer of responsibility, not delivery of an unrelated object.
const handover=/(?:事业|公司|企业|生意|摊子|家业|家产|老?铺子?|经营权|商铺|小店|作坊|厂子|祖业)(?:该|想|要|应|能|可以|怎么|是否|还|不|准备|放心){0,5}(?:交给|交到|交由|传给|托付给)|交给.{1,9}(?:接手|经营|接班|掌管)|\bhand (?:over )?(?:the |my |our )?(?:family )?(?:business|company)\b/
const passToFamily=/交给(?:下一代|后人|后代|子孙)|(?:家书|手艺|本事|经验|技艺).{0,5}交给/
const kin=/\b(parents?|grandparents?|child(?:ren)?|daughters?|sons?|kids?|generations?|descendants?|family)\b/
const trade=/\b(?:take over|run (?:it|the shop)|take charge)\b/
const inherit=/接班(?!长)|继承人|子承父业|家业|家风|祖业|家族.{0,5}(继|分|交|管)|继承.{0,4}(事业|企业)|传承|传下去|失传|家传|传统.{0,4}(延续|传)|\b(inherit\w*|legacy|succession|family tradition\w*|pass (something )?(on|down))\b/
const craft=/手艺|手工|失传|技艺|家传|传统|老规矩|非遗|秘方|本事|\b(craft|recipe|skill|tradition|trade)s?\b/
const effort=/辛苦|付出|努力|心血|来路|辛劳|不容易|打拼|辛酸|苦心|\b(hard work|efforts?|sacrifices?|worked hard|work behind)\b/
const keepsake=/留给|留下|留些|交给|交到|传什么|礼物|传下|\b(leave|legacy|pass (something )?(on|down))\b/
const responsibility=/接班|家业|接手|接管|继承|子承父业|家族|不肯接|接.{0,4}公司|\b(inherit\w*|succession|take over|run the (family )?business)\b/
const agency=/让我.{0,7}(接班|继承|接手|接管)|父母.{0,10}(逼|让我|叫我|坚持)|不想走.{0,5}路|我自己.{0,4}(自由|选择)|自由选择|不同的路|另有志向|自己的(梦想|想法|打算|追求|方向|事业|路)|另有打算|自己(?:来)?选|尊重.{0,10}(决定|选择|意愿)|不照.{0,4}路|逼我|(?:自己|独自|独立).{0,3}(?:闯|打拼|试一试|创业|发展)|另谋出路|\b(my own (?:path|way|dream|choice)|give .{1,12} (?:a |the )?choice|pressure me|force me)\b/
export const pressure=(s:string)=>/不(?:想|会|愿意?|要|该|能).{0,7}(?:逼|强迫|勉强|强求|硬塞|强加)|(?:不要求|不指望|不强求|不是要|不是让).{0,6}(?:接班|接手|继承)/.test(s)

// Separate intergenerational stakes from merely mentioning a relative.
// A child accompanying the player to a poem, or homework handed in,
// should not create a family journey.
function relativeTakingOver(s:string){
  // A named relative returning to take responsibility is a common
  // ellipsis for succession. Passing a concrete object is not.
  return family.test(s)&&/(?:不愿意?|不肯|没打算|不打算|不准备|想|拒绝|不想|没能).{0,4}(?:回来|回家|回乡|回去|返乡)(?:接手|接管|掌管)(?:了|吗|啊|呢|吧|的事|$|[,.!?])/.test(s)
}
function legacyGift(s:string){
  if(!family.test(s))return false
  // The relative is the recipient. Do not mistake a child's memory or
  // the time reserved for a visit for something passed to a new generation.
  if(/留(?:下|给|出).{0,6}(?:分钟|小时|天时间|点时间)|买.{0,7}礼物/.test(s))return false
  const leaves=/留给|留下|留些|留点|传给|传下/.test(s)
  if(leaves&&/(?:后人|后代|子孙)的(?:古?建[筑物]|园林|画|诗|遗迹|史料)/.test(s))return false
  if(/留给|传给/.test(s)&&family.test(s.split(/留给|传给/).at(-1)??''))return true
  if(/给.{1,10}留(?:点|些|下)|交到.{1,8}手|传下|留住|守住|继承|延续/.test(s))return true
  return generation.test(s)&&(/礼物|留(?:点|些|下).{0,3}(什么|哪些|哪样)/.test(s))
}
export function familyConcern(s:string){
  if(inherit.test(s)||handover.test(s)||passToFamily.test(s)||legacyGift(s)||relativeTakingOver(s))return true
  if(livelihood.test(s)&&/(?:钥匙|招牌|印章|账本|衣钵|摊子|担子).{0,6}(?:谁来接|交给谁|交到谁|无人接|没人接|没处交|没地方交|交不出去|没人管)/.test(s))return true
  if(business.test(s)&&choice.test(s)||(family.test(s)||/家里/.test(s))&&livelihood.test(s)&&conflict.test(s))return true
  if(family.test(s)&&effort.test(s)&&(generation.test(s)||awareness.test(s)))return true
  return kin.test(s)&&(trade.test(s)||/\b(?:appreciate|understand|recognize|remember)\b/.test(s)&&effort.test(s))
}
export function lens(s:string):Lens|undefined{
  if(agency.test(s)||pressure(s))return 'freedom'
  if(effort.test(s))return 'effort'
  if(craft.test(s))return 'practice'
  if(handover.test(s))return 'succession'
  if(keepsake.test(s))return 'gift'
  if(responsibility.test(s))return 'succession'
  if(generation.test(s)&&awareness.test(s))return 'effort'
}
