import xml.etree.ElementTree as et, glob,math,re
from collections import Counter
ways={}; nodes={}
for f in sorted(glob.glob('build/*.osm')):
 root=et.parse(f)
 for n in root.findall('node'):
  nodes[n.get('id')]=[round((float(n.get('lon'))-72.82)*105309,2),round((18.94-float(n.get('lat')))*110720,2)]
 for w in root.findall('way'):
  pts=[nodes[n.get('ref')] for n in w.findall('nd')]
  if len(pts)>1: ways[w.get('id')]=({t.get('k'):t.get('v') for t in w.findall('tag')},pts)
if __name__=='__main__':
 print(Counter(t.get('highway') for t,p in ways.values()))
 for id,(t,p) in sorted(ways.items(),key=lambda i:i[1][1][0][1]):
  name=t.get('name:en',t.get('name',''))
  if ('highway' in t and (re.search('bose|marine drive|ns[. ]|subha|netaji',name,re.I) or t['highway'] in ['primary','trunk'] and -200<p[0][0]<900)) or ('highway' not in t and re.search('wankhede|brabourne|gymkhana|trident|oberoi|air india|narc|plaza|intercontinental|soona|mahal|tarapore|chowpatty',name,re.I)) or t.get('natural')=='coastline':
   print(id,name,t.get('highway',t.get('building','')),t.get('lanes',''),len(p),[round(x) for x in p[0]], [round(x) for x in p[-1]])
