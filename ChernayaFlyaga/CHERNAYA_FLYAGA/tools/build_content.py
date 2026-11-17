import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def write(folder,id,data):
 p=ROOT/'assets/maps'/folder/(id+'.json');p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def prop(model,pos,**kw):return dict(model=model,pos=pos,**kw)
def door(pos,to,rot=0,label=None,**kw):return prop('door',pos,goto=to,rotY=rot,label=label or to,**kw)
def room(id,name,act,bound,spawn,indoor=False):
 s=bound+.6;floor='wood' if indoor else 'ground_dirt'
 return dict(id=id,name=name,act=act,playerBound=bound,ambient=dict(fogColor='#152823' if not indoor else '#151b17',fogNear=8 if not indoor else 6,fogFar=52 if not indoor else 36,ambientColor='#9daea1',ambientIntensity=.6 if not indoor else .5,moonIntensity=1.5 if not indoor else .35,hemiIntensity=.85 if not indoor else .55),audio=dict(ambient='village_ambient' if not indoor else 'tavern_ambient',music='tavern_music' if id=='tavern' else 'dark_ambient'),spawn=dict(x=spawn[0],y=1.7,z=spawn[1],yaw=spawn[2] if len(spawn)>2 else 0),spawnFromDoor={},geometry=[dict(size=[s*2,.2,s*2],pos=[0,-.14,0],tex=floor,collide=False)],props=[],triggers=[])
def walls(d,h=4):
 s=d['playerBound']+.6
 for size,pos in [([s*2,h,.4],[0,h/2,-s]),([s*2,h,.4],[0,h/2,s]),([.4,h,s*2],[-s,h/2,0]),([.4,h,s*2],[s,h/2,0])]:d['geometry'].append(dict(size=size,pos=pos,tex='wall_stone'))
def trigger(id,pos,text,radius=2):return dict(id=id,pos=pos,radius=radius,once=True,action='showText:'+text)
def resources(d,poses,pouchPos=None):
 for i,p in enumerate(poses):d['props'].append(prop('bottle_alcohol',p,itemId=d['id']+'_bottle_'+str(i+1),onCollect=dict(alcohol=3)))
 if pouchPos is None:
  pouchPos=[poses[0][0]+.65,poses[0][1],poses[0][2]]
  if poses[0][1]==.84:d['props'].append(prop('crate',[poses[0][0]+.8,0,poses[0][2]]))
 d['props'].append(prop('tobacco_pouch',pouchPos,itemId=d['id']+'_tobacco_1'))
 d['props'].append(prop('matchbox',[poses[-1][0]-.2,poses[-1][1],poses[-1][2]],itemId=d['id']+'_matches_1',consumeOnly=True))
def light(model,pos,lit=True,**kw):return prop(model,pos,lit=lit,**kw)
notes=[
 ('tavern',[4.5,.94,2.5],'Счёт на обороте','«Мельник не платил шесть недель. Шкатулка под жерновом. Ключ видел у колодца. Никому не отдавай пустой: он услышит.»\n\nПочерк хозяина. Последняя строчка зачёркнута.'),
 ('mill',[-3.3,.9,-3.6],'Записка мельника','«Я не крал её. Она стояла на пороге. Внутри не пыль — всё, что я забыл. Если открыть, оно вспомнит тебя.\n\nКлюч у колодца. Пусть там и лежит.»'),
 ('village',[-4.2,.9,2.2],'Лист знахарки','«У заражённых появляются одинаковые воспоминания. Человек, которого они называют дедом. Дом, которого не было.\n\nТабак глушит голос, но не убирает метку. Смерть Сердца должна оборвать нить. Должна.»'),
 ('house',[-2.6,.9,-2.5],'Письмо отца','«Сын. Если ты это читаешь, значит, я не вернулся. В монастыре я слышал отца. Но мой отец умер до моего рождения.\n\nУ тебя никогда не было деда. Что бы ты ни помнил — это не память. Оно ищет для себя знакомое лицо. Не дай ему стать твоим.»'),
 ('house',[2.4,.9,-3.6],'Пустая родословная','«Мать. Отец. Я.\n\nНа месте имени деда бумага протёрта до дыр. Под ней нет чернил. Их здесь никогда не было.»'),
 ('swamp',[-2.6,.88,5.5],'Страница Странника','«Фляга холодная даже у костра. Она не лечит. Просто отодвигает минуту, когда начинаешь слушать.\n\nЯ думал, голос мой. Потом встретил ещё одного. Он помнил того же деда.»'),
 ('monastery',[4.5,.9,-6],'Последний обет','«Сердце кормится согласием. Кто забывает имя умершего, тот отдаёт ему лицо.\n\nВсе восемь свидетельств соединяют память. Но одной бумаги мало. Выслушай живых. Правда, которую не услышал, остаётся ложью.»'),
 ('catacombs',[-2,.9,-7.5],'Восьмое свидетельство','«Я подошёл к Сердцу. Оно говорило голосом моего отца. Я ответил ему по имени — и на миг увидел пустоту.\n\nНе спорь с голосом. Вспомни, откуда он взялся. Согласие — дверь. Память — единственный способ её закрыть.»')
]
d=room('alley','Подворотня',0,9.4,[0,6]);walls(d,5)
d['spawnFromDoor']['tavern']=dict(x=0,y=1.7,z=-7.8,yaw=3.141593)
d['props']=[door([-.5,0,-9.1],'tavern',label='войти в «Пьяный Гусь»'),prop('crate',[-2.6,0,3.2]),prop('crate',[-3.5,0,2.8]),prop('barrel',[3,0,-4]),prop('barrel',[3.8,0,-3.7]),light('torch',[-2.2,1.2,-9.1]),light('torch',[2.2,1.2,-9.1]),light('lantern',[-3.5,.84,2.8]),light('brazier',[2.5,0,-6]),light('torch',[4,1.1,3],False)]
resources(d,[[-2.6,.84,3.2],[3.5,0,1.5]])
d['triggers']=[trigger('intro',[0,0,5],'Похмелье: Голова раскалывается. Кажется, вчера я пил с самим собой.',3),trigger('resources',[-1.5,0,3.5],'Похмелье: На ящике что-то осталось. Хоть один глоток — и до таверны дойду.',2)]
write('levels','alley',d)
d=room('tavern','Пьяный Гусь',1,6.4,[0,4.8],True);walls(d)
d['spawnFromDoor']={'alley':dict(x=0,y=1.7,z=5,yaw=0),'village':dict(x=5.1,y=1.7,z=0,yaw=1.570796),'mill':dict(x=0,y=1.7,z=4.4,yaw=0)}
d['geometry'].append(dict(size=[6.6,1.05,.8],pos=[0,.525,-5.2],tex='wood'))
d['props']=[door([-.5,0,6.2],'alley',3.141593,'в подворотню'),door([6.2,0,.5],'village',-1.570796,'в деревню'),prop('npc_keeper',[0,0,-6.15],dialogueId='tavern_keeper'),prop('npc_maid',[3.7,0,-4],rotY=-.5,dialogueId='tavern_maid'),prop('npc_stranger',[-4.4,0,-2.5],dialogueId='tavern_stranger',hideFlag='stranger_gone'),prop('table',[-4,0,1]),prop('stool',[-4,0,2.1]),prop('table',[3.6,0,2.5]),prop('barrel',[4.5,0,2.5]),light('candle',[-1.6,1.08,-5.2]),light('candle',[1.6,1.08,-5.2]),light('brazier',[-5.6,0,-5.7]),light('lantern',[-4,.9,1])]
resources(d,[[-2.5,1.08,-5.2],[3.5,.9,2.5]])
d['triggers']=[trigger('enter',[0,0,4],'Пахнет перегаром и дровами. Хозяин уже заметил меня.',2)]
write('levels','tavern',d)
d=room('village','Деревня',1,14,[-11,0,-1.570796])
d['spawnFromDoor']={'tavern':dict(x=-12.2,y=1.7,z=0,yaw=-1.570796),'mill':dict(x=12.2,y=1.7,z=0,yaw=1.570796),'house':dict(x=-7,y=1.7,z=11,yaw=3.141593),'swamp':dict(x=0,y=1.7,z=-12.4,yaw=3.141593)}
d['props']=[door([-14.1,0,-.5],'tavern',1.570796,'в таверну'),door([14.1,0,.5],'mill',-1.570796,'на мельницу',requires='job_accepted',lockedText='Сначала узнаю у хозяина таверны, зачем идти к мельнику.'),door([-.5,0,-14.1],'swamp',0,'к болоту',requires='father_truth',lockedText='У меня остались дела в деревне. Знахарка и отцовский дом.'),door([-7.5,0,9.6],'house',3.141593,'в дом отца',requires='healer_truth',lockedText='Дом заколочен. Надо спросить знахарку, где отец хранил вещи.'),prop('npc_healer',[-4.5,0,1.2],dialogueId='village_healer'),prop('npc_villager',[5,0,-2.6],dialogueId='village_villager'),prop('table',[-4.2,0,2.2]),prop('key',[1.8,.04,.6],itemId='well_key',itemName='Ключ от шкатулки'),light('lamp',[-11,0,0]),light('lamp',[11,0,0]),light('brazier',[-2.5,0,-5]),light('lamp',[0,0,11]),prop('crate',[2.5,0,3.5])]
resources(d,[[2.5,.84,3.5],[-4.85,.9,2.4]])
d['triggers']=[trigger('well',[0,0,-2.8],'Похмелье: У колодца что-то блестит. Надеюсь, не мои последние зубы.',2)]
write('levels','village',d)
d=room('mill','Мельница',2,5.4,[0,4.5],True);walls(d)
d['spawnFromDoor']['village']=d['spawn'].copy()
d['props']=[door([-.5,0,5.4],'village',3.141593,'наружу'),prop('chest',[2.2,1.03,-2.5],id='miller_box',event='open_box'),prop('table',[-2.8,0,-3.6]),prop('crate',[3.4,0,2]),prop('barrel',[-3.7,0,2.6]),light('lamp',[0,0,2]),light('lantern',[-2.8,.9,-3.6]),prop('npc_villager',[4,0,-4.4],dialogueId='mill_miller',hideFlag='box_opened')]
resources(d,[[3.4,.84,2],[-2.5,.9,-3.6]])
d['triggers']=[trigger('enter',[0,0,3.7],'Мельница скрипит без ветра. Шкатулка лежит на жернове.',2)]
write('levels','mill',d)
d=room('house','Дом отца · чердак',3,5.4,[0,4.3],True);walls(d)
d['props']=[door([-.5,0,5.3],'village',3.141593,'в деревню'),prop('table',[-2.6,0,-2.5]),prop('table',[2.4,0,-3.6]),prop('chest',[3.7,0,1.5],event='father_chest',label='отцовский сундук'),prop('lighter',[-2.15,.9,-2.5],itemId='lighter'),prop('fuel',[2,.9,-3.6],itemId='house_fuel'),light('lamp',[0,0,1.7]),light('candle',[-2.6,.9,-2.9]),prop('crate',[-4.1,0,2.5])]
resources(d,[[-4.1,.84,2.5],[2.8,.9,-3.6]])
d['triggers']=[trigger('attic',[0,0,2.8],'Дед: Я же говорил — всё сохранил для тебя.\nПохмелье: На письме написано «сыну».',2)]
write('levels','house',d)
d=room('swamp','Болото · тропа к монастырю',4,18,[0,15]);d['audio']['ambient']='swamp_ambient'
d['spawnFromDoor']={'village':d['spawn'].copy(),'monastery':dict(x=0,y=1.7,z=-15,yaw=3.141593)}
d['props']=[door([.5,0,17.8],'village',3.141593,'в деревню'),door([-.5,0,-17.5],'monastery',0,'в монастырь',requires='stranger_truth',lockedText='Странник у настила хочет что-то сказать. Я обещал выслушать.'),prop('npc_stranger',[-2.4,0,7],dialogueId='swamp_stranger'),prop('npc_villager',[3,0,-7.5],dialogueId='swamp_miller'),prop('table',[-2.6,0,5.5]),prop('crate',[2.8,0,-6]),light('lamp',[1.3,0,12]),light('lamp',[-1.3,0,0]),light('lamp',[1.3,0,-12])]
resources(d,[[-2.3,.9,5.5],[2.8,.84,-6]],[-3.2,.9,5.5])
d['props'].append(prop('fuel',[-3,.9,5.5],itemId='swamp_fuel'))
d['triggers']=[trigger('swamp',[0,0,11],'Дед: Ещё немного, сынок. Здесь все дороги ведут домой.',2)]
write('levels','swamp',d)
d=room('monastery','Затонувший монастырь',4,10.4,[0,9],True);walls(d,6)
d['spawnFromDoor']={'swamp':d['spawn'].copy(),'catacombs':dict(x=0,y=1.7,z=-8.8,yaw=3.141593)}
d['props']=[door([.5,0,10.5],'swamp',3.141593,'на болото'),door([-.5,0,-10.5],'catacombs',0,'в катакомбы',requires='monk_truth',lockedText='Монах знает, что ждёт внизу. Нужно с ним поговорить.'),prop('npc_stranger',[4,0,-3.5],dialogueId='monastery_monk'),prop('table',[4.5,0,-6]),prop('crate',[-4.5,0,6.5]),light('brazier',[-4.9,0,-7.4]),light('brazier',[4.9,0,-7.4]),light('lamp',[0,0,7]),light('candle',[5.1,.9,-6.1])]
resources(d,[[4.1,.9,-6],[-4.5,.84,6.5]])
d['triggers']=[trigger('monastery',[0,0,6.5],'Ни икон, ни имён. Только следы, словно лица со стен стёрли ногтями.',2)]
write('levels','monastery',d)
d=room('catacombs','Катакомбы',5,14,[0,12],True)
d['geometry'] += [dict(size=[.5,4,30],pos=[-5,2,0],tex='wall_stone'),dict(size=[.5,4,30],pos=[5,2,0],tex='wall_stone')]
d['spawnFromDoor']={'monastery':d['spawn'].copy(),'heart':dict(x=0,y=1.7,z=-12,yaw=3.141593)}
d['props']=[door([.5,0,14.1],'monastery',3.141593,'в монастырь'),door([-.5,0,-14.1],'heart',0,'к Сердцу Тьмы'),prop('table',[-2,0,-7.5]),prop('npc_stranger',[2.5,0,-10.5],dialogueId='catacombs_stranger'),prop('crate',[2.9,0,5]),light('torch',[-4.6,1,8]),light('torch',[4.6,1,0]),light('torch',[-4.6,1,-10])]
resources(d,[[-2.65,.9,-7.5],[2.9,.84,5]],[-1.4,.9,-7.5])
d['triggers']=[trigger('catacombs',[0,0,9.5],'Похмелье: Ты помнишь письмо. Держись за него. Хоть за что-нибудь.',2)]
write('levels','catacombs',d)
d=room('heart','Сердце Тьмы',5,8.4,[0,6.7],True);walls(d,7)
d['spawnFromDoor']['catacombs']=d['spawn'].copy()
d['props']=[door([.5,0,8.5],'catacombs',3.141593,'вернуться за воспоминаниями'),prop('heart',[0,.09,-2],event='heart'),light('brazier',[-4,0,1.2]),light('brazier',[4,0,1.2])]
d['triggers']=[trigger('heart',[0,0,4],'Дед: Ну вот. Мы и дома. Не вспоминай — просто прими.',2)]
write('levels','heart',d)
for i,(level,pos,title,text) in enumerate(notes,1):
 path=ROOT/'assets/maps/levels'/(level+'.json');d=json.loads(path.read_text())
 d['props'].append(prop('note',pos,itemId=f'note_{i:02}',itemName=title,itemDesc=f'Свидетельство {i} из 8. Можно прочесть в инвентаре.',readable=True,readText=text,noteIndex=i))
 write('levels',level,d)
