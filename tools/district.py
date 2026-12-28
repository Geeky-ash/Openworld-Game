"""Build an ODbL extract. Local axes are east and south, in metres."""
from osm import *
from shapely.geometry import LineString,Point,Polygon
import random,json
random.seed(46)
route=[[-106,1531],[-54,1469],[-23,1439],[72,1326],[111,1283],[158,1214]]
for wid in '1190354053 22846055 1444852909 1422597186 1444852910 1136639104 1136639105 1444852911 1453296553 1136629034 1444852906 1444852905 1558097379 1558097378 1136622918'.split():
 p=ways[wid][1]
 if wid=='1190354053':route.append(p[0])
 route.extend(p[1:])
line=LineString(route)
def smooth(d):
 pts=[line.interpolate(min(line.length,max(0,d+q*4))) for q in range(-8,9)]
 w=[math.exp(-i*i/20) for i in range(-8,9)]
 return [sum(p.coords[0][j]*v for p,v in zip(pts,w))/sum(w) for j in range(2)]
def at(d):
 a,b=smooth(d-5),smooth(d+5)
 l=math.dist(a,b)
 c=smooth(d)
 return [round(c[0]-(b[1]-a[1])*6.7/l,2),round(c[1]+(b[0]-a[0])*6.7/l,2)]
spine=[at(d) for d in range(0,int(line.length),6)]
line=LineString(spine)
print('Road',line.length)
B=[]; R=[]; G=[]; J=[]; near=[]
for wid,(t,p) in ways.items():
 closed=len(p)>=4 and p[0]==p[-1]
 name=t.get('name:en',t.get('name',''))
 sh=Polygon(p).buffer(0) if closed else LineString(p)
 if sh.is_empty:continue
 x,z=sh.centroid.coords[0];d=line.distance(sh);s=line.project(sh.centroid)
 if d>960:continue
 if 'building' in t and closed and sh.area>28 and sh.geom_type=='Polygon':
  if math.hypot(x-605,z-119)<99 or math.hypot(x-508,z-860)<96 or d<10.2: continue
  lv=t.get('building:levels','0').split(';')[0]
  try: height=int(float(t.get('height','0').split(' ')[0])) or round(float(lv)*3.3)
  except:height=0
  if not height: height=random.choice([15,17,19,21,24,30,36] if d>55 else [16,18,19,21,22])
  if sh.area<120:height=min(height,10)
  height={'Trident, Nariman-Point':105,'The Oberoi':74,'Hotel Marine Plaza':29,'InterContinental Marine Drive, Mumbai':35,'Soona Mahal':21,'Garware Club House':36}.get(name,height)
  if d<55: near.append((round(s),name,round(d),height))
  B.append([[[round(a,1),round(b,1)] for a,b in list(sh.simplify(.55).exterior.coords)[:-1]],height,name,round(d)])
 if wid=='152317223' and 'building' not in t: B.append([p[:-1],98,name,85])
 if closed and (t.get('leisure') in ['garden','park','pitch','recreation_ground','playground'] or t.get('landuse') in ['grass','recreation_ground','forest'] or t.get('natural') in ['wood','beach']):
  if d>11 and sh.area>100:G.append([p[:-1],t.get('sport',t.get('natural','park')),name])
 hw=t.get('highway')
 if hw in ['primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','living_street','residential','unclassified','service'] and name not in ['Marine Drive','Sir Dorab Tata Road'] and t.get('tunnel')!='yes' and d<600:
  w={'primary':10,'secondary':9,'tertiary':8,'service':4.5}.get(hw,6)
  for q in p:
   if line.distance(Point(q))<14 and hw!='service':
    k=round(line.project(Point(q)))
    if all(abs(k-a)>26 for a in J):J.append(k)
  R.append([p,w,name])
print(len(B),len(R),len(G),sorted(J),sorted(near))
print([(j,spine[j//6]) for j in range(0,len(spine)*6,150)])
for pt in [(605,119),(508,860),(-562,-1429),(-133,-1028),(0,1250),(245,-544)]:print(pt,line.project(Point(pt)))
data=dict(route=spine,buildings=B,roads=R,green=G,joins=sorted(J),hill=ways['625655116'][1][:53])
open('assets/map.json','w',encoding='utf8').write(json.dumps(data,separators=(',',':')))
