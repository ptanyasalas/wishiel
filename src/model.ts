export type Status = 'active' | 'discarded' | 'achieved'
export type Wish = { id:string; name:string; category:string; notes:string; url:string; targetDate:string; price:string; createdAt:string; status:Status; endedAt?:string; image?:string; imageName?:string; coverIcon?:string; coverColor?:string }
export type PaletteName='paper'|'slate'|'sage'|'lilac'|'custom'
export type ColorSet={background:string;text:string;highlight:string}
export type Preferences = { theme:'light'|'dark'; palette:PaletteName; customColors:{light:ColorSet;dark:ColorSet}; sort:'newest'|'oldest'|'name'|'target'; view:'cards'|'list' }
export type Achievement = { id:string; wishId:string; wishName:string; milestone:7|30|180|365; unlockedAt:string }
export type AppData = { wishes:Wish[]; categories:string[]; preferences:Preferences; achievements:Achievement[] }
export const defaults:AppData={wishes:[],categories:['Tech','Home','Books','Style','Experiences','Other'],preferences:{theme:'light',palette:'paper',customColors:{light:{background:'#f5f4f0',text:'#292822',highlight:'#c76b45'},dark:{background:'#191a18',text:'#eeefe9',highlight:'#e08a66'}},sort:'newest',view:'cards'},achievements:[]}
export const today=()=>new Date().toISOString().slice(0,10)
export function daysBetween(start:string,end=today()){const a=new Date(start+'T12:00:00'),b=new Date(end+'T12:00:00');return Math.max(0,Math.floor((b.getTime()-a.getTime())/86400000))}
export function durationLabel(days:number){if(days<30)return `${days} ${days===1?'day':'days'}`;const months=Math.floor(days/30);if(days<365)return `${months} ${months===1?'month':'months'}`;const years=Math.floor(days/365),monthsLeft=Math.floor((days%365)/30);return `${years} ${years===1?'year':'years'}${monthsLeft?` ${monthsLeft} mo`:''}`}
export const dateLabel=(s:string)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'}).format(new Date(s+'T12:00:00'))
export function targetLabel(s:string){const n=Math.round((new Date(s+'T12:00:00').getTime()-new Date(today()+'T12:00:00').getTime())/86400000);return n===0?'Due today':n>0?`${n} days remaining`:`${Math.abs(n)} days ago`}
