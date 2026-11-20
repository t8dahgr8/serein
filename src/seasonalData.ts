export type Season = 'christmas' | 'midnight';

type Study = {id:string; name:string; kind:string; description:string; image:string};
type Collection = {
  name:string; headline:[string,string]; intro:string; principle:string; story:string;
  stages:[string,string,string]; enter:string; palette:{name:string;hex:string}[]; studies:Study[];
};

export const seasonalCollections:Record<Season,Collection> = {
  christmas: {
    name:'Christmas', headline:['The winter','village.'],
    intro:'Follow the red sled through the firs. There’s a light in every little house.',
    principle:'A whole village, small enough for a windowsill.',
    story:'A peaked roof leaves a stripe of shade across the snow. A slit in an ivory wall becomes an amber window. These winter studies pair the fine ridges of printed lanterns with cranberry lacquer, evergreen branches and soft, snowy surfaces.',
    stages:['Sled lane','The lamplighters’ square','The pleated fir'], enter:'Walk into the village',
    palette:[{name:'Cranberry',hex:'#ad2835'},{name:'Evergreen',hex:'#235942'},{name:'Snow',hex:'#f1e8d8'},{name:'Amber',hex:'#dfa651'},{name:'Walnut',hex:'#75523f'}],
    studies:[
      {id:'snowfall',name:'Snowfall',kind:'Village study',image:'snowfall.webp',description:'A cluster of window-lit houses, a glowing fir and a red sled set into banks of snow.'},
      {id:'woodland',name:'Woodland',kind:'Lantern & keepsake study',image:'woodland.webp',description:'An amber mushroom lantern, evergreen keepsake boxes and cranberry ornaments for the mantel.'}
    ]
  },
  midnight: {
    name:'Midnight',headline:['After','hours.'],
    intro:'Pass the eclipse, cross the water and follow the starlight to the celestial window.',
    principle:'A little piece of night, brought indoors.',
    story:'Midnight began with a moon face framed by stars. Translucent teal, blue and purple divide the window into panes, with white ribs catching the light. The same vocabulary appears in bedside lamps and places to set down the things you carry at night.',
    stages:['Eclipse gallery','Armillary court','The celestial window'], enter:'Enter the observatory',
    palette:[{name:'Teal',hex:'#18a0a0'},{name:'Deep blue',hex:'#2365c8'},{name:'Violet',hex:'#7a46b1'},{name:'Moon white',hex:'#f0f0eb'},{name:'Smoke',hex:'#3b374a'}],
    studies:[
      {id:'celestial',name:'Celestial window',kind:'180 mm prototype',image:'celestial.png',description:'Teal, blue and violet panes meet raised white ribs in a circular moon-and-star panel. The design includes a separate clear diffuser.'},
      {id:'eclipse',name:'Eclipse',kind:'Bedside lamp study',image:'eclipse.webp',description:'A luminous fluted moon nestled in a dark crescent. Curved ridges carry the light across its face.'},
      {id:'observatory',name:'Observatory',kind:'Desk lamp study',image:'observatory.webp',description:'An open tower lamp with smoked windows, paired with a stepped tray for small desk objects.'}
    ]
  }
};
export const studyAsset = (filename:string) => '/serein/serein-worlds/'+filename;
