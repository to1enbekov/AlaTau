# Run from repository root with Python 3, reportlab and pdftoppm on PATH.
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth
from subprocess import run
from math import atan2,cos,sin
W,H=1200,750
ink='#103B36'; green='#16775D'; blue='#265B94'; warn='#994A25'; grey='#49665F'; line='#CFDFD9'
def paint(v):return HexColor(v)
def rect(x,y,w,h,fill,stroke=None,r=12):
 c.setFillColor(paint(fill));c.setStrokeColor(paint(stroke or fill));c.setLineWidth(1)
 c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=bool(stroke))
def txt(x,y,s,z=15,color=ink,b=False,center=False,maxw=None):
 font='Helvetica-Bold' if b else 'Helvetica'
 if maxw and stringWidth(s,font,z)>maxw:z=maxw/stringWidth(s,font,1)
 c.setFillColor(paint(color));c.setFont(font,z)
 (c.drawCentredString if center else c.drawString)(x,H-y,s)
def seg(x,y,u,v,col=line,w=1.4,dash=False):
 c.setLineWidth(w);c.setStrokeColor(paint(col));c.setDash([5,5] if dash else []);c.line(x,H-y,u,H-v);c.setDash([])
def arrow(x,y,u,v,col=green,dash=False):
 seg(x,y,u,v,col,1.8,dash)
 a=atan2(v-y,u-x)
 for b in [a-.48,a+.48]:seg(u,v,u-9*cos(b),v-9*sin(b),col,1.8)
def new(name,num,title,sub,chart=False):
 global c,path,out
 out=Path('docs/evidence' if chart else 'docs/architecture');out.mkdir(exist_ok=True,parents=True)
 path=(Path('output') if chart else out)/(name+'.pdf')
 path.parent.mkdir(exist_ok=True)
 c=Canvas(str(path),pagesize=(W,H),invariant=True);c.setTitle('AlaTau | '+title)
 rect(0,0,W,H,'#FBFDFC',r=0)
 txt(44,40,'ALATAU    /    '+('EXPERIMENTAL RESULTS' if chart else 'SYSTEM DESIGN'),12,green,True)
 txt(1075,40,'FIG.  '+str(num).zfill(2),12,green,True)
 txt(44,83,title,31,ink,True);txt(45,111,sub,15,grey,maxw=1105)
 seg(44,138,1156,138)
def save(foot):
 seg(44,700,1156,700);txt(44,725,foot,12,grey,maxw=1000);txt(1070,725,'v1.3.0',12,green,True)
 c.showPage();c.save()
 run(['pdftoppm','-scale-to','2800','-png','-singlefile',str(path),str(out/path.stem)],check=True)
def card(x,y,w,h,title,body,color=green):
 rect(x,y,w,h,'#FFFFFF',line)
 txt(x+17,y+26,title,17,color,True,maxw=w-34)
 for i,s in enumerate(body):txt(x+17,y+51+i*20,s,14,ink,maxw=w-34)
def zone(x,title,items,col):
 rect(x,165,302,370,'#EDF5F1' if col==green else '#EFF4F9',r=18)
 txt(x+16,194,title,14,col,True)
 for i,(a,b) in enumerate(items):card(x+12,209+105*i,278,94,a,b,col)
def between(x,labels):
 for i,(a,b) in enumerate(labels):
  y=246+i*105;arrow(x+5,y,x+95,y,blue);arrow(x+95,y+10,x+5,y+10,green)
  txt(x+50,y-10,a,12,ink,True,True,94);txt(x+50,y+29,b,11,grey,False,True,93)
def bottom(items):
 for i,(a,b) in enumerate(items):card(44+375*i,560,362,112,a,b,warn)
def architecture():
 new('architecture',1,'System architecture','One React client runs in a browser, an installed PWA or the Capacitor Android shell. Personal data stays behind authorization checks.')
 zone(44,'01    CLIENT DEVICE',[('Interface',['Map, reports, group and SOS','Routes, profile and moderation']),('Safety logic',['Five-factor risk score','Group separation and check-ins']),('Local persistence',['IndexedDB outbox and snapshots','Service worker and route packages'])],green)
 zone(447,'02    SUPABASE SERVICES',[('Auth and Storage',['Email OTP, JWT sessions','Private photos and signed URLs']),('Data API and Realtime',['PostgREST, RPC and change events','Refresh rows with the user session']),('Edge Functions',['weather, guide and notify','Deno runtime and server secrets'])],blue)
 zone(850,'03    DATA AND INTEGRATIONS',[('PostgreSQL and PostGIS',['RLS, spatial indexes and TTL','Triggers and scheduled jobs']),('Inputs',['Open-Meteo via weather function','Optional model via guide function']),('Notification delivery',['Web Push to subscribed endpoints','Manual call and SMS on the device'])],green)
 between(346,[('HTTPS','OTP / JWT'),('HTTPS / WSS','RPC / updates'),('HTTPS','JSON / push')])
 between(749,[('SQL','PostGIS'),('HTTPS','Forecast / AI'),('Web Push','VAPID')])
 bottom([('No connectivity',['Save actions with their owner and UUID.','Retry with a signed-in client after reconnect.']),('Server unavailable',['Show pending or failed actions. Back off','on transient errors. Never claim delivery.']),('Forecast unavailable',['Label cached data. Substitute conservative','factors and suppress a green verdict.'])])
 save('Vercel serves static assets over HTTPS. OpenFreeMap and AWS provide map data directly to the client. See deployment for boundaries.')
 new('deployment',2,'Deployment and trust boundaries','Solid arrows indicate outbound connections. The device calls Supabase directly. Vercel serves the compiled frontend.')
 for x,t in [(44,'BUILD AND DELIVERY'),(447,'END-USER DEVICE'),(850,'HOSTED SERVICES')]:
  rect(x,166,302,385,'#EFF5F3',line,15);txt(x+17,192,t,13,green,True)
 cells=[(44,211,'Vercel CDN',['Vite dist, HTML, JS, CSS','Manifest and service worker']),(44,327,'GitHub Releases',['Signed APK and SHA-256','Android build via GitHub Actions']),(44,443,'Source control',['diploma to main, version tag','CI runs lint, tests and build']),(447,211,'Browser and iOS PWA',['React UI, IndexedDB, GPS','Browser permission prompts']),(447,327,'Android device',['Capacitor WebView, GPS','Local notifications and haptics']),(447,443,'Device fallback',['Prepared SMS and dial link','User initiates any call or text']),(850,211,'Supabase region',['Auth, Postgres, PostGIS, Storage','Realtime and Edge Functions']),(850,327,'Third-party providers',['OpenFreeMap, AWS elevation','Open-Meteo via Edge Function']),(850,443,'Push infrastructure',['notify signs Web Push messages','Requires browser subscription'])]
 for x,y,t,b in cells:card(x+12,y,278,95,t,b,blue if x==850 else green)
 for y,lab in [(245,'HTTPS'),(362,'APK')]:arrow(350,y,443,y);txt(395,y-9,lab,12,green,True,True)
 for y,lab in [(245,'HTTPS / WSS'),(362,'HTTPS')]:arrow(753,y,846,y);txt(800,y-9,lab,12,blue,True,True)
 arrow(845,477,753,477,blue);txt(799,468,'Web Push',12,blue,True,True)
 bottom([('Build boundary',['Only the public Supabase URL and client','key are embedded in web and APK builds.']),('Device boundary',['Service workers run on the web. Android','uses bundled files for its application shell.']),('Server boundary',['Service credentials, VAPID and provider','keys stay outside the browser and APK.'])])
 save('Publishing a build does not configure SMTP. The project owner must enable a sender before external email testing.')
 new('er',3,'Core data model','Selected relational keys for the safety workflows. Each connector runs from the referenced parent key to its dependent table.')
 cards=[
 ('route_tracks',['PK  id','geom, title']),('groups',['PK  id     FK  track, leader','starts_at, deadline, threshold']),('group_members',['PK / FK  group_id, user_id','name, gear, experience']),('live_locations',['PK / FK  group_id, user_id','lon, lat, updated_at']),
 ('hazard_types',['PK  id','ttl_hours']),('hazard_reports',['PK  id     FK  user_id, kind','point, expires_at, is_remote']),('hazard_votes',['PK / FK  report_id, user_id','present, weight']),('group_messages',['PK  id     FK  group_id, user_id','body, created_at']),
 ('user_reputation',['PK / FK  user_id','score']),('auth.users',['PK  id','Supabase identity']),('sos_events',['PK  id     FK  user_id, group_id','kind, lon, lat, cancelled_at']),('push_subscriptions',['PK  id     FK  user_id','endpoint, subscription'])]
 for i,(t,b) in enumerate(cards):card(44+(i%4)*288,166+(i//4)*155,248,97,t,b,blue if i in [1,5,9] else green)
 for row,col,lab in [(0,0,'1:N'),(0,1,'1:N'),(0,2,'1:1'),(1,0,'1:N'),(1,1,'1:N'),(2,1,'1:N')]:
  x=292+288*col;y=212+155*row;arrow(x+2,y,x+38,y);txt(x+20,y-10,lab,11,green,True,True)
 arrow(330,522,294,522);txt(312,512,'1:1',11,green,True,True)
 arrow(448,474,448,420);txt(461,450,'1:N',11,green,True)
 seg(841,263,841,292,green);seg(841,292,1040,292,green);arrow(1040,292,1040,320)
 txt(931,286,'1:N',11,green,True)
 seg(458,573,458,608,blue);seg(458,608,1032,608,blue);arrow(1032,608,1032,575,blue);txt(716,602,'1:N',11,blue,True)
 txt(44,645,'Membership uses a composite key. A member can have at most one current location per group. SOS can also be raised without a group.',14)
 txt(44,670,'Every user_id references an identity directly or through membership. Additional foreign keys are listed in the cards to avoid crossing lines.',14,grey)
 save('PK = primary key. FK = foreign key. 1:N = zero or more children. 1:1 = at most one child. This view omits marketplace and supporting tables.')
def sequence(name,num,title,labels,lines,foot):
 new(name,num,title,'Time flows downward. A change event initiates a fresh authorized read. The measured endpoint is data availability before screen rendering.')
 xs=[149,448,748,1048]
 for x,s in zip(xs,labels):
  rect(x-105,158,210,46,ink);txt(x,187,s,16,'#FFFFFF',True,True,194);seg(x,205,x,655,'#A8BCB6',1.2,True)
 for i,(a,b,s) in enumerate(lines):
  y=248+i*50
  x,u=xs[a],xs[b];col=green if a<b else blue
  arrow(x,y,u,y,col,a>b)
  txt((x+u)/2,y-10,str(i+1).zfill(2)+'   '+s,14,col,True,True,abs(u-x)-18)
 save(foot)
if __name__=='__main__':
 architecture()
 sequence('report-realtime',4,'Report submission and live delivery',['Client A','Data API / RPC','Postgres / Realtime','Client B'],[(0,1,'HTTPS · JWT and report UUID'),(1,2,'Check GPS, rate and duplicate'),(2,1,'Commit status and origin'),(1,0,'Return accepted or existing UUID'),(2,3,'WSS · authorized change'),(3,1,'HTTPS · read visible reports'),(1,2,'Apply RLS and expiry'),(2,1,'Return permitted rows'),(1,3,'Update the report feed')],'Offline reports wait in IndexedDB. Photos go to private Storage before the RPC. Review items remain restricted until moderation.')
 sequence('sos',5,'Group SOS and cancellation',['Client A','Data API','Postgres / Realtime','Client B'],[(0,1,'Hold 3 s, enqueue, HTTPS POST'),(1,2,'Check owner and membership'),(2,3,'WSS · SOS inserted'),(3,1,'HTTPS · read active SOS'),(1,3,'Show active group alarm'),(0,1,'False alarm · HTTPS PATCH'),(1,2,'Set cancelled_at on own event'),(2,3,'WSS · SOS updated'),(3,1,'Refresh and remove alarm')],'Web Push is asynchronous. A pending offline SOS has no delivery guarantee. Dial and SMS actions require the user. No automatic emergency dispatch.')
