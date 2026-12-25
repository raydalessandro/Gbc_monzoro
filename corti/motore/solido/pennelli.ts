// motore/solido/pennelli.ts — i programmi della scheda video: come si dipinge un punto, e come si finisce il quadro.
//
// Prima passata: ogni punto prende colore, grana del pennello e luce. Seconda: dal quadro si ricavano le righe d'inchiostro
// (dove cambia pezzo o dove la forma fa un gradino), poi l'aria, la nebbia, il cielo. Una mano sola per tutto il mondo.

import { ARIA_GLSL } from "./aria";

const RUMORE = `
float caso(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float rumore(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(caso(i),caso(i+vec3(1,0,0)),f.x),mix(caso(i+vec3(0,1,0)),caso(i+vec3(1,1,0)),f.x),f.y),
mix(mix(caso(i+vec3(0,0,1)),caso(i+vec3(1,0,1)),f.x),mix(caso(i+vec3(0,1,1)),caso(i+vec3(1,1,1)),f.x),f.y),f.z);}
float piatto(vec2 p){return rumore(vec3(p,7.3));}
`;

/** L'aria piega erba e foglie: vale per il quadro e per le ombre. Ogni filo ha la sua molla e il suo ritardo. */
const VENTO = `
uniform float tempo;${ARIA_GLSL}
vec3 soffia(vec3 p,vec3 r,float k){
  if(k>11.5&&k<12.5){float d=r.x-1.;vec3 v=soffio(p.xz,tempo-.25*d);float h=max(r.y,0.);float trema=.10*sin(tempo*(5.+3.*d)+d*40.)*length(v);vec3 q=v*(.55+.5*d+trema)*h*min(1.,h*1.6)*1.1;return p+vec3(q.x,-.35*dot(q,q)/max(h,.05),q.z);}
  if(k>6.5&&k<7.5){vec2 c=floor(r.xz*1.3+r.y);float d=dado1(c.x*3.3+c.y*7.7);vec3 v=soffio(p.xz,tempo-.5*d);float l=length(v);return p+v*(.05+.03*sin(tempo*(1.1+.7*d)+d*30.))+vec3(sin(tempo*(6.+3.*d)+p.y*9.),cos(tempo*(5.+3.*d)+p.x*9.),sin(tempo*5.5+p.z*9.))*.012*l;}
  // solo le fronde: roccia, intonaco e pelo hanno numeri più alti, e non devono dondolare
  if(k>12.5&&k<13.5){vec3 v=soffio(p.xz,tempo-.3);float l=length(v);return p+v*(.06+.03*sin(tempo*1.3+dot(p,vec3(.9,.6,.7))));}
  return p;}
`;

/** I posti si contano dall'occhio e non dal centro del mondo: a due chilometri dalla piazza i decimali finiscono, e la fodera bucherebbe il mantello. */
export const VERTICI = `#version 300 es
precision highp float;
layout(location=0)in vec3 posto;layout(location=1)in vec3 nor;layout(location=2)in vec3 rip;layout(location=3)in vec3 col;layout(location=4)in vec2 che;
uniform mat4 vp;uniform mat4 vs;uniform vec3 occhio;${VENTO}
out vec3 W;out vec3 N;out vec3 R;out vec3 C;flat out vec2 K;out vec3 S;
void main(){W=soffia(posto,rip,che.x);N=nor;R=rip;C=col;K=che;vec4 s=vs*vec4(W,1.);S=s.xyz*.5+.5;gl_Position=vp*vec4(W-occhio,1.);}`;

export const OMBRA_V = `#version 300 es
precision highp float;
layout(location=0)in vec3 posto;layout(location=2)in vec3 rip;layout(location=4)in vec2 che;
uniform mat4 vs;${VENTO}
void main(){gl_Position=vs*vec4(soffia(posto,rip,che.x),1.);}`;
export const OMBRA_F = `#version 300 es
precision highp float;void main(){}`;

export const PUNTI = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 W;in vec3 N;in vec3 R;in vec3 C;flat in vec2 K;in vec3 S;
layout(location=0)out vec4 tinta;layout(location=1)out vec4 forma;
uniform vec3 occhio;uniform vec3 sole;uniform vec3 cLuce;uniform vec3 cOmbra;uniform vec3 cTerra;uniform float tempo;
uniform sampler2DShadow buio;uniform float passoBuio;uniform float metroBuio;uniform float granoBuio;uniform float conBuio;uniform sampler2D visi;uniform vec4 profili;
uniform vec4 lumeP[4];uniform vec3 lumeC[4];
uniform vec4 piedi[12];uniform int quantiPiedi;
uniform vec3 dx;uniform vec3 su;
${RUMORE}
// foglie a macchie: la foglia più vicina di otto, quanto è lontana e chi è
vec2 foglie_(vec3 q){vec3 i=floor(q-.5);vec2 m=vec2(9.,0.);for(int k=0;k<8;k++){vec3 g=i+vec3(k&1,(k>>1)&1,k>>2);float h=caso(g);vec3 o=g+.2+.6*vec3(h,caso(g+17.),fract(h*7.7));vec3 d=q-o;float e=dot(d,d);if(e<m.x)m=vec2(e,fract(h*13.1));}return vec2(sqrt(m.x),m.y);}
float grana(vec3 p,float f){vec3 q=p*f;float w=length(fwidth(q));return (rumore(q)-.5)*clamp(1.35-w*.8,0.,1.);}
void main(){
  vec3 n=normalize(N);vec3 v=normalize(occhio-W);
  // il pelo dipinto vale come i capelli per la luce, ma ha la sua mano; sul bordo i peli corti sgranano la sagoma, senza ciocche.
  // una balza (pelo.ts) porta in R.z quanto si è scesi, da 0 alla radice a 1 in punta: si sfrangia in punta e nasce senza scalino
  float k=K.x;bool pelo=k>15.5;vec3 P=R;if(pelo){bool falda=k>16.5;k=2.;if(falda)P.z=floor(R.z);
    float w=length(fwidth(P.xz))*150.;float vede=clamp(1.5-w,0.,1.);float e=rumore(P*vec3(150.,17.,150.));
    if(K.y<239.5&&abs(dot(n,v))<.30*smoothstep(.42,.85,e)*vede)discard; // i visi (240…) hanno il bordo pieno: sotto c'è la gorgiera, e un buco farebbe vedere il prato
    if(falda){float t=fract(R.z);float x=P.x+.012*(rumore(vec3(P.x*20.,P.y*9.,P.z*7.))-.5);float g=x*30.+P.z*3.1,h=x*105.+P.z*5.3;
      float lungo=.40+.34*(1.-abs(2.*fract(g)-1.))*(.35+.65*caso(vec3(floor(g),1.5,2.5)))+.30*(1.-abs(2.*fract(h)-1.))*(.4+.6*caso(vec3(floor(h),5.5,1.5)));
      if(t>lungo||t<.20*e)discard;}}
  bool filo=k>11.5&&k<12.5;
  // un filo d'erba prende la luce del prato anche visto da dietro; da lontano si fonde col prato, o diventa un puntino nero
  if(dot(n,v)<0.&&!gl_FrontFacing&&!filo)n=-n;
  float via=filo?smoothstep(7.,24.,distance(occhio,W)):0.;vec3 c=C;float lucido=0.;float mosso=0.;float fascia=.34;
  if(pelo){
    // la mano dell'acquerello: chiazze larghe, tocchi chiari allungati nel verso del pelo, e pochi segni corti di pennino qua e là
    float m=grana(P*vec3(1.,.5,1.),7.)+.7*grana(P*vec3(1.,.4,1.),19.);c*=1.+.42*m;
    float w=length(fwidth(P*vec3(60.,8.,60.)));float d=rumore(P*vec3(52.,8.,52.)+2.*rumore(P*9.));c=mix(c,c*1.42+.016,smoothstep(.56,.80,d)*.55*clamp(1.4-w*.7,0.,1.));
    c*=1.-.30*smoothstep(.58,.82,rumore(P*vec3(44.,6.,44.)+31.))*clamp(1.4-w*.7,0.,1.);
    float w2=length(fwidth(P.xz))*300.;float t=rumore(P*vec3(300.,16.,300.)+7.);c*=1.-.30*smoothstep(.66,.84,t)*smoothstep(.40,.70,rumore(P*vec3(11.,7.,11.)+50.))*clamp(1.5-w2*.9,0.,1.);}
  else if(k<.5){c*=1.+.10*grana(R,38.);c*=1.+.09*grana(R*vec3(1,.4,1),160.);}
  else if(k<1.5){float g=grana(R,22.)*.7+grana(R,75.)*.9+grana(R,210.)*.9;c*=1.+.17*g;float w=length(fwidth(R*95.));float f=rumore(R*vec3(95.,80.,95.)+3.*rumore(R*40.))-.5;c*=1.-.13*(1.-smoothstep(.0,.055+w*.12,abs(f)))*clamp(1.4-w,0.,1.);c=mix(c,c*1.18+.03,smoothstep(.16,.36,grana(R,140.))*.35);}
  else if(k<2.5){float g=grana(R*vec3(1.,.07,1.),120.)+.8*grana(R*vec3(1.,.05,1.),300.);c*=1.+.62*g;c=mix(c,c*1.35+.03,smoothstep(.12,.45,grana(R*vec3(1.,.06,1.),70.))*.55);}
  else if(k<3.5){
    // un occhio su una faccia di pelo (R.z oltre 2: quanto sta avanti): sotto la pittura il pelo continua, dal naso in fuori
    if(R.z>2.){float a=atan(R.x,R.y+.3);vec3 f=vec3(sin(a)*.17,(R.z-2.-.9*length(R.xy))*.3,cos(a)*.17);float g=grana(f*vec3(1.,.07,1.),120.)+.8*grana(f*vec3(1.,.05,1.),300.);c*=1.+.62*g;}
    else{c*=1.+.05*grana(R,5.);c*=1.+.05*grana(R,26.);}
    // il viso è dipinto davanti alla testa e svanisce dove la testa gira via, così di profilo non resta mezzo occhio sul bordo: R è il posto sulla testa, in mezze facce; il riquadro lo dice C.r in più di 2
    float posto=floor(K.y-240.+.5);
    // e come fa chi disegna a mano, quando la testa si gira il viso dalla nostra parte scivola verso la guancia: così di profilo l'occhio si legge ancora
    float gira=profili[int(posto)];float px=R.x;if(px*gira>0.){float x=abs(px);px=sign(px)*mix(x,x<.55?.51*x:.28+1.47*(x-.55),abs(gira));}
    if(R.z>-.05){vec2 q=vec2(px/2.7+.5,(R.y+1.45)/2.7);if(q.x>.002&&q.x<.998&&q.y>.002&&q.y<.998){vec4 f=texture(visi,vec2((q.x+mod(posto,2.))*.5,(q.y+floor(posto/2.))*.5));float s=smoothstep(-.05,.18,R.z)*smoothstep(.04,.24,dot(n,v));c=c*(1.-f.a*s)+f.rgb*s;}}
  }
  else if(k<4.5){
    float verde=smoothstep(-.02,.10,c.g-c.r+.04);float lontano=smoothstep(15.,160.,length(occhio-W));
    float g=grana(W,.23)*.35+grana(W,.9)*.30+grana(W,3.7)*.22+grana(W,15.)*.30+grana(W,55.)*.34;
    float monte=smoothstep(330.,620.,W.y);if(monte>0.){float cr=grana(W*vec3(1.,.35,1.),.021)+.7*grana(W*vec3(1.,.3,1.),.06)+.4*grana(W,.16);c*=1.+.42*cr*monte;n=normalize(n+vec3(grana(W+70.,.024),0.,grana(W+130.,.024))*1.3*monte+vec3(grana(W+7.,.07),0.,grana(W+13.,.07))*.8*monte);
      // da vicino la montagna è roccia: strati, colature e crepe, che da lontano svaniscono da sole
      float pend=(1.-smoothstep(.55,.85,n.y))*monte*(1.-verde);float col_=grana(W*vec3(1.,.16,1.),.35)+.8*grana(W*vec3(1.,.2,1.),1.1)+.5*grana(W*vec3(1.,.5,1.),4.);c*=1.+.55*col_*pend;
      n=normalize(n+vec3(grana(W*vec3(1.,.25,1.)+7.,.3),grana(W+3.,.4)*.6,grana(W*vec3(1.,.25,1.)+13.,.3))*.9*pend);}
    // la terra battuta: chiazze più chiare dove si passa, briciole e sassolini sotto i piedi
    float vicino=1.-smoothstep(5.,26.,length(occhio-W));float terra_=1.-verde;
    c*=1.+terra_*(.16*grana(W,.55)+.13*smoothstep(-.1,.4,grana(W+9.,.21)));
    if(vicino>0.&&terra_>0.){vec2 b=foglie_(vec3(W.x,0.,W.z)*vec3(6.5,1.,6.5));float gr=.05+.16*b.y*b.y;float dentro=1.-smoothstep(gr,gr+.05+length(fwidth(W.xz))*6.5,b.x);c=mix(c,c*(b.y>.55?.66:1.22),dentro*step(.38,b.y)*vicino*terra_*.8);
      float solco=grana(vec3(W.x*.6+W.z*.2,1.,W.z),2.6)+.5*grana(W,9.);c*=1.-.16*smoothstep(.12,.34,solco)*terra_*vicino;}
    // nell'erba il pennello va in su, nella terra gira col passo
    float tratto=grana(vec3(W.x*1.,W.y*.4,W.z*.22),mix(9.,1.1,lontano))*.55+grana(vec3(W.x*.35,W.y,W.z*1.),mix(17.,2.3,lontano))*.4;
    c*=1.+mix(.26*g,.20*g+.34*tratto,verde);
    c=mix(c,c*vec3(1.07,1.04,.88),smoothstep(-.1,.45,grana(W,.31)));c=mix(c,c*vec3(.90,.96,1.02),smoothstep(.0,.45,grana(W+31.,.17)));}
  else if(k<5.5){float g=grana(R,2.2)+grana(R*vec3(1,2.2,1),6.)+.8*grana(R,24.)+.5*grana(R,90.);c*=1.+.36*g;float m=smoothstep(.12,.3,grana(R,3.1)+.35*(n.y-.55))*(1.-smoothstep(1.45,1.6,C.r/max(C.b,.01)));c=mix(c,c*vec3(.86,.98,.66),m*.55);} // il muschio sta sulla pietra, non sul cotto e sul pane
  else if(k<6.5){float g=grana(R*vec3(9.,.5,9.),7.)+.7*grana(R*vec3(9.,.4,9.),22.);c*=1.+.42*g;}
  else if(k<7.5){float g=grana(R,1.6)*.8+grana(R,5.)*.7+grana(R,19.)*.5;c*=1.+.34*g;c=mix(c,c*vec3(1.14,1.05,.72),smoothstep(.05,.45,grana(R,.9)));fascia=.75;}
  else if(k>14.5){
    // la rupe: strati e colature, crepe sottili, il muschio dove si appoggia l'acqua e il lichene chiaro dove il colore tende al verde
    float verde=clamp((c.g-c.r+.03)*14.,0.,1.);c=mix(c,vec3(dot(c,vec3(.36,.36,.28)))*vec3(1.05,1.,.92),verde*.7);
    float g=grana(R,.33)*.5+grana(R,1.3)*.5+grana(R,5.)*.6+grana(R,19.)*.6+grana(R,70.)*.4;
    float cola=grana(R*vec3(1.,.10,1.),2.1)+.6*grana(R*vec3(1.,.14,1.),7.);
    c*=1.+.34*g+.24*cola;c=mix(c,c*vec3(1.07,1.,.89),smoothstep(-.05,.4,grana(R+40.,.5)));c=mix(c,c*vec3(.90,.95,1.01),smoothstep(-.05,.4,grana(R+90.,.35)));
    float w=length(fwidth(R));float cr=abs(rumore(R*vec3(1.6,.22,1.6)+.5*rumore(R*3.1))-.5);c*=1.-.42*(1.-smoothstep(.0,.010+w*.6,cr))*clamp(1.3-w*5.,0.,1.)*smoothstep(.42,.6,rumore(R*.9+20.));
    float m_=n.y*1.05+.55*(rumore(R*1.7)-.5)+.5*(rumore(R*6.)-.5);c=mix(c,vec3(.42,.46,.25)*(1.+.7*grana(R,24.)+.5*grana(R,80.)),smoothstep(.42,.62,m_)*.85);
    float l_=rumore(R*1.25)*.5+rumore(R*4.1+9.)*.32+rumore(R*13.)*.18;float so=mix(.72,.47,verde);
    float li=smoothstep(so,so+.02+w*.5,l_);c=mix(c,vec3(.66,.71,.58)*(.94+.7*grana(R,30.)+.5*grana(R,90.)),li*.82);c*=1.-.22*(1.-smoothstep(.0,.012+w*.4,abs(l_-so)))*clamp(1.3-w*5.,0.,1.);
    fascia=.42;}
  else if(k<8.5||k>13.5){
    // pietre a corsi storti: ogni corso ha i suoi tagli, ogni pietra la sua tinta, la malta è chiara e affonda
    vec2 q=R.xy+vec2(.07,.045)*vec2(piatto(R.xy*2.3)-.5,piatto(R.xy*2.3+7.)-.5)*2.2+.05*(piatto(R.xy*.7)-.5);
    float w=length(fwidth(R.xy));float corso=q.y/.235;float fila=floor(corso);float fy=fract(corso);
    float largo=.27+.17*caso(vec3(fila,1.7,R.z));float cx=q.x/largo+caso(vec3(fila,4.1,R.z))*9.;float col=floor(cx);float fx=fract(cx);
    float taglio=.5+.16*(caso(vec3(col,fila,8.))-.5);
    if(caso(vec3(col,fila,2.5))>.72){fy=fy<taglio?fy/taglio:(fy-taglio)/(1.-taglio);col+=fract(corso)<taglio?.0:.37;}
    vec2 e=min(vec2(fx,fy),1.-vec2(fx,fy))*vec2(largo,.235);float m=min(e.x,e.y)-.012*rumore(vec3(R.xy*13.,2.));m=min(m,(e.x+e.y)*.55);
    float da=1.-smoothstep(.006,.020+w*1.2,m);float vede=clamp(1.5-w*14.,0.,1.);
    float t=caso(vec3(col,fila,5.));vec3 pietra=c*(.80+.42*t);pietra=mix(pietra,pietra*vec3(1.10,.97,.80),caso(vec3(fila,col,6.)));pietra=mix(pietra,pietra*vec3(.88,.96,1.08),step(.76,caso(vec3(col,6.,fila))));
    float g=grana(R,7.)*.7+grana(R,26.)*.8+.6*grana(R,80.);pietra*=1.+.30*g;
    pietra*=1.-.20*smoothstep(.055,.0,m)*vede;pietra*=1.+.10*(1.-fy)*vede-.05*vede;
    vec3 malta=mix(c,vec3(.80,.73,.62),.5)*(.86+.2*grana(R,60.));
    c=mix(pietra,malta,da*vede*.72);c*=1.-.26*(1.-smoothstep(.0,.009+w*.7,abs(m-.017)))*vede*smoothstep(.35,.7,piatto(R.xy*4.)+.25);
    if(k>13.5){
      // l'intonaco steso a mano: tiene in mezzo, e in basso e a chiazze è caduto e si vedono i sassi
      float i_=piatto(R.xy*.62+R.z)*.62+piatto(R.xy*1.9+R.z+5.)*.28+piatto(R.xy*6.5)*.12-.14*(1.-smoothstep(.0,1.1,R.y));
      float su_=smoothstep(.36,.385+w*.6,i_);vec3 calce=mix(C,vec3(.93,.87,.76),.5);
      calce*=1.+.16*grana(R,3.)+.20*grana(R,11.)+.16*grana(R,45.)+.14*(piatto(R.xy*vec2(.9,.5)+3.)-.5);
      calce=mix(calce,calce*vec3(.80,.76,.70),smoothstep(.55,.8,piatto(R.xy*vec2(1.4,.35)+9.))*.5);
      c=mix(c,calce,su_);c*=1.-.24*(1.-smoothstep(.0,.008+w*1.2,abs(i_-.372)))*vede;}
    c=mix(c,c*vec3(.84,.95,.74),smoothstep(.14,.32,grana(R,1.6)+.1*(1.-smoothstep(.0,.9,R.y)))*(k>13.5?.10:.4));}
  else if(k<9.5){mosso=1.;vec2 q=W.xz*.35+vec2(tempo*.10,tempo*.07);float o=piatto(q)+.6*piatto(q*2.7+tempo*.2)+.35*piatto(q*7.);n=normalize(vec3((o-.97)*.22,1.,(piatto(q+9.)-.5)*.22));c*=.86+.26*o;float r=max(0.,dot(reflect(-v,n),sole));lucido=smoothstep(.985,1.,r)+.12*smoothstep(1.25,1.4,o);}
  else if(k<10.5){tinta=vec4(c*(1.+.1*grana(W,20.)),1.);forma=vec4(.5,.5,K.y/255.,1.);return;}
  else if(k<11.5){
    // coppi: file di mezzi tubi; il lato è quello della gronda
    float w=fwidth(R.x)/.22;float vede=clamp(1.7-w*2.4,0.,1.);
    float cx=R.x/.22;float col=floor(cx);float x=fract(cx)*2.-1.;float riga=R.y/.36+.35*caso(vec3(col,2.,1.));float fila=floor(riga);float y=fract(riga);
    vec3 lato=normalize(cross(vec3(0,1,0),n)+vec3(1e-4));n=normalize(n+lato*x*.95*vede);
    float t=caso(vec3(col,fila,3.));c*=.80+.38*t;c=mix(c,c*vec3(1.12,.92,.74),step(.8,caso(vec3(fila,col,9.))));c=mix(c,vec3(.50,.47,.36),.55*step(.90,caso(vec3(fila,col,4.))));
    c*=1.+.34*grana(R,9.)+.26*grana(R,34.);
    float gola=smoothstep(.62,1.,abs(x));c*=1.-.50*gola*vede;
    float wy=fwidth(riga);c*=1.-.45*(1.-smoothstep(.03,.12+wy,y+.10*x*x))*clamp(1.6-wy*1.8,0.,1.);
    c=mix(c,c*vec3(.80,.95,.66),smoothstep(.1,.3,grana(R,1.1))*.5);}
  else if(k>12.5){
    // una chioma vista come massa: tocchi di foglia, ognuno preso dalla luce per conto suo; sul bordo i tocchi si staccano e si vede il cielo
    float w=length(fwidth(R));float vede=clamp(1.7-w*1.6,0.,1.);vec2 f=foglie_(R);vec2 g=foglie_(R*.37+5.);
    float bordo=abs(dot(n,v));if(bordo<(.10+.42*f.y)*vede*step(.12,f.x*1.4+.2*f.y))discard;
    c*=1.+(.46*(f.y-.45)+.30*(g.y-.45))*vede+.18*(g.y-.5);c*=1.-.30*smoothstep(.34,.68,f.x)*vede;
    c=mix(c,c*vec3(1.16,1.08,.70),step(.7,g.y)*.6);
    n=normalize(n+(vec3(f.y,fract(f.y*7.),fract(f.y*31.))-.5)*.95*vede+(vec3(g.y,fract(g.y*7.),fract(g.y*31.))-.5)*.7);fascia=.75;}
  else {c*=(1.+.22*grana(W,2.3))*mix(.62,1.12,smoothstep(0.,.22,R.y));fascia=.8;n=normalize(mix(n,vec3(0,1,0),.75));}

  // la luce: una fascia morbida fra chiaro e scuro, col bordo che trema come il pigmento
  float ndl=dot(n,sole);
  float bordo=(k>2.5&&k<3.5)?.05:.16*(rumore(W*(k<3.5?55.:6.))-.5);
  float t=smoothstep(-.12-bordo,fascia-bordo,ndl);
  if(conBuio>0.&&ndl>-.2){
    vec3 s=S;float rad=max(.09,ndl);s.z-=(.016+.02*(1.-rad)+granoBuio*1.5*sqrt(1.-rad*rad)/rad)*metroBuio;
    if(all(greaterThan(s,vec3(.004)))&&all(lessThan(s,vec3(.996)))){
      float o=0.;float g=6.2832*caso(floor(W*400.));
      for(int i=0;i<6;i++){float a=float(i)*2.4;float r=sqrt((float(i)+.5)/6.)*4.2;o+=texture(buio,vec3(s.xy+vec2(cos(a),sin(a))*r*passoBuio,s.z));}
      vec2 m=abs(S.xy-.5)*2.;float fuori=smoothstep(.86,.99,max(m.x,m.y));
      o=mix(o/6.,1.,max(fuori,via*.75));t*=(k>2.5&&k<3.5)?.7+.3*o:o;
    }
  }
  vec3 amb=mix(cTerra,cOmbra,n.y*.5+.5);
  if(k<3.5&&K.y>.5)amb=mix(amb,vec3(dot(amb,vec3(.34))),.35)*(k>2.5||k<.5?1.27:1.17)+vec3(.035,.02,.0); // chi recita ha sempre un po' di luce di rimbalzo
  if(k>6.5&&k<7.5||k>12.5&&k<13.5)amb=mix(amb,cOmbra*vec3(1.02,1.12,.92),.7); // fra le foglie la luce rimbalza verde
  vec3 L=mix(amb,cLuce,t);
  // il contatto: sotto chi poggia è scuro
  if(k>3.5&&k<6.5||k>10.5&&k<12.5||k>7.5&&k<8.5||k>14.5)for(int i=0;i<quantiPiedi;i++){vec3 q=W-piedi[i].xyz;q.y*=2.5;float d=length(q)/piedi[i].w;L*=1.-.52*exp(-d*d*1.6);}
  for(int i=0;i<4;i++)if(lumeP[i].w>0.){vec3 q=lumeP[i].xyz-W;float d=length(q);float f=max(0.,1.-d/lumeP[i].w);float giu=dot(n,q/d);L+=lumeC[i]*f*f*(.35*smoothstep(-.45,.1,giu)+.65*max(0.,giu+.25));}
  c*=1.+.30*via;
  c*=L;c+=lucido*cLuce*.55;
  // un filo di luce sul bordo di chi sta fra noi e il sole
  if(k<3.5)c*=mix(k>2.5?.94:.76,1.,smoothstep(.0,.62,dot(n,v)));
  if(k<3.5)c+=cLuce*C*.22*pow(1.-max(0.,dot(n,v)),3.)*max(0.,dot(-v,sole)*.5+.5);
  float alto=max(c.r,max(c.g,c.b));if(alto>.72){float giu=.72+.28*(1.-exp(-(alto-.72)/.42));c=mix(c*giu/alto,vec3(giu),clamp((alto-.72)*.55,0.,.42));}
  tinta=vec4(sqrt(max(c,0.)),k>8.5&&k<9.5?0.:k<3.5&&K.y>.5?.35:1.-.8*via); // l'ultimo numero: quanto si scurisce negli angoli (i volti poco). Zero vuol dire acqua: ci pensa la finitura a specchiarci dentro il mondo
  forma=vec4(dot(n,dx)*.5+.5,dot(n,su)*.5+.5,K.y/255.,mosso);
}`;

export const FOGLIO_V = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

/** Quanta luce entra in ogni punto, guardando che cosa gli sta attorno entro tre quarti di metro (rosso), e a che distanza sta (verde, su settanta metri). */
export const ANGOLI = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 q;out vec4 esce;
uniform sampler2D forma;uniform sampler2D fondo;uniform vec2 apre;uniform vec2 piani;
float lontano(vec2 u){float z=texture(fondo,u).r*2.-1.;return 2.*piani.x*piani.y/(piani.y+piani.x-z*(piani.y-piani.x));}
vec3 punto(vec2 u){float d=lontano(u);return vec3((u*2.-1.)*apre*d,-d);}
void main(){
  vec3 P=punto(q);float d=-P.z;if(d>69.){esce=vec4(1);return;}
  vec2 m=texture(forma,q).rg*2.-1.;vec3 n=vec3(m,sqrt(max(0.,1.-dot(m,m))));
  const float R=.75;vec2 giro=min(vec2(.16),vec2(R*.5/d)/apre);
  ivec2 z=ivec2(gl_FragCoord.xy)&3;float k=float((z.x*4+z.y*7+(z.x^z.y)*9)&15)/16.;
  float buio=0.;
  for(int i=0;i<9;i++){
    float a=(float(i)+k)*2.39996+k*6.2832;float r=sqrt((float(i)+k*.9+.08)/9.);
    vec3 v=punto(q+vec2(cos(a),sin(a))*r*giro)-P;float l=length(v)+1e-4;
    float vicino=1.-min(1.,l/(R*1.15));
    buio+=max(0.,dot(n,v)/l-.12)*vicino*(2.-vicino);
  }
  esce=vec4(1.-min(1.,buio/9.*3.6),d/70.,0.,1.);
}`;

export const FINITURA = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 q;out vec4 esce;
uniform sampler2D tinta;uniform sampler2D forma;uniform sampler2D fondo;uniform sampler2D angoli;
uniform vec3 occhio;uniform vec3 dx;uniform vec3 su;uniform vec3 av;uniform vec2 apre;uniform vec2 px;uniform float riga;
uniform vec3 sole;uniform vec3 cLuce;uniform vec3 cAlto;uniform vec3 cBasso;uniform vec4 cNuvole;uniform vec4 aria;uniform float alone;
uniform vec4 nebbia;uniform vec2 nebbiaQ;uniform vec4 squarcio;uniform float tempo;uniform vec2 piani;uniform vec4 fumi[6];uniform int quantiFumi;uniform vec2 tira;
${RUMORE}
float lontano(vec2 u){float z=texture(fondo,u).r*2.-1.;return 2.*piani.x*piani.y/(piani.y+piani.x-z*(piani.y-piani.x));}
// bolle: quanto si è dentro la più vicina di otto palle sparse
float bolle(vec3 q){vec3 i=floor(q-.5);float m=9.;for(int k=0;k<8;k++){vec3 g=i+vec3(k&1,(k>>1)&1,k>>2);vec3 o=g+.25+.5*vec3(caso(g),caso(g+17.),caso(g+41.));vec3 d=q-o;m=min(m,dot(d,d));}return 1.-min(1.,sqrt(m)*1.15);}
float massa(vec3 q){return rumore(q*.8)*.62+bolle(q*1.7+rumore(q*3.)*.5)*.30+bolle(q*4.3)*.15+rumore(q*13.)*.05;}
vec3 sereno(vec3 r){return mix(cBasso,cAlto,1.-exp(-max(r.y,0.)*3.4));}
vec3 cielo(vec3 r){
  float h=max(r.y,0.);vec3 c=sereno(r);
  // nuvole dipinte: masse tonde con la pancia in ombra, e sopra un velo tirato dal vento
  vec3 q=vec3(r.x,r.y*2.1,r.z)*2.9+vec3(tempo*.004,0.,tempo*.0015);
  float f=massa(q);
  float soglia=mix(.86,.50,cNuvole.a)+.16*smoothstep(.25,.75,h)-.05*smoothstep(.2,.0,h);
  float d=smoothstep(soglia,soglia+.04,f)*smoothstep(-.01,.05,r.y);
  float chiaro=0.;if(d>0.)chiaro=smoothstep(-.10,.13,f-massa(q+vec3(sole.x*.16,.17,sole.z*.16)));
  vec3 pancia=mix(mix(cAlto,cNuvole.rgb,.52),cBasso,.25);
  float velo=smoothstep(.45,.8,rumore(vec3(r.x*2.,r.y*9.,r.z*2.)*1.6+4.))*.30*cNuvole.a*smoothstep(.02,.2,h);
  c=mix(c,cNuvole.rgb,velo);c=mix(c,mix(pancia,cNuvole.rgb,chiaro),d*.93);
  c*=1.+.035*(rumore(r*70.)-.5)+.03*(rumore(r*240.)-.5);
  float a=max(0.,dot(r,sole));c+=cLuce*alone*(.55*pow(a,900.)*2.+.32*pow(a,42.)+.20*pow(a,7.));
  return c;}
void main(){
  vec2 s=q*2.-1.;vec3 g=av+dx*s.x*apre.x+su*s.y*apre.y;vec3 r=normalize(g);
  vec4 T=texture(tinta,q);vec4 F=texture(forma,q);float d=lontano(q);bool vuoto=texture(fondo,q).r>=.99999;
  vec3 c=T.rgb*T.rgb;
  float metri=d*length(g);
  // gli angoli: dove due superfici si incontrano entra meno luce. È calcolata a mezza misura, a scacchi di quattro per quattro: qui si riuniscono, senza passare da una cosa a quella dietro
  if(!vuoto&&d<70.){
    float o=0.,p=0.;for(int i=0;i<4;i++){vec2 z=texture(angoli,q+(vec2(i&1,i>>1)*2.-1.)*px*2.).rg;float w=.0005+max(0.,1.-abs(z.g*70.-d)/(.12+d*.03));o+=z.r*w;p+=w;}
    c*=mix(vec3(1.),vec3(.50,.47,.50),clamp(1.-o/p,0.,1.)*T.a*(1.-smoothstep(35.,70.,d)));
  }
  // l'acqua: guarda il cielo, e dentro lo schermo cerca che cosa le sta di fronte
  if(!vuoto&&T.a<.02){
    vec2 m=F.rg*2.-1.;vec3 n=dx*m.x+su*m.y-av*sqrt(max(0.,1.-dot(m,m)));n=normalize(mix(n,vec3(0.,1.,0.),.55+.43*smoothstep(8.,160.,metri)));
    vec3 z=reflect(r,n);z.y=abs(z.y);vec3 P=occhio+r*metri;vec3 vede=cielo(normalize(z+vec3(0.,.015,0.)));
    if(metri<160.){float prima=.02;for(int i=0;i<40;i++){
      float t=.05*exp(float(i)*.185)+.02;vec3 X=P+z*t-occhio;float dd=dot(X,av);if(dd<.1)break;vec2 u=vec2(dot(X,dx),dot(X,su))/(dd*apre)*.5+.5;
      if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float sd=lontano(u);
      if(sd<dd-.01&&sd>dd-(t-prima)*2.2-.25&&texture(tinta,u).a>.02){vec3 h=texture(tinta,u).rgb;float b=smoothstep(0.,.06,min(min(u.x,1.-u.x),1.-u.y));vede=mix(vede,h*h*.92,b);break;}
      prima=t;}}
    float f=.16+.80*pow(1.-clamp(dot(-r,n),0.,1.),2.6);c=mix(c,vede,f);
  }
  // l'inchiostro
  float w=riga*(.82+.5*piatto(q/px*.045))*mix(1.,.55,smoothstep(8.,70.,d));
  float segno=0.;
  vec2 giro[4]=vec2[4](vec2(1,0),vec2(0,1),vec2(.707,.707),vec2(.707,-.707));
  for(int i=0;i<4;i++){
    vec2 o=giro[i]*px*w;
    vec4 A=texture(forma,q+o),B=texture(forma,q-o);float a=lontano(q+o),b=lontano(q-o);
    float ia=floor(A.b*255.+.5),ib=floor(B.b*255.+.5),ic=floor(F.b*255.+.5);
    // il segno lo porta chi sta davanti
    float ma=(ia!=ic)?((a<d?ia:ic)>.5?1.:0.):0.;float mb=(ib!=ic)?((b<d?ib:ic)>.5?1.:0.):0.;
    segno=max(segno,max(ma,mb));
    if(ic>.5&&ia==ic&&ib==ic){
      float salto=abs(a+b-2.*d)/d;segno=max(segno,smoothstep(.014,.035,salto)*.8);
      float piega=1.-dot(vec3(A.xy*2.-1.,0.),vec3(B.xy*2.-1.,0.));float dn=length((A.xy-B.xy)*2.);segno=max(segno,smoothstep(.85,1.35,dn)*.45);
    }
  }
  segno*=mix(1.,.45,smoothstep(12.,70.,d))*mix(1.,.3,smoothstep(70.,400.,d));
  segno*=.80+.28*piatto(q/px*.11);
  vec3 nero=c*mix(vec3(.30,.25,.24),vec3(.42,.40,.42),smoothstep(6.,60.,d))+vec3(.045,.026,.018);
  c=mix(c,nero,clamp(segno,0.,1.)*.80);
  if(vuoto)c=mix(cielo(r),nero,clamp(segno,0.,1.)*.86*(segno>.0?1.:0.));
  else{
    float f=1.-exp(-metri/aria.a);vec3 colA=mix(aria.rgb,sereno(r),.35+.35*f)+cLuce*alone*.16*pow(max(0.,dot(r,sole)),5.);
    c=mix(c,colA,f);
  }
  // il fumo dei camini: un nastro che sale, si piega col vento e si disfa. Si guarda sempre di fronte, a distanza vera
  for(int i=0;i<quantiFumi;i++){
    vec3 o=fumi[i].xyz-occhio;vec2 a=normalize(av.xz);float k=dot(o.xz,a)/max(1e-4,dot(r.xz,a));if(k<=0.||(!vuoto&&k>metri))continue;
    vec3 P=r*k-o;float alto=9.*fumi[i].w;float h=P.y/alto;if(h<0.||h>1.)continue;
    float x=dot(P.xz,vec2(-a.y,a.x));float s=float(i)*7.3;float y=P.y;
    x-=dot(tira,vec2(-a.y,a.x))*y*sqrt(h)*1.5+(piatto(vec2(y*.42-tempo*.42,s))-.5)*1.9*h+(piatto(vec2(y*1.3-tempo*.8,s+3.))-.5)*.5*sqrt(h);
    float l=.13+.125*y;float q_=abs(x)/l+(piatto(vec2(x/l*1.3+s,y*.8-tempo*.62))-.5)*1.3+(piatto(vec2(x/l*3.+s,y*2.4-tempo*1.1))-.5)*.5;
    float pieno=1.-smoothstep(.25,1.05,q_);float orlo=1.-smoothstep(.0,.10,abs(q_-.82));
    float via=smoothstep(0.,.03,h)*pow(1.-h,1.25);
    vec3 col=mix(cNuvole.rgb,sereno(vec3(r.x,.25,r.z)),.30)*(.92+.16*smoothstep(-.6,.6,dot(vec2(-a.y,a.x),sole.xz)*x/l));
    c=mix(c,col,pieno*via*.62);c=mix(c,col*.72,orlo*via*.30);
  }
  if(nebbia.a>0.){
    // la nebbia è un corpo: ha una cima a gobbe, ciuffi più fitti e più radi, il vento la porta, e dove c'è uno squarcio si apre. Si cammina con lo sguardo e si somma
    float D=vuoto?5000.:metri;float vicino_=min(D,260.);float passa=1.;vec3 somma=vec3(0.);float t0=0.;float trema=caso(vec3(gl_FragCoord.xy,3.));
    vec3 lontana=sereno(vec3(r.x,.03,r.z));
    for(int i=0;i<19;i++){
      float t1=i<18?vicino_*(exp(3.2*float(i+1)/18.)-1.)/(exp(3.2)-1.):D;float l=t1-t0;if(l<=0.)break;
      float t=t0+l*(i<18?.42+.16*trema:.35);t0=t1;vec3 P=occhio+r*t;
      vec3 q_=P-vec3(tira.x,-.12,tira.y)*tempo*2.2;
      float a_=rumore(q_*vec3(.045,.07,.045)),b_=rumore(q_*vec3(.16,.22,.16)+a_*2.),e_=rumore(q_*vec3(.5,.6,.5)+b_*2.);
      float cima=nebbiaQ.x+nebbiaQ.y*((a_-.5)*3.2+(b_-.5)*1.3+(e_-.5)*.5);
      float fitta=smoothstep(cima+nebbiaQ.y*.5,cima-nebbiaQ.y*.9,P.y)*(.30+1.0*b_+.7*(e_-.3)+.35*a_);
      if(squarcio.w>0.){float s_=length((P-squarcio.xyz)*vec3(1.,.8,1.));fitta*=smoothstep(squarcio.w*.62,squarcio.w*1.08,s_+squarcio.w*((b_-.5)*.7+(e_-.5)*.35));}
      float vela=1.-exp(-max(0.,fitta)*l/nebbia.a);
      float su_=smoothstep(cima-nebbiaQ.y*2.2,cima+nebbiaQ.y*.2,P.y);
      vec3 col=nebbia.rgb*(.84+.10*su_+.20*(b_-.5)+.12*(e_-.5));col=mix(col,col*.72+cLuce*.24,su_*.6);col+=cLuce*.10*pow(max(0.,dot(r,sole)),6.);
      col=mix(col,lontana,smoothstep(120.,2600.,t)*.92);
      somma+=passa*vela*col;passa*=1.-vela;if(passa<.01)break;
    }
    c=c*passa+somma;
  }
  // la carta
  vec2 z=q/px/riga;c*=1.+.035*(piatto(z*.55)-.5)+.03*(piatto(z*.16)-.5);
  esce=vec4(clamp(c,0.,1.),1.);
}`;
