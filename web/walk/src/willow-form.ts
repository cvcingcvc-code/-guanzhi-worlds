import type {V} from './kit'

// The local +Z axis points out from either quay toward the canal.
// Preserve the roots on the walk map. Let the trunk bow away from the
// towpath before it forks, even for a short tree. This profile also
// defines the occluder used by ground taps and story markers.
export type Stem={at:V;r:number}
export function willowStem(z:number):Stem[]{
  const pull=Math.sin(z*2.26),curl=Math.cos(z*6.15)
  const lean=.746+.081*curl
  return [
    {at:[0,-.058,0],r:.319},
    {at:[.033*pull,.27,.031],r:.253},
    {at:[.066*pull,.726,.192],r:.221},
    {at:[.136*pull,1.169,.457],r:.201},
    {at:[.167*pull,1.601,lean],r:.175},
    {at:[.172*pull,1.928+.08*pull,lean+.087],r:.18},
    {at:[.164*pull+.15,2.33+.119*pull,lean+.083*curl],r:.167},
    {at:[.43+.19*pull,2.65+.152*pull,lean-.14],r:.152},
    {at:[.647+.115*pull,3.266+.242*curl,lean-.09],r:.104}
  ]
}
