# Generates tileable textures + stereo ambient audio loops. TEX=<px> SECS=<seconds> python3 tools/gen_assets.py
import numpy as np, wave, os
from PIL import Image
N=int(os.environ.get('TEX',1024)); T=int(os.environ.get('SECS',24)); SR=44100; O='assets'
os.makedirs(O+'/textures',exist_ok=True); os.makedirs(O+'/audio',exist_ok=True)
def fn(n,b,s):
    r=np.random.default_rng(s); f=np.fft.fftfreq(n); k=np.hypot(f[:,None],f[None,:]); k[0,0]=1
    a=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))/k**b).real; return (a-a.min())/np.ptp(a)
y,x=np.mgrid[0:N,0:N]/N
def save(name,c1,c2,m,g=.1,s=0):
    m=np.clip(m+g*(fn(N,.6,s+9)-.5),0,1)[...,None]; c1=np.array(c1)/255; c2=np.array(c2)/255
    Image.fromarray((((1-m)*c1+m*c2)*255).astype('uint8')).save(f'{O}/textures/{name}.png')
sw=lambda a:.5+.5*np.sin(2*np.pi*a)
save('grass',(150,185,95),(215,238,155),fn(N,1.7,1))
save('rock',(70,68,76),(175,168,160),fn(N,1.4,2)**1.3)
save('sand',(212,176,118),(242,216,162),.5*fn(N,1.8,3)+.5*sw(8*x+4*fn(N,2,4)))
save('snow',(222,230,245),(255,255,255),fn(N,2,5),.05)
save('bark',(66,45,32),(132,94,62),sw(24*x+3*fn(N,1.5,6)))
pl=.5*fn(N,2.2,7)+.5*sw(40*y+2*fn(N,2,8)); pl[np.abs(np.sin(np.pi*4*y))<.04]*=.25
save('wood',(108,76,50),(186,144,98),pl)
row=np.floor(y*16); xo=x*10+.5*(row%2)
save('roof',(118,44,34),(208,102,72),.4*fn(N,1.6,9)+.3*(y*16%1)+.3*np.abs(np.sin(np.pi*xo)))
u=x*10+1.2*(fn(N,2,10)-.5); v=y*10+1.2*(fn(N,2,11)-.5); ci=np.floor(u)%10; cj=np.floor(v)%10
hs=np.abs(np.sin(ci*12.9898+cj*78.233)*43758.5453)%1; mor=(u%1<.07)|(v%1<.07)
cob=.65*hs+.35*fn(N,1.6,12); cob[mor]=0
save('cobble',(52,50,54),(168,156,142),cob,.08)
h=fn(N,2.2,13)+.5*fn(N,1.4,14); gx=np.roll(h,-1,1)-np.roll(h,1,1); gy=np.roll(h,-1,0)-np.roll(h,1,0)
nm=np.dstack([-gx*N/40,-gy*N/40,np.ones_like(h)]); nm/=np.linalg.norm(nm,axis=2,keepdims=True)
Image.fromarray(((nm*.5+.5)*255).astype('uint8')).save(f'{O}/textures/water_n.png')
L=T*SR; t=np.arange(L)/SR; rng=np.random.default_rng(5)
def band(z,lo,hi):
    F=np.fft.rfft(z); f=np.fft.rfftfreq(len(z),1/SR); F[(f<lo)|(f>hi)]=0; return np.fft.irfft(F,len(z))
def nz(lo,hi): z=band(rng.standard_normal(L),lo,hi); return z/np.abs(z).max()
snap=lambda f:round(f*T)/T
def wav(name,l,r):
    s=np.stack([l,r],1); s=s/np.abs(s).max()*.85; q=int(SR*.4); e=np.ones(L); e[:q]=np.linspace(0,1,q); e[-q:]=np.linspace(1,0,q)
    w=wave.open(f'{O}/audio/{name}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((s*e[:,None]*32767).astype('<i2').tobytes()); w.close()
lfo=lambda p:.6+.4*np.sin(2*np.pi*t*(T/p)/T)
wav('wind',nz(60,900)*lfo(8),nz(60,900)*lfo(4))
wav('river',nz(300,4000)*(.7+.3*nz(0,6)),nz(300,4000)*(.7+.3*nz(0,6)))
def birds():
    z=np.zeros(L)
    for _ in range(T//2):
        s=int(rng.uniform(0,L-SR)); d=int(SR*rng.uniform(.12,.3)); tt=np.arange(d)/SR; f0=rng.uniform(2200,4200)
        z[s:s+d]+=np.sin(2*np.pi*(f0*tt+600*np.sin(2*np.pi*rng.uniform(8,18)*tt)))*np.hanning(d)*.5
    return z
wav('birds',birds()+nz(2000,6000)*.02,birds()+nz(2000,6000)*.02)
cr=lambda f:np.sin(2*np.pi*snap(f)*t)*(np.sin(2*np.pi*snap(28)*t)>.3)*(.5+.5*np.sin(2*np.pi*snap(2)*t))
wav('night',cr(4400)*.3+nz(50,500)*.1,cr(4700)*.3+nz(50,500)*.1)
pad=sum(np.sin(2*np.pi*snap(f)*t)/(i+1) for i,f in enumerate([110,220,261.63,329.63,440]))*(.7+.3*np.sin(2*np.pi*snap(.25)*t))
wav('pad',pad,np.roll(pad,SR//7))
