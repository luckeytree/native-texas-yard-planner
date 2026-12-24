"""Write web/plant-ranges.js: Texas level 3 ecoregions (from saved NPSOT pages) and states with wild records (USDA PLANTS, public domain)."""
import re,html,sys,json,subprocess,time,os
sys.stdout.reconfigure(encoding='utf-8')
N3={'Arizona/New Mexico Mountains':'23','Chihuahuan Desert':'24','High Plains':'25','Southwestern Tablelands':'26','Central Great Plains':'27','Cross Timbers':'29','Edwards Plateau':'30','Southern Texas Plains':'31','Texas Blackland Prairies':'32','East Central Texas Plains':'33','Gulf Coast Prairies and Marshes':'34','Western Gulf Coastal Plain':'35'}
AB=dict(zip("Alabama Arizona Arkansas California Colorado Connecticut Delaware Florida Georgia Idaho Illinois Indiana Iowa Kansas Kentucky Louisiana Maine Maryland Massachusetts Michigan Minnesota Mississippi Missouri Montana Nebraska Nevada New_Hampshire New_Jersey New_Mexico New_York North_Carolina North_Dakota Ohio Oklahoma Oregon Pennsylvania Rhode_Island South_Carolina South_Dakota Tennessee Texas Utah Vermont Virginia Washington West_Virginia Wisconsin Wyoming District_of_Columbia".split(),"AL AZ AR CA CO CT DE FL GA ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split()))
def text(f):
    s=open(f,encoding='utf-8',errors='ignore').read();s=re.sub(r'(?s)<(script|style)[^>]*>.*?</\1>',' ',s);return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',s)))
def eco(f):
    t=text(f);t=t[t.find('Show Counties'):].split('Plant Characteristics')[0];i=t.find('solution.');t=t[i+9:] if i>0 else t[-700:]
    # level 3 names come first; "Edwards Plateau Woodland" and "... Cross Timbers" are level 4
    out=[]
    for n,c in N3.items():
        if re.search(r'(?<!Eastern )(?<!Western )(?<!Carbonate )(?<!Northwestern )'+re.escape(n)+r's?(?! Woodland)(?=,| |$)',t): out.append(c)
    return out,t.strip()[:260]
B='https://plantsservices.sc.egov.usda.gov/api/PlantProfile'
def usda(sym):
    f=f'two/usda-{sym}.csv'
    if not os.path.exists(f):
        p=json.loads(subprocess.run(['curl','-s','-m','60',f'{B}?symbol={sym}'],capture_output=True).stdout);time.sleep(1)
        i=p['AcceptedId'] or p['Id'];st=[n['Region']+':'+n['Status'] for n in p['NativeStatuses'] or []]
        c=subprocess.run(['curl','-s','-m','90','-X','POST','-H','Content-Type: application/json','-d',json.dumps(dict(Field='Symbol',SortBy='sortSciName',Offset=None,MasterId=str(i))),B+'/getDownloadDistributionDocumentation'],capture_output=True,text=True,encoding='utf-8').stdout;time.sleep(1)
        open(f,'w',encoding='utf-8').write('#'+p['ScientificName']+'|'+' '.join(st)+'\n'+c)
    L=open(f,encoding='utf-8').read().splitlines();s=set()
    for r in L[1:]:
        q=r.split(',')
        if len(q)>2 and q[1]=='United States' and q[2].replace(' ','_') in AB: s.add(AB[q[2].replace(' ','_')])
    return L[0],sorted(s)
# key: (USDA symbol or None, zones it lives through winter in, soils it takes; None where no source says)
ALL='clay loam sand'
P=dict(milkweed=('ASTU',[3,9],ALL),coneflower=('ECPU',[3,8],ALL),susan=('RUHI2',[3,8],ALL),sage=('SAFA2',[8,10],ALL),zexmenia=(None,[8,10],ALL),aster=('SYOB',[3,8],None),bluestem=('SCSC',[3,9],ALL),
 muhly=('MUCA2',[5,9],ALL),oats=('CHLA5',[5,9],ALL),turkscap=('MAARD',[7,10],ALL),bluebonnet=('LUTE',None,ALL),honeysuckle=('LOSE',[4,9],ALL))
P.update({'beautyberry':('CAAM2',[7, 10],'clay loam sand'),
 'coralberry':('SYOR',None,'clay loam sand'),
 'sumac':('RHAR4',[3, 9],'clay loam sand'),
 'yaupon':('ILVO',[7, 9],'clay loam sand'),
 'autumnsage':('SAGR4',[7, 9],'loam sand'),
 'cenizo':('LEFR3',[8, 11],'loam sand'),
 'redyucca':('HEPA8',[6, 10],'loam sand'),
 'acanthus':('ANQUW',[7, 10],'clay loam sand'),
 'pigeonberry':('RIHU2',[7, 11],'clay loam sand'),
 'lyreleaf':('SALY2',[5, 8],'clay loam sand'),
 'sedge':('CAPL3',None,'clay loam'),
 'groundsel':('PAOB6',[3, 8],'clay loam')})
P.update({'mistflower':('COGR10',[7, 10],'clay loam sand'),
 'frogfruit':('PHNO2',[7, 11],'clay loam sand'),
 'penstemon':('PETE3',[7, 9],'clay loam sand'),
 'cedarsage':('SARO3',[7, 10],'clay loam sand'),
 'winecup':('CAIN2',[4, 8],'clay loam sand'),
 'rockrose':('PALA13',[8, 11],'clay loam sand'),
 'blackfoot':('MELE2',[4, 11],'sand'),
 'fournerve':('TESC2',[4, 10],'clay sand'),
 'sideoats':('BOCU',[4, 9],'clay loam sand'),
 'lindheimer':('MULI',[6, 9],'clay loam sand'),
 'indianblanket':('GAPU',None,'clay loam sand'),
 'sunflower':('HEMA2',[3, 9],'clay loam sand')})
P.update({'crossvine':('BICA',[5, 9],'clay loam sand'),
 'passionflower':('PAIN6',[5, 9],'clay loam sand'),
 'indiangrass':('SONU2',[4, 9],'clay loam sand'),
 'switchgrass':('PAVI2',[3, 9],'clay loam sand'),
 'coreopsis':('COTI3',None,'clay loam sand'),
 'liveoak':('QUVI',[8, 10],'clay loam sand'),
 'shumard':('QUSH',[5, 9],'clay loam sand'),
 'buroak':('QUMA2',[3, 8],'clay loam sand'),
 'cypress':('TADI2',[4, 9],'clay loam sand'),
 'cedarelm':('ULCR',[7, 9],'clay loam sand'),
 'pecan':('CAIL2',[5, 9],'clay loam sand'),
 'redbud':('CECA4',[4, 9],'clay loam sand'),
 'mexplum':('PRME',[6, 8],'clay loam sand'),
 'possumhaw':('ILDE',[5, 9],'clay loam sand')})
# Not Texas natives: zones, soils, and the highest soil pH they do well in, where a source gives one.
STORE={'peach':([5, 9],'loam sand',None),
 'plum':([5, 8],'loam sand',None),
 'apple':([4, 9],'clay loam sand',7.2),
 'fig':([7, 10],'clay loam sand',None),
 'crape':([6, 9],'clay loam sand',None),
 'rosemary':([8, 10],'loam sand',None),
 'blackberry':([7, 9],'loam sand',7.9),
 'boxwood':([6, 9],'clay loam sand',None),
 'hawthorn':([8, 10],'clay loam sand',None),
 'rose':([4, 9],'clay loam sand',None),
 'nandina':([6, 9],'clay loam sand',None),
 'loropetalum':([7, 9],'loam sand',7.2),
 'abelia':([6, 9],'clay loam sand',None),
 'burford':([7, 9],'clay loam sand',None),
 'azalea':(None,'loam sand',6.5),
 'hydrangea':([6, 11],'loam sand',7.2),
 'photinia':([7, 9],None,None),
 'privet':([7, 10],'clay loam sand',None),
 'liriope':([6, 10],'clay loam sand',None),
 'asianjasmine':([7, 11],'clay loam sand',None),
 'daylily':([3, 9],'clay loam sand',None),
 'lantana':([7, 11],'clay loam sand',None),
 'petunia':(None,None,None),
 'begonia':(None,None,None),
 'marigold':(None,'clay loam sand',None),
 'pansy':(None,'clay loam sand',None),
 'vinca':(None,'clay loam sand',None),
 'maidengrass':([5, 9],'clay loam sand',None),
 'pear':([5, 9],'clay loam sand',None),
 'jmaple':([5, 8],None,None),
 'pistache':([6, 9],'clay loam sand',None)}
TX={}
if __name__=='__main__': # run from the folder that holds the saved pages (ver/, two/)
    out={}
    for k,(sym,z,g) in P.items():
        f=next((q for q in (f'ver/{k}.n.html',f'two/{k}.n.html',f'three/{k}.n.html',f'four/{k}.n.html') if os.path.exists(q)),None);e=TX.get(k) or (eco(f)[0] if f else [])
        w=usda(sym)[1] if sym else ['TX'];o={'tx':e,'states':w}
        if z: o['zones']=z
        if g: o['ground']=g.split()
        out[k]=o;print(k,e,len(w),z)
    for k,(z,g,ph) in STORE.items(): out[k]={n:v for n,v in (('zones',z),('ground',g and g.split()),('phMax',ph)) if v}
    root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(root+'/web/plant-ranges.js','w',encoding='utf-8',newline='\n').write("// Written by scripts/plant_ranges.py. tx: Texas level 3 ecoregions where it's native (Native Plant Society of Texas; for later plants, worked out from county plant records). states: states with\n// wild records (USDA PLANTS, public domain; these can include garden escapes). zones: where it comes back each year. ground: soils it takes.\nwindow.PlantRanges = {\n"+',\n'.join(' '+k+': '+json.dumps(v) for k,v in out.items())+'\n};\nwindow.PlantData.forEach(function (p) { Object.assign(p, window.PlantRanges[p.key]); });\n')
