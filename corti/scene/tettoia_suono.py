# scene/tettoia_suono.py — i suoni della scena sotto la tettoia: grilli e ronzio come alla panchina, la lamiera che si raffredda, un'auto lontana.
# Uso: python3 tettoia_suono.py uscita.wav [secondi] [quando si passa dietro]
import sys, wave
import numpy as np
R=48000; D=float(sys.argv[2]) if len(sys.argv)>2 else 16.6; DIETRO=float(sys.argv[3]) if len(sys.argv)>3 else 13.1
n=int(R*D); t=np.arange(n)/R; g=np.random.default_rng(3)
def lento(x,k): return np.convolve(x,np.ones(k)/k,'same')
aria=lento(g.standard_normal(n),220); aria*=0.012/aria.std()
gr=np.zeros((2,n))
for f,per,fase,v,pan in [(4300,.92,.1,.02,.25),(4720,1.27,.5,.014,.8),(3950,1.71,.9,.009,.55)]:
    q=(t+fase)%per; imp=np.where(q<.33,np.clip(np.sin(2*np.pi*q*27),0,1)**1.5,0)*np.minimum(1,q/.05)
    s=v*imp*np.sin(2*np.pi*f*t); gr[0]+=s*(1-pan); gr[1]+=s*pan
# da dietro il lampione sta a destra e un po' più vicino
dietro=lento((t>=DIETRO).astype(float),400)
ronzio=.018*(np.sin(2*np.pi*100*t)+.6*np.sin(2*np.pi*200*t)+.35*np.sin(2*np.pi*300*t)+.2*np.sin(2*np.pi*700*t))
# la lamiera che si raffredda: un tic secco, e la lastra che gli risponde appena
tic=np.zeros(n)
for s,v in [(1.55,.05),(7.35,.03),(DIETRO+1.45,.075),(DIETRO+1.62,.03)]:
    i=int(s*R); m=min(int(.5*R),n-i); q=np.arange(m)/R
    if m>0: tic[i:i+m]+=v*(sum(a*np.sin(2*np.pi*f*q)*np.exp(-q/d) for f,a,d in [(412,.7,.10),(871,.6,.07),(1490,.45,.045),(2630,.3,.02)])+.6*g.standard_normal(m)*np.exp(-q/.003))
# un'auto passa lontano, sulla provinciale, e non si ferma
c=DIETRO+1.6; pan=np.clip(.5+(t-c)*.16,.1,.9)
auto=lento(lento(g.standard_normal(n),160),90); auto*=.02/auto.std()*np.exp(-((t-c)/1.5)**2)
out=np.stack([gr[0]+aria+ronzio*(1-.35*dietro)+tic*.9+auto*(1-pan),gr[1]+np.roll(aria,900)+ronzio*(1+.25*dietro)+tic+auto*pan])
out*=2.2*np.minimum(1,np.minimum(t/.4,(D-t)/.5)); out*=min(1,.8/abs(out).max()); print('picco',round(abs(out).max(),3))
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(out.T,-1,1)*32767).astype('<i2').tobytes())
