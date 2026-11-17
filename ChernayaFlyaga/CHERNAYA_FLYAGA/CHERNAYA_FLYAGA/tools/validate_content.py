from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
levels={p.stem:json.loads(p.read_text()) for p in (ROOT/'assets/maps/levels').glob('*.json')}
dialogues={p.stem:json.loads(p.read_text()) for p in (ROOT/'assets/maps/dialogues').glob('*.json')}
ids=set();notes=[];edges=0
for id,d in levels.items():
 assert d['id']==id
 for g in d['geometry']:
  assert len(g['size'])==len(g['pos'])==3
  if g['size'][1]<.3:assert g.get('collide') is False,(id,'colliding floor')
 for p in d['props']:
  if 'itemId' in p:
   assert p['itemId'] not in ids,('duplicate',p['itemId']);ids.add(p['itemId'])
  if p.get('noteIndex'):notes.append((p['noteIndex'],p['itemId']))
  if p.get('goto'):
   assert p['goto'] in levels,(id,p['goto']);edges+=1
  if p.get('dialogueId'):assert p['dialogueId'] in dialogues
 for s in [d['spawn'],*d['spawnFromDoor'].values()]:
  assert abs(s['x'])<=d['playerBound'] and abs(s['z'])<=d['playerBound'],(id,s)
  for g in d['geometry']:
   if g.get('collide') is False:continue
   x,y,z=g['pos'];w,h,l=g['size']
   assert not (x-w/2-.35<s['x']<x+w/2+.35 and z-l/2-.35<s['z']<z+l/2+.35 and y-h/2<1.7),(id,'spawn inside static collider',s,g)
for id,d in dialogues.items():
 assert d['start'] in d['nodes']
 for n in d['nodes'].values():
  assert isinstance(n['text'],str)
  for o in n.get('options',[]):assert not o.get('next') or o['next'] in d['nodes'],(id,o)
assert sorted(i for i,_ in notes)==list(range(1,9))
seen={'alley'}
while True:
 nxt=seen|{p['goto'] for k in seen for p in levels[k]['props'] if p.get('goto')}
 if nxt==seen:break
 seen=nxt
assert seen==set(levels)
print(f'PASS {len(levels)} levels, {edges} transitions, {len(dialogues)} dialogues, {len(ids)} unique items, 8 notes, valid spawns and full graph reachability')
