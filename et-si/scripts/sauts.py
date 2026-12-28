"""Repère les images dont une couche manque (éclair) : python scripts/sauts.py 'rendu/m*.mp4'. Normal aux changements de plan."""
import glob, subprocess, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
# coins de l'image (vignettage) + zone du chiffre : une couche manquante y saute d'une image à l'autre
def lit(f): return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-threads","1","-i",f,"-vf","scale=54:96:flags=area,format=gray","-f","rawvideo","-"],capture_output=True,check=True).stdout,np.uint8).reshape(-1,96,54).astype(float)
F=sorted(glob.glob(sys.argv[1]))
with ThreadPoolExecutor(3) as e: V=np.concatenate(list(e.map(lit,F)))
print(len(V),"images"); m=np.stack([V[:,:6].mean((1,2)),V[:,-6:].mean((1,2)),V[:,:,-4:].mean((1,2)),V.mean((1,2))],1)
for i in range(1,len(m)-1):
    v=(m[i-1]+m[i+1])/2; d=np.abs(m[i]-v).max(); 
    if d>4: print("isolée",i,m[i-1].round(),m[i].round(),m[i+1].round())
s=np.abs(np.diff(m,axis=0)).max(1); print("plus grands sauts",[(int(k)+1,float(s[k].round(1))) for k in np.argsort(-s)[:10]])
