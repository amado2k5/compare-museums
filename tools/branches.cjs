// Each line describes a constraint, two responses, and two competing long-run mechanisms.
// These are possibilities for discussion. Only the separate source links describe evidence.
const domains=`
Supply|deliveries|storekeepers and carriers|A local supply agreement might cover delays without increasing the reserve.|Build up stores|Less frequent deliveries might require extra storage and more checks for spoilage.|Divide loads|Smaller shipments could travel independently but require more coordination.|Regular stock checks might become part of the supply routine.|A new delivery schedule could reduce the time that goods remained in storage.|What evidence survives for the frequency or size of deliveries?
Trade Ports Islands Travel Roads Crossings|trips|carriers|A local relay might keep existing routes in use.|Pool transport|Shared departures could keep bulky loads moving, although smaller shipments might have to wait.|Split deliveries|Small loads could travel more often, raising handling costs.|A new transfer point could attract storage and repair work.|An old route could regain business if handling costs rose.|Which stop could provide reliable storage?
Water Baths|water deliveries|water carriers|Stored supplies could keep public distribution running for a short time.|Share a cistern|A common reserve could help distant households but concentrate queues.|Stagger collection|Timed turns could ease crowds while restricting access for people who work far away.|A permanent filling point could draw new businesses.|Households might build private reserves and rely less on public outlets.|How much water could be stored without loss?
Cities Housing Estates Government Diplomacy Law Institutions|visits|local households|Existing neighbourhood networks might absorb the disruption.|Centralise services|One office could reduce duplicate work and lengthen journeys from the outskirts.|Delegate locally|Neighbourhood representatives could reduce travel while applying uneven rules.|A permanent service quarter might grow around the busiest office.|Rotating duties could distribute work and keep offices small.|Whose journeys would be missing from official registers?
Architecture Performance Gatherings Gates|visitors|visitors and attendants|People might change arrival times while keeping the original arrangement.|Open a second approach|Dispersed arrivals could reduce crowding and require more attendants.|Schedule entry|Timed groups could reduce pressure at the entrance while increasing waiting nearby.|A waiting area might become a gathering place for vendors.|Visitors could adopt different hours, leaving little need for permanent additions.|Where would queues fit without blocking other routes?
Learning Books Transmission Poetry Writing Chronicles Evidence Medicine Mathematics Astronomy Timekeeping Optics Maps|study sessions|readers and teachers|A parallel account or local demonstration might preserve details left out of circulation.|Share one reference|A shared reference could align local accounts but concentrate access in one room.|Circulate copies|Copies could reach additional readers while introducing different readings.|Later teachers might standardise the most widely available version.|Independent traditions might preserve disagreements for later comparison.|Which independent record could check a disputed detail?
Photography Drawing Painting Printmaking Paper Scrolls|copies|artists and viewers|A surviving model could guide a fresh version with a different emphasis.|Copy locally|Working near the original could retain details but limit the number of viewers.|Send a pattern|A portable guide might reach distant workshops while losing fine detail.|A recurring motif could become a recognisable regional convention.|Local reinterpretations might make the earliest design hard to identify.|What trace could distinguish an original from a later copy?
Textiles Woodwork Stonework Goldwork Metalwork Silverwork Carving Glass Clay Gilding Inlay Ceramics Machines|finished pieces|makers and apprentices|A different workshop might supply a substitute while the original method remained in use elsewhere.|Train apprentices|Dividing the work could increase output while requiring more checking.|Outsource one stage|An outside specialist could relieve a bottleneck while adding transport and coordination.|Specialised workshops might settle close to a supplier.|A return to small batches could favour makers with several skills.|Which marks could reveal whether two workshops shared the work?
`.trim().split('\n').map(row=>row.split('|'))
const overrides={
 'Fez':['Court orders might stay in Marrakesh while Fez retained a market for teaching and books.','Fund schools locally','Local endowments could keep teachers in Fez even as court workshops moved south.','Follow court buyers','Artisans might take apprentices to Marrakesh to compete for commissions.','Two distinct centres of training could attract students for different skills.','Travelling patrons might reconnect the two markets.','Which surviving endowments relied on the court?'],
 'Palmyra':['An oasis market could still attract local herders even if long-distance traffic fell.','Maintain wells','Local sellers might share the expense of keeping watering points open.','Move stores','Merchants might relocate pack animals and supplies to the next dependable well.','A chain of new stopping places could redirect toll receipts.','The old route could reopen when maintaining distant wells became too costly.','Which wells could support large caravans?'],
 'Borobudur':['Guides could keep the longer route in use for visitors who wanted to follow the reliefs.','Introduce guided circuits','Guides might lead small groups around the lower tiers before the climb.','Divide the route','Short visits could focus on the top while longer visits followed the narrative panels.','More wear might concentrate on the staircase than beside the reliefs.','Scheduled circuits could disperse foot traffic among the galleries.','Could wear patterns distinguish ascent from a full circuit?']
}
const features=require("./features.cjs")
module.exports=function model(x){
 const feature=features.get(x.subject)
 const topic=x.topic==='City gates'?'Gates':x.topic==='Stone supply'?'Supply':x.topic
 const d=domains.find(r=>r[0].split(' ').includes(topic))
 if(!d)throw Error('Missing domain '+x.topic)
 const unit=feature?.unit||d[1],people=feature?.people||d[2]
 const [fallback,a,aa,b,bb,c,cc,gap]=overrides[x.subject]||feature?.choices||d.slice(3)
 const place=x.subject==='Fez'?'Fez and Marrakesh':feature?.place||x.links?.find(l=>/place|lived in|located in|occurred at/i.test(l[1]))?.[0]||x.country||x.subject
 const named=x.links?.find(l=>/participant|student of|Maker credit|during reign/.test(l[1]))
 const affected=named?named[0]+' · '+people:people
 const decisions=[
 {label:'First response',options:[['Follow the proposed outcome',x.effect],['Try another response',x.alternative||fallback]]},
 {label:'Next decision',options:[[a,aa],[b,bb]]},
 {label:'Longer term',options:[['Continue the change',c],['Adapt again',cc]]}]
 if(feature?.choices.length===2){decisions[0].options[0][0]=feature.choices[0];decisions[0].options[1][0]=feature.choices[1]}
 const paths={}
 for(const i of [0,1])for(const j of [0,1])for(const k of [0,1]){
  const id=''+i+j+k
  paths[id]=[decisions[0].options[i][1],(i?'If the alternative holds, ':'If the first effect persists, ')+(j?bb:aa).replace(/^./,s=>s.toLowerCase()),(j?'After the second approach, ':'After the first approach, ')+(k?cc:c).replace(/^./,s=>s.toLowerCase())]
 }
 const links=x.links.map(([name,relation])=>{
  const kind=relation.toLowerCase()
  const who=/participant|student of|maker|during reign|successor/.test(kind)
  const work=/medium|authored/.test(kind)
  const axis=who?'People':work?'Events':'Places'
  const options=who?['A decision here could alter who can reach '+name+' or encounter their work.','An intermediary might preserve access to '+name+' despite the change.']:work?['A change in availability could make it harder to reproduce the recorded work.','A second workshop or copy could keep the work in circulation.']:['If demand moved, journeys associated with '+name+' could follow it.','Local provision could keep activity in '+name+' even if traffic shifted.']
  return {name,relation,axis,options}
 })
 return {version:1,unit,affected,place,decisions,paths,gap,links}
}
