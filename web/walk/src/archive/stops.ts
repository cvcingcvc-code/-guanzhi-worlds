import type {GameKey} from './game-texts'

// The same, short map key appears in the embedded brief and the guide.
export const englishStops={
  boat:'Ferry',tea:'Teahouse',bell:'Bridge',rice:'Landing',canal:'Stele',
  law:'Avenue',drum:'East gallery',terrace:'Main hall',letter:'West gallery',catkin:'Plum tree'
} as const satisfies Record<GameKey,string>
