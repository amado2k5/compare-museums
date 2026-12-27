const base='https://orias.berkeley.edu/resources-teachers/travels-ibn-battuta/journey/'
const chapters=['al-andalus-and-morocco-1349-1350','across-north-africa-cairo-1325','cairo-jerusalem-damascus-medina-and-mecca-1326','anatolia-1330-1331','through-strait-malacca-china-1345-1346','return-home-1346-1349']
const stops=[
['Morocco',1325,1325,0,'Opening paragraph','Departure from Morocco','',10],
['Alexandria',1326,1326,1,'Arrival in Alexandria','The caravan reaches Alexandria','Caravan from Tripoli',3],
['Damascus',1326,1326,2,'Damascus, Syria','The first visit to Damascus','Royal Road from Cairo',5],
['Alanya',1330,1331,3,'Opening account of the crossing','Arrival in Anatolia','Genoese ship from Syria',10],
['Samudra',1345,1346,4,'Sumatra passage','A stay on the coast of Sumatra','Junk from Chittagong',3],
['Damascus',1348,1348,5,'Return via Baghdad','A winter arrival in Damascus','Camel route from Baghdad',3],
['Marrakech',1350,1350,0,'Visit to Marrakech','Travel south from Salé','Overland from Salé',3],
['Fez',1351,1351,0,'Return to Fez','An autumn return to Fez','',-3]
].map(([city,start,end,c,section,event,route,delay])=>Object.freeze({city,start,end,chapter:chapters[c],source:base+chapters[c],section,event,route,delay}))
Object.freeze(stops)
const shifts=[-3,-1,0,1,3,5,10]
const zero='22222222.00000000'
function solve(recipe){
 if(typeof recipe!=='string'||recipe.length!==17||!/^([0-6]{8})\.0[01]{6}0$/.test(recipe))throw Error('Unsupported study')
 const rows=stops.map((s,i)=>{
  const delta=shifts[+recipe[i]],closed=recipe[i+9]==='1'
  return {type:'Imagined itinerary',...s,delta,closed,low:s.start+delta,high:s.end+delta,reasons:closed?[s.route+' is closed in this imagined journey. This leg needs that route.']:[]}
 })
 const pairs=[]
 for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
  const a=rows[i],b=rows[j]
  if(a.low>b.high){
   const reason='Stop '+(i+1)+' ('+a.city+') starts no earlier than '+a.low+', after the latest year for stop '+(j+1)+' ('+b.city+'), '+b.high+'.'
   a.reasons.push(reason);b.reasons.push(reason);pairs.push([i,j])
  }
 }
 for(const row of rows){
  row.result=row.reasons.length?'Impossible as recorded':row.delta?'No year conflict found':'Stands in this check'
  if(!row.reasons.length)row.reasons.push('No direct conflict here. We cannot say whether the journey is feasible.')
 }
 return {study:'Imagined journey · Ibn Battuta',recipe,rows,pairs,credit:'UC Berkeley ORIAS, The Travels of Ibn Battuta. AI-built study, no human review. Source rights retained by their owners. Only eight stops and six route checks. No travel times or causation inferred.'}
}
if(typeof module!=='undefined')module.exports={solve,zero}
