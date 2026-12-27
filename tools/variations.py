"""Additional constraints selected from evidence about roles and production."""
import re
variants = """
Learning|translat|the translator could consult only a second-hand version|A technical term might carry an ambiguity through two languages|Which term would a parallel text help clarify
Learning|library|a library lent books only against a deposit|Scholars with few resources might share a guarantor and take turns reading|Who could provide security for a loan
Learning|astronom|the observing site moved outside town|Students could see a different horizon while finding it harder to attend at night|Which observations would require an overnight stay
Learning|mathematic|diagrams had to be taught without written labels|A student might reproduce the figure while confusing the order of the proof|How could a class check that corresponding points matched
Learning|gramma|grammar lessons used examples from local speech|A familiar turn of phrase could make a rule clearer while obscuring differences between dialects|Which examples would a visiting student recognise
Learning|madrasa|a school lost the income from one endowed shop|A teacher might reduce stipends and keep lessons free|Which pupils could still afford lodging
Learning|theolog|a debate had to be conducted through written replies|Participants could check quotations, but a reply might circulate before a correction arrived|Could a reader reconstruct the sequence of objections
Learning|jurist|students learned from anonymous disputes|Removing names could hide relationships that shaped the testimony|What information would need to survive anonymisation
Learning|historian|a seminar used two incompatible calendars|A scribe might count the same journey twice under different dates|What shared observation could align the accounts
Learning|poet|verse replaced prose as a memory aid|Rhyme might preserve the order of arguments at the expense of an exception|Which idea would be hardest to fit into metre
Learning|sufi|pupils visited in shifts throughout the year|A travelling pupil might know a lesson that resident students missed|Who could compile a record of the full cycle
Learning|teacher|senior pupils led the first term|The teacher could spend more time on advanced questions, while introductory explanations varied by group|What would pupils need to share before moving to the next class
Law|judge|testimony had to be taken in two towns|A clerk could record each account separately while losing the chance to ask both witnesses the same follow-up|How might the court compare the two statements
Law|mufti|a request for an opinion arrived without a place name|An adviser might have to spell out several possible local customs|Which fact would a second letter need to establish
Law|maliki|a library could keep only one regional commentary|Readers might encounter a narrow set of examples for a widely taught rule|Which other centre could supply a contrasting example
Law|damascus|a courier from Damascus missed the departure of a caravan|A petitioner might send a duplicate through a merchant and receive two replies|How could a clerk recognise the duplicate
Law|cairo|two Cairo scribes made separate copies of a petition|One copy might preserve a witness list and the other a crucial date|Which omissions would be recoverable
Government|dynasty|a new dynasty retained the old fiscal officials|The names on decrees might change before accounting practices did|Which entries would show administrative continuity
Government|pharaoh|royal orders circulated only as local copies|Regional versions might preserve different titles for the same office|What could a seal tell us about the issuer
Government|throne|an heir governed a province before accession|The new court might recruit staff from the provincial household|Which officials could bridge the two administrations
Government|sultan|official audiences alternated between two residences|Petitioners might follow the ruler while clerks stayed with the archive|Which requests could be decided on the spot
Books|poet|collectors arranged poems by rhyme instead of date|Readers might notice verbal echoes across decades while losing the order of composition|Which allusions could restore a chronology
Books|historian|a chronicle survived only in a regional abridgement|Distant events might appear mainly when they affected local rulers|Which outside account could reveal an omitted episode
Books|print|a printer issued the text in instalments|Readers could comment before the final pages went to press|Could different issues preserve changes in response to readers
Books|dictionary|a lexicon was organised by subject instead of spelling|Readers who knew a concept could find a name, while unfamiliar words became harder to look up|Would an alphabetical index solve both problems
Photography|church|the photographer worked from the opposite side of the street|The new viewpoint could reveal a side aisle while hiding the main entrance|What architectural features could the two views establish together
Photography|mosque|the camera could be set up only at street level|Nearby buildings could obscure the skyline while leaving entrances in sharp detail|Which part of the building would a second viewpoint clarify
Photography|jerusalem|the photographer had only one plate left for Jerusalem|A wide view might preserve the street setting at the expense of carved details|Which landmark would make a return visit possible
Goldwork|ring|the band had to fit several wearers|An adjustable opening could interrupt the design while letting the same piece pass between households|Where could a maker hide the opening
Goldwork|necklace|metal had to be reserved for the clasp|A lighter series of links could shift weight toward the back of the neck|Which connections would bear the most strain
Goldwork|pendant|the pendant needed to be worn facing either way|A second finished face could force the maker to divide the available decoration|Which side would show more wear
Goldwork|earring|a second maker had to match a single surviving earring|The replacement might copy the outline more closely than the weight|How could a curator recognise a later partner
Textiles|carpet|weavers had to fit a long design into a square room|Shortening repeated units could preserve the border while changing its rhythm|Where would a designer absorb the difference
Textiles|silk|two workshops split the weaving order|Different thread tensions could produce slightly different widths from the same pattern|What could the selvedge tell us about the looms
Stonework|limestone|a carver reused the back of an older limestone panel|A thin area might limit relief depth on the new face|Where might earlier tool marks survive
Stonework|inscri|a stonecutter had to fit an extra line into a finished design|The last words might shrink or turn into the margin|Could changing letter size reveal a late addition
Drawing|sketch|a sketch had to serve as a full-size workshop guide|Enlargement might expose uncertain contours that went unnoticed in a small drawing|Where might a copyist add a measuring grid
Poetry|court|a court performance took place before the poem was written down|Listeners could remember different versions of a line addressed to their patron|Would a later copy preserve a response from the audience
Poetry|persian|a Persian poem travelled with a prose translation|Readers might follow the argument while missing a play on similar sounds|What might a marginal note explain
Travel|pilgrim|pilgrims arranged the return in smaller groups|People ready to leave could depart sooner while others waited to share costs|Where could groups reunite on the way back
"""
def refine(cases):
 for x in cases:
  for line in variants.strip().splitlines():
   topic,pattern,q,e,a=line.split('|')
   if x['topic']==topic and re.search(pattern,x['subject']+' '+x['text'],re.I):
    x.update(title=x['subject']+' — what if '+q+'?',effect=e+'.',ask=a+'?')
    break
