from pathlib import Path
import numpy as np
import wave,subprocess
ROOT=Path(__file__).resolve().parents[1]
SR=32000
rng=np.random.default_rng(215)
def note(freq,dur,kind):
 t=np.arange(int(dur*SR))/SR
 if kind=='pluck':
  s=sum(np.sin(2*np.pi*freq*k*t+rng.uniform(-.02,.02))*np.exp(-t*(1.4+k*.9))/k**1.3 for k in range(1,7))
  s*=np.minimum(t/.015,1)
 else:
  s=(np.sin(2*np.pi*freq*t+.002*np.sin(t*3))+np.sin(2*np.pi*(freq*1.002)*t)*.35+np.sin(2*np.pi*freq*2*t)*.15)
  s*=np.sin(np.pi*np.clip(t/dur,0,1))**2
 s*=np.clip((dur-t)/.4,0,1)
 return s

def track(key,duration,dark):
 n=int(duration*SR);mix=np.zeros((n,2),dtype=np.float64)
 def add(freq,start,dur,level,pan,kind='pluck'):
  sig=note(freq,dur,kind)*level;idx=int(start*SR);end=min(idx+len(sig),n)
  if end<=idx:return
  mix[idx:end,0]+=sig[:end-idx]*np.sqrt((1-pan)/2);mix[idx:end,1]+=sig[:end-idx]*np.sqrt((1+pan)/2)
 if dark:
  for st,f in [(0,55),(0,82.4069),(16,65.4064),(32,73.4162),(48,55)]:add(f,st,16,.035,-.2,'pad');add(f/2,st,16,.03,.2,'pad')
  for st,f in [(4,220),(13,261.6256),(26,293.6648),(39,246.9417),(51,220)]:add(f,st,5,.016,(rng.random()-.5)*.8)
 else:
  progression=[146.8324,130.8128,174.6141,110.0]
  for bar in range(16):
   root=progression[(bar//2)%4]
   for k in [1,1.5]:add(root*k,bar*4,4.7,.025,(k-1.25)*.8,'pad')
   for beat,k in enumerate([1,1.5,2,1.5]):add(root*k,bar*4+beat,2,.052,-.25+beat/6)
  melody=[440,0,349.2282,392,329.6276,0,293.6648,0,349.2282,440,392,349.2282,329.6276,293.6648,0,0]
  for i,f in enumerate(melody*2):
   if f:add(f,1+i*1.9,3,.026,.25)
 for delay,level in [(.171,.22),(.397,.17),(.731,.12),(1.11,.065)]:
  off=int(delay*SR);mix[off:]+=mix[:-off,::-1]*level
 fade=np.minimum(np.arange(n)/SR/2.5,1)*np.minimum((n-np.arange(n))/SR/3.5,1);mix*=fade[:,None]
 peak=np.max(np.abs(mix));mix*=.34/max(.34,peak)
 out=ROOT/'assets/audio/music';out.mkdir(parents=True,exist_ok=True)
 wav=ROOT/'tools'/(key+'.wav')
 with wave.open(str(wav),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-c:a','libvorbis','-q:a','4',str(out/(key+'.ogg'))],check=True);wav.unlink()
 print(key, 'seconds', duration, 'peak',round(float(np.max(np.abs(mix))),3))
track('tavern_music',64,False)
track('dark_ambient',64,True)
