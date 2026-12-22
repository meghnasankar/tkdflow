"""Rebuild the lesson voice and effects tracks, and their timing, from the recordings the site already had.

Offline only: no network, no credentials, nothing generated. A line whose words are unchanged is cut out of its old track. A changed line is put
together from recorded sentences and runs of words, as docs/narration/rejoined-lines.json lists them (lesson, start and end in seconds in the
tracks of the commit named there); runs are joined with a 12 ms cross-fade, sentences with a pause.
Usage: node scripts/prepare-narration.mjs <plan-dir> && python3 scripts/rejoin-narration.py <plan-dir>"""
import array,hashlib,json,math,pathlib,subprocess,sys
from narration_timeline import timeline
root=pathlib.Path(__file__).resolve().parent.parent;plan=json.loads((pathlib.Path(sys.argv[1])/'plan.json').read_text());book=json.loads((root/'docs/narration/rejoined-lines.json').read_text())
RATE=44100;FX=22050;PAUSE=.27;old=lambda path:subprocess.check_output(['git','-C',str(root),'show',book['recordings']+':'+path])
def pcm(rate,*source,data=None):
 samples=array.array('h');samples.frombytes(subprocess.run(['ffmpeg','-v','error',*source,'-f','s16le','-ac','1','-ar',str(rate),'pipe:1'],input=data,stdout=subprocess.PIPE,check=True).stdout);return samples
tracks={}
def cut(lesson,start,end):
 if lesson not in tracks:tracks[lesson]=pcm(RATE,'-i','pipe:0',data=old(f'assets/narration/{lesson}.mp3'))
 return tracks[lesson][int(start*RATE):math.ceil(end*RATE)]
def edges(samples):   # 6 ms in and out, so that no cut clicks
 out=array.array('h',samples);n=min(int(.006*RATE),len(out)//3)
 for j in range(n):out[j]=int(out[j]*j/n);out[-1-j]=int(out[-1-j]*j/n)
 return out
def joined(runs):
 out=array.array('h',runs[0])
 for run in runs[1:]:
  n=min(int(.012*RATE),len(out),len(run));base=len(out)-n
  for k in range(n):out[base+k]=max(-32767,min(32767,int(out[base+k]*math.cos(k/n*math.pi/2)+run[k]*math.sin(k/n*math.pi/2))))
  out.extend(run[n:])
 return out
def spoken(text):
 out=array.array('h')
 for k,runs in enumerate(book['lines'][text]):
  if k:out.extend(array.array('h',[0])*int(PAUSE*RATE))
  out.extend(edges(joined([cut(*run) for run in runs])))
 return out
def encode(samples,rate,target,*quality):subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(rate),'-ac','1','-i','pipe:0','-c:a','libmp3lame',*quality,str(target)],input=samples.tobytes(),check=True)
digest=lambda path:{'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
fx={name:pcm(FX,'-i',str(root/f'assets/effects/{name}.mp3')) for name in ('hand-swish','kick-swish','kihap')};media=root/'assets/narration';catalogFile=root/'docs/narration/catalog.json';catalog=json.loads(catalogFile.read_text());records={r['lessonId']:r for r in catalog['files']}
for lesson in plan['lessons']:
 name=lesson['id'];before=json.loads(old(f'data/narration/{name}.json'))
 speech=[edges(cut(name,o['start'],o['end'])) if c['text']==o['text'] else spoken(c['text']) for c,o in zip(lesson['cues'],before['cues'])]
 chapters,cues,events,duration=timeline(lesson,[len(s)/RATE for s in speech],{k:len(v)/FX for k,v in fx.items()})
 voice=media/(name+'.mp3');effects=media/(name+'-effects.mp3');key=lambda list:[(c['text'],c['start'],c['end']) for c in list]
 if key(before['cues'])==key(cues) and before['duration']==duration:voice.write_bytes(old(f'assets/narration/{name}.mp3'))   # nothing in it changed: keep the recording itself
 else:
  track=array.array('h',[0])*math.ceil((duration+.04)*RATE)
  for cue,samples in zip(cues,speech):at=round(cue['start']*RATE);track[at:at+len(samples)]=samples
  encode(track,RATE,voice,'-b:a','96k')
 track=array.array('h',[0])*math.ceil((duration+.04)*FX)
 for event in events:
  at=round(event['start']*FX)
  for j,v in enumerate(fx[event['type']]):
   if at+j<len(track):track[at+j]=max(-32767,min(32767,track[at+j]+v))
 encode(track,FX,effects,'-b:a','24k','-reservoir','0')   # a constant bit rate, so that a seek lands where it says
 (root/f'data/narration/{name}.json').write_text(json.dumps({'version':1,'lessonId':name,'audioSrc':f'/assets/narration/{voice.name}','duration':duration,'chapters':chapters,'cues':cues,'effectsSrc':f'/assets/narration/{effects.name}','effects':events},ensure_ascii=False,indent=2)+'\n')
 actual=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(voice)],text=True));assert abs(actual-duration)<.15,name
 records[name].update({'cues':len(cues),'duration':duration,'audio_duration':actual,**digest(voice)});records[name]['effects'].update({**digest(effects),'events':len(events),'kihaps':sum(e['type']=='kihap' for e in events)})
catalogFile.write_text(json.dumps(catalog,indent=2)+'\n');print(len(plan['lessons']),'lessons rebuilt')
