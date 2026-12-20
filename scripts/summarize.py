from pathlib import Path
import csv,json,math,statistics as stats,random
import figures as g
p=Path('docs/evidence')
def rows(k):return list(csv.DictReader((p/(k+'.csv')).open(encoding='utf8')))
def values(k,col):return [float(x[col]) for x in rows(k)]
names={'report':'Report via Realtime','polling':'Report via 30 s polling','location':'Member position','sos':'SOS activation','cancel':'SOS cancellation','offline':'Offline delivery','separation':'Separation warning','risk':'Risk computation'}
def pct(v,q):return sorted(v)[math.ceil(q*len(v))-1]
def ci(v,cluster):
 rng=random.Random(130)
 blocks=[v[i:i+cluster] for i in range(0,len(v),cluster)]
 medians=[stats.median(sum(rng.choices(blocks,k=len(blocks)),[])) for _ in range(10000)]
 return pct(medians,.025),pct(medians,.975)
def fmt(n):return f'{n:.4f}' if n<1 else f'{n:.2f}'
def estimate(k):
 v=values(k,'latency_ms')
 assert len(v)==30 and len({r['trial'] for r in rows(k)})==30
 lo,hi=ci(v,5 if k in ('report','polling','offline','location','sos','cancel') else 1)
 return [stats.median(v),pct(v,.95),min(v),max(v),lo,hi]
data={k:estimate(k) for k in names}
for k in ['report','polling','location','sos','cancel','offline']:assert sum(values(k,'success'))==30
assert sum(values('risk','identical'))==30 and len(set(values('risk','score')))==1
assert sum(values('separation','alert'))==30 and sum(values('separation','false_positive'))==0
assert len(rows('sensitivity'))==150
lines=['# Experimental results | AlaTau 1.3.0','','The median time from submitting a report to an authorized read on a second client was **%.2f s** with Realtime and **%.2f s** with polling every 30 seconds. The ratio of medians was **%.1f**. These observations describe one setup, not field performance.'%(data['report'][0]/1000,data['polling'][0]/1000,data['polling'][0]/data['report'][0]),'','## Latencies in milliseconds','','| Endpoint and raw CSV | n | Median | p95 | Min | Max | 95% CI for median |','|---|---:|---:|---:|---:|---:|---:|']
for k,v in data.items():
 lines.append(f'| [{names[k]}]({k}.csv) | 30 | '+' | '.join(map(fmt,v[:4]))+' | '+fmt(v[4])+' to '+fmt(v[5])+' |')
lines+=['','![Realtime and polling](report-comparison.png)','','![Operational latencies](latency.png)','','## Delivery, detection and repeatability','','| Outcome | Count | Observed | 95% Wilson interval |','|---|---:|---:|---:|','| Offline delivery after reconnect | 30/30 | 100% | 88.6–100% |','| Separation detected | 30/30 | 100% | 88.6–100% |','| False alert in close formation | 0/30 | 0% | 0–11.4% |','| Same risk result for frozen input | 30/30 | 100% | 88.6–100% |','','A single fixed [input](risk-input.json) gave **%d/100** on every repeat. This checks determinism, not predictive validity. The Wilson interval for repeats is descriptive. The trials share a device, so they cannot establish an independent population success rate.'%values('risk','score')[0],'','## One-factor sensitivity','','All five normalized factors start at 50. Each [perturbation](sensitivity.csv) was repeated 30 times. The table shows the change in the continuous score before integer display rounding. Each direction had identical median, p95, minimum, maximum and both bootstrap bounds.','','| Factor | Weight | Change at −10 | Change at +10 |','|---|---:|---:|---:|']
factors=['Weather','Hazards','Difficulty','Group readiness','Daylight']
effects=rows('sensitivity')[:5]
for label,r in zip(factors,effects):
 assert len([v for v in rows('sensitivity') if v['factor']==r['factor'] and v['plus10']==r['plus10'] and v['minus10']==r['minus10']])==30
 lines.append(f"| {label} | {float(r['delta_plus'])/10:.2f} | {r['delta_minus']} | +{r['delta_plus']} |")
lines+=['','![Sensitivity](sensitivity.png)','','## Mobile Lighthouse','','Five fresh browser profiles loaded the English production build on the local Vite preview server at 127.0.0.1:4175. Lighthouse 12.8.2 used simulated mobile throttling with the device GPU disabled. A fresh profile retained the selected English locale. The measurements cover the landing page. [Five scores](lighthouse.csv) and [run summaries](../lighthouse/v4/) are included.','','| Category | Mean | Sample SD | Min–max | Median | p95 | 95% CI for median |','|---|---:|---:|---:|---:|---:|---:|']
cats=['Performance','Accessibility','Best Practices','SEO']
lh=[]
for key,label in zip(['performance','accessibility','best-practices','seo'],cats):
 a=values('lighthouse',key);assert len(a)==5
 lo,hi=ci(a,1);lh.append(a)
 lines.append(f'| {label} | {stats.mean(a):.1f} | {stats.stdev(a):.2f} | {min(a):g}–{max(a):g} | {stats.median(a):g} | {pct(a,.95):g} | {lo:g}–{hi:g} |')
lines += [
 '',
 'The [initial five runs](../lighthouse/before-split.csv) averaged 84.8 for Performance. The final build loads the database client only when a data-dependent section is needed. Both series are retained. The comparison does not control for concurrent workstation load.',
 '',
 '![Mobile audit](lighthouse.png)',
 '',
 '## Method',
 '',
 '- Runs started on 20 December 2026 UTC. Two independent Supabase Auth sessions joined a private group. A generated six-digit signup token verified each identity without sending email. No emergency number was dialled. Test sessions and fixtures were removed.',
 '- [Network runner](../../scripts/measure.mjs) times events using one monotonic host clock. Timing starts before the client write and ends after B receives its matching WebSocket event and confirms the record by an authorized REST read. This includes network and read time. It excludes DOM rendering, human action, GPS acquisition and operating-system notification display. SOS cancellation is a verified change to cancelled_at.',
 '- The same 30 reports were read by two paths. Six 30-second polling windows each contain five staggered submissions. The polling path ignores WebSocket events. A whole window is resampled as one block for the confidence interval. Test-owned rows were cleared between batches and the sixth report was checked for rate rejection. No rate-limit configuration was changed.',
 '- Chromium went offline before each report entered the application IndexedDB outbox. B checked absence. Timing began at network restoration, included an explicit retry through the application dispatcher and ended at the authorized read. This does not measure a closed browser or unattended background delivery.',
 '- [Separation and risk runner](../../scripts/field-measure.mjs) sends simulated positions through the live database. Each pair uses a close control and a separation over 300 m on the Furmanov track. Timing starts at the leader position write and ends after B receives, reads and evaluates the production warning function. The experiment excludes device sampling delay. Risk CPU time uses the application function with a fixed forecast from the hosted weather cache, two group records and a synthetic observation derived from a training row.',
 '- Median averages the middle pair. p95 is the nearest rank (29th of 30). Intervals use 10,000 percentile bootstrap resamples with seed 130. Six groups of five trials are resampled for the network batches. Separation, CPU and Lighthouse use individual trials. The small number of independent windows limits precision. Proportions use 95% Wilson intervals.',
 '',
 '## Limits',
 '',
 '- Both clients ran on one Windows computer. They shared the host clock and network connection.',
 '- The hosted Supabase server was in ap-south-1. Latencies describe this network path and region.',
 '- Group positions were simulated on a route. The experiments exclude real GPS sampling and mountain connectivity.',
 '- A temporary restrictive RLS policy limited reads of synthetic reports to the two test accounts during the latency experiment. The policy was removed after the test. The moderation check used the normal guest policy.',
 '- **Not measured** — Gmail delivery and iOS Home Screen session handoff require owner SMTP and a physical device. Real mountain GPS accuracy, battery drain, carrier SMS delivery, rescue response, device-level Web Push and clinical safety outcomes are outside these experiments.',
 '',
 '## Hosted SQL checks',
 '',
 '[T-26 and T-31](sql-checks.json) ran in separate transactions that were rolled back. T-26 tested guest access with an active control. T-31 moved synthetic deadlines around the fixed transaction time and called trail_private.maintenance() directly. The minute job uses strict time comparisons. The first check after deadline + reserve queues members, and the first check after that threshold + 15 minutes queues linked contacts. A return clears pending alerts and stops later stages. The test covers queue state only. Physical delivery remains open under R-15.',
 '',
 '## Reproduction',
 '',
 'Use a dedicated linked test project with no real moderators and the migrations applied. Configure the public client variables and the authenticated Supabase CLI binary in SUPABASE_BIN. Run node scripts/measure.mjs and node scripts/field-measure.mjs from the repository root. They create temporary test identities and remove their own rows. For Lighthouse serve the production build on port 4175, then run node scripts/mobile-audit.mjs. Run python scripts/summarize.py with ReportLab and Poppler installed. Copy any earlier results before rerunning.',
]
(p/'SUMMARY.md').write_text('\n'.join(lines)+'\n',encoding='utf8')
for name,num,title,keys,unit,xmax in [('report-comparison',6,'Receiving a report on the second client',['report','polling'],'seconds',30),('latency',7,'Time from action to confirmed result',['report','location','sos','cancel','offline','separation'],'milliseconds',4000)]:
 g.new(name,num,title,'Median and 95th percentile across 30 trials per endpoint. Lower values indicate faster delivery.',True)
 g.rect(390,166,14,14,g.green,r=2);g.txt(414,178,'Median',14);g.rect(510,166,14,14,g.blue,r=2);g.txt(534,178,'p95',14)
 for i in range(6):
  x=294+i*150;g.seg(x,211,x,622);g.txt(x,647,str(int(xmax*i/5)),14,g.grey,False,True)
 for i,k in enumerate(keys):
  y=211+(i+.5)*410/len(keys);g.txt(45,y+5,names[k],16,g.ink,True,maxw=232)
  for j,col in enumerate([g.green,g.blue]):
   v=data[k][j]/(1000 if xmax==30 else 1);w=v*750/xmax
   g.rect(294,y-21+24*j,w,18,col,r=3);g.txt(303+w,y-7+24*j,f'{v:.2f}',13,col,True)
 g.txt(665,678,'Time in '+unit,14,g.grey,True,True)
 g.save('AlaTau | Hosted Supabase, two authenticated clients. The 30-second polling baseline uses the same submitted reports.')
g.new('sensitivity',8,'Effect of a ten-point change in one factor','All other components remain at 50. The change is measured before the final integer rounding.',True)
for i in range(9):
 x=304+i*96;g.seg(x,201,x,619);g.txt(x,647,str(i-4),14,g.grey,False,True)
for i,(label,r) in enumerate(zip(factors,effects)):
 y=240+i*84;w=float(r['delta_plus'])*96;g.txt(44,y+5,label,16,g.ink,True);g.rect(688-w,y-13,w,26,g.blue,r=2);g.rect(688,y-13,w,26,g.green,r=2)
 g.txt(660-w,y+5,r['delta_minus'],14,g.blue,True,True);g.txt(715+w,y+5,'+'+r['delta_plus'],14,g.green,True,True)
g.txt(688,677,'Change in risk score (points)',14,g.grey,True,True)
g.save('30 repetitions per factor and direction. This is a numerical sensitivity check, not a prediction of accident probability.')
g.new('lighthouse',9,'Mobile landing page audit','Each numbered column is a cold browser run. Category scores use a scale from 0 to 100.',True)
for j in range(6):g.txt(380+j*137,212,'Run '+str(j+1) if j<5 else 'Mean',16,g.grey,True,True)
for i,(label,a) in enumerate(zip(cats,lh)):
 y=256+i*90;g.txt(45,y+29,label,17,g.ink,True)
 for j,v in enumerate(a+[stats.mean(a)]):
  x=380+j*137;g.rect(x-59,y-8,118,60,'#E3F2EA' if j<5 else g.ink);g.txt(x,y+30,f'{v:.1f}' if j==5 else str(int(v)),21,g.ink if j<5 else '#FFFFFF',True,True)
g.save('Lighthouse 12.8.2 | Mobile emulation, English landing page, local production build. Results may vary on physical devices.')
