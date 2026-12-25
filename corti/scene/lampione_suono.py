# scene/lampione_suono.py — i suoni della prova: grilli, ronzio del lampione, scatto. Uso: python3 lampione_suono.py uscita.wav [sospesa | quieto <secondi>: il lampione resta acceso]
import numpy as np, wave, sys
Q="quieto" in sys.argv; R=48000; D=int(sys.argv[3]) if Q else 19; n=R*D; t=np.arange(n)/R; g=np.random.default_rng(3)
def lento(x,k): return np.convolve(x,np.ones(k)/k,'same')
aria=lento(g.standard_normal(n),220); aria*=0.012/aria.std()
gr=np.zeros((2,n))
for f,per,fase,v,pan in [(4300,.92,.1,.02,.25),(4720,1.27,.5,.014,.8),(3950,1.71,.9,.009,.55)]:
    q=(t+fase)%per; imp=np.where(q<.33,np.clip(np.sin(2*np.pi*q*27),0,1)**1.5,0)*np.minimum(1,q/.05)
    s=v*imp*np.sin(2*np.pi*f*t); gr[0]+=s*(1-pan); gr[1]+=s*pan
acc=np.where((t<15)|Q,1.,0.)
sf=(not Q)&(t>=14.5)&(t<15)&(np.floor(t*8)%2==0); acc[sf]=.2
acc=lento(acc,200)
ronzio=.018*(np.sin(2*np.pi*100*t)+.6*np.sin(2*np.pi*200*t)+.35*np.sin(2*np.pi*300*t)+.2*np.sin(2*np.pi*700*t))*acc
tac=np.zeros(n)
for s,v in [] if Q else [(14.5,.1),(14.625,.06),(14.75,.1),(14.875,.06),(15,.32)]:
    i=int(s*R); m=int(.09*R); e=np.exp(-np.arange(m)/R/.012)
    tac[i:i+m]+=v*e*(.5*g.standard_normal(m)+np.sin(2*np.pi*170*np.arange(m)/R))
# col buio i grilli tacciono un attimo, poi tornano
if not Q: gr*=np.interp(t,[0,15,15.05,16.5,18,19],[1,1,.0,.0,1,1])
# la lattina che cade nel buio: tre rimbalzi di latta (cade da circa 1,1 m a 15,25 s)
if 'sospesa' in __import__('sys').argv:
    for s,v in [(15.72,.34),(15.93,.17),(16.05,.08)]:
        i=int(s*R); m=int(.35*R); q=np.arange(m)/R
        tac[i:i+m]+=v*(sum(a*np.sin(2*np.pi*f*q)*np.exp(-q/d) for f,a,d in [(1180,.6,.05),(2730,.5,.04),(4410,.35,.025),(6900,.2,.015)])+.4*g.standard_normal(m)*np.exp(-q/.006))
out=np.stack([gr[0]+aria+ronzio+tac,gr[1]+np.roll(aria,900)+ronzio+tac])
out*=2.2*np.minimum(1,np.minimum(t/.4,(D-t)/.5)); out*=min(1,.8/abs(out).max()); print('picco',abs(out).max())
w=wave.open(__import__('sys').argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(out.T,-1,1)*32767).astype('<i2').tobytes())
