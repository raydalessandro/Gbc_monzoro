# scene/campetto_suono.py — i suoni della prova al campetto: grilli, aria fra le foglie, il ronzio del globo. Uso: python3 campetto_suono.py uscita.wav
import sys, wave
import numpy as np
R=48000; D=16.5; n=int(R*D); t=np.arange(n)/R; g=np.random.default_rng(8)
def banda(f0,f1):
    X=np.fft.rfft(g.standard_normal(n)); f=np.fft.rfftfreq(n,1/R)
    x=np.fft.irfft(X*np.exp(-.5*(np.log(np.maximum(f,1)/np.sqrt(f0*f1))/np.log(f1/f0)*2)**2),n); return x/x.std()
# le foglie: folate lente, diverse a destra e a sinistra
folata=lambda a: .35+.65*np.clip(np.sin(2*np.pi*t/7.3+a)*.6+np.sin(2*np.pi*t/3.1+2*a)*.4,0,1)**1.5
foglie=[.0085*banda(900,5200)*folata(a) for a in (.4,1.3)]
notte=.008*banda(60,320)
gr=np.zeros((2,n))
for f,per,fase,v,pan in [(4180,.98,.3,.016,.8),(4610,1.33,.7,.012,.2),(3890,1.83,.2,.007,.5)]:
    q=(t+fase)%per; imp=np.where(q<.33,np.clip(np.sin(2*np.pi*q*27),0,1)**1.5,0)*np.minimum(1,q/.05)
    s=v*imp*np.sin(2*np.pi*f*t); gr[0]+=s*(1-pan); gr[1]+=s*pan
ronzio=.008*(np.sin(2*np.pi*100*t)+.6*np.sin(2*np.pi*200*t)+.3*np.sin(2*np.pi*300*t))
out=np.stack([gr[c]+foglie[c]+notte+ronzio for c in (0,1)])
out*=2.2*np.minimum(1,np.minimum(t/.4,(D-t)/.5)); out*=min(1,.8/abs(out).max()); print('picco',abs(out).max())
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(out.T,-1,1)*32767).astype('<i2').tobytes())
