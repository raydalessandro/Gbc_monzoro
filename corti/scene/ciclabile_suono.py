# scene/ciclabile_suono.py — i suoni della prova sulla ciclabile: passi, bici, unghie del gallo, sera. Uso: python3 ciclabile_suono.py tempi.json uscita.wav
# I tempi vengono dai movimenti (ciclabile_tempi.ts). Niente voci: le battute sono un segnaposto.
import json, sys, wave
import numpy as np
T=json.load(open(sys.argv[1])); R=48000; D=T["dura"]; n=int(R*D); t=np.arange(n)/R; g=np.random.default_rng(11)
def banda(x,a,b):
    F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/R); F*=1/(1+(a/np.maximum(f,1))**4)*1/(1+(f/b)**4); return np.fft.irfft(F,len(x))
def curva(P): return np.interp(t,[p[0] for p in P],[p[1] for p in P])
out=np.zeros((2,n))
def metti(s,x,v,pan):
    i=int(s*R)
    if i<0 or i>=n: return
    m=min(len(x),n-i); out[0,i:i+m]+=x[:m]*v*np.sqrt(1-pan); out[1,i:i+m]+=x[:m]*v*np.sqrt(pan)
# quanto si è vicini, inquadratura per inquadratura
def stacco(s,L): return [v for q,v in L if q<=s][-1]
GENTE=[(0,.75),(5.4,.7),(9.9,1.5),(11,.8),(15.4,.9),(18.3,.3),(22.7,.3)]
BICI=[(0,.8),(5.4,.75),(9.9,1.2),(11,.65),(15.4,.5),(18.3,.22),(22.7,.22)]
def via(s): return 1. if s<17 else max(.12,1-(s-17)*.085)   # il gruppo si allontana
def passo(peso,sfrega,m=int(.34*R)):
    q=np.arange(m)/R
    tacco=np.sin(2*np.pi*(62+18*peso)*q*(1-.8*q))*np.exp(-q/.026)*peso
    suola=banda(g.standard_normal(m),500,2600)*np.exp(-q/.018)*1.1
    # poi la suola striscia: non alzano i piedi
    s=banda(g.standard_normal(m),1400,5200)*np.exp(-((q-.12)/.055)**2)*2.1*sfrega
    return tacco+suola+s
for k,s in enumerate(T["lei"]): metti(s,passo(.45,.34*g.uniform(.6,1.2)),.125*stacco(s,GENTE)*via(s)*g.uniform(.8,1.1),.42)
for k,s in enumerate(T["lui"]): metti(s,passo(1.0,.22*g.uniform(.5,1.2)),.15*stacco(s,GENTE)*via(s)*(1.08 if k%2 else .92),.62)
def unghia(m=int(.03*R)):
    q=np.arange(m)/R; return sum(banda(g.standard_normal(m),2600,8000)*np.exp(-np.maximum(0,q-d)/.0022)*(q>=d) for d in (0,.004,.009))
for s in T["unghie"]: metti(s,unghia(),.05*stacco(s,[(0,.6),(5.4,.8),(9.9,.9),(11,.4),(15.4,1.3),(18.3,1.4),(22.7,1.3)])*(1 if s<26 else max(.3,1-(s-26)*.25)),.66 if s<18.3 else .52)
# la bici: il motore piccolo, le gomme larghe, la ruota libera quando non pedala
lontano=np.array([via(s) for s in t[::480]]); lontano=np.interp(t,t[::480],lontano)
vic=np.array([stacco(s,BICI) for s in t[::480]]); vic=np.interp(t,t[::480],vic)*lontano
tira=np.interp(t,np.arange(len(T["tira"]))/10,T["tira"]); fermo=np.clip(1-tira/.7,0,1)
giri=.012*np.sin(2*np.pi*.37*t)
f0=2*np.pi*np.cumsum(148*(1+giri+.02*fermo))/R
motore=(np.sin(f0)*.5+np.sin(2*f0+.4)*.35+np.sin(5*f0)*.12+np.sin(8*f0)*.05)*(.55+.45*fermo)*.02
gomme=banda(g.standard_normal(n),160,900); gomme*=.009/gomme.std()*(1+.25*np.sin(2*np.pi*.87/1.63*t))
tac=(np.mod(t*13.5,1)<.02)*fermo; tac=banda(tac*g.standard_normal(n),2200,7000); tac*=.009/max(1e-9,tac.std())*fermo
b=(motore+gomme+tac)*vic; out[0]+=b*.8; out[1]+=b*.6
# la sera: aria, la strada grande lontana, due grilli in ritardo sulla stagione, una macchina che passa altrove nel silenzio
aria=banda(g.standard_normal(n),60,420); aria*=.0065/aria.std(); alto=banda(g.standard_normal(n),900,3000); alto*=.0022/alto.std()*(1+.5*np.sin(2*np.pi*.11*t))
out+=aria+alto
for f,per,fa,v,pan in [(4180,1.13,.2,.008,.2),(4530,1.71,.7,.005,.85)]:
    q=(t+fa)%per; imp=np.where(q<.36,np.clip(np.sin(2*np.pi*q*25),0,1)**1.5,0)*np.minimum(1,q/.05); s=v*imp*np.sin(2*np.pi*f*t); out[0]+=s*(1-pan); out[1]+=s*pan
auto=banda(g.standard_normal(n),90,700); auto*=.022/auto.std()*np.exp(-((t-24.6)/1.5)**2); p=np.clip((t-22)/5,0,1); out[0]+=auto*(1-p); out[1]+=auto*p
out*=np.minimum(1,np.minimum(t/.4,(D-t)/.9)); out=np.tanh(out*3)*.85; print("picco",abs(out).max(),"media",out.std())
w=wave.open(sys.argv[2],"wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(out.T,-1,1)*32767).astype("<i2").tobytes())
