"""When each movement, spoken line and sound of a narrated lesson happens: from the lengths of the movements (scripts/prepare-narration.mjs)
and of the recorded lines. Used by assemble-narration.py (newly recorded lines) and rejoin-narration.py (lines re-cut from the recordings)."""
LEAD=.13   # a hand has visibly arrived this long before its movement's nominal end; a kicking foot arrives with it
def lands(fact,duration,phase,base):
 """Seconds from a movement's start to its strike. After a kick the foot comes down first and the strike follows it closely, not at the end
 of a long sentence (js/animation/narrated-motion.js: LANDING 1.05, AFTER .5)."""
 return min(phase*duration,1.05*phase*base+.5) if fact.get('lands') else phase*duration
def timeline(lesson,spoken,effects):
 """`spoken`: the length of each line in seconds; `effects`: the length of each sound. Returns chapters, cues, effect events and the length."""
 base=lesson['baseChapters'];cues=[{'index':0,'text':lesson['cues'][0]['text'],'start':.12,'end':round(.12+spoken[0],6)}];chapters=[{'index':0,'start':0,'at':0,'duration':0}]
 for i in range(1,len(base)):
  start=chapters[-1]['at']+base[i]['start']-base[i-1]['at']
  if i==1:start=max(start,cues[0]['end']+.30)
  fact=lesson['facts'][i];finish=1 if fact['slow'] or not fact['impacts'] else fact['impacts'][-1]['phase'];duration=max(base[i]['duration'],(spoken[i]+.40)/finish)
  chapters.append({'index':i,'start':round(start,6),'at':round(start+duration,6),'duration':round(duration,6)})
  cues.append({'index':i,'text':lesson['cues'][i]['text'],'start':round(start+.08,6),'end':round(start+.08+spoken[i],6)})
 events=[];add=lambda name,fact,start,impact:events.append({'type':name,'pose':fact['index'],'start':round(start,6),'end':round(start+effects[name],6),'impact':round(impact,6)})
 for fact,cue,c in zip(lesson['facts'],cues,chapters):
  cue['turn']=fact['turn'];cue['kihap']=fact['kihap'];own=base[c['index']]['duration'];at=lambda hit:c['start']+lands(fact,c['duration'],hit['phase'],own)-(0 if hit['type']=='kick' else LEAD)
  for hit in fact['impacts']:
   name='kick-swish' if hit['type']=='kick' else 'hand-swish';add(name,fact,max(c['start'],at(hit)-effects[name]+.025),at(hit))
  if fact['kihap']:
   shout=at(fact['impacts'][-1]) if fact['impacts'] else c['start']+c['duration']-LEAD;shout=max(shout,cue['end']+.05)   # never over the spoken line
   add('kihap',fact,shout,shout)
 # Keep a little room for a final vocal tail rather than cutting off a shout.
 return chapters,cues,events,max(round(chapters[-1]['at']+lesson['baseDuration']-base[-1]['at'],6),max((round(e['end']+.15,6) for e in events),default=0))
