// Refresh the editable, five-chapter pre-defence deck from the acceptance snapshot.
// Run from docs/thesis. The template is the existing 16-slide deck at 60a38c9.
import {createRequire} from 'node:module'
import fs from 'node:fs/promises'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const modules=process.env.RUNTIME_NODE_MODULES
const loader=modules ? createRequire(path.resolve(modules,'..','runtime.cjs')) : createRequire(import.meta.url)
const {FileBlob, PresentationFile}=await import(pathToFileURL(loader.resolve('@oai/artifact-tool')).href)
const dir=path.resolve('build')
await fs.mkdir(dir,{recursive:true})
const source=path.join(dir,'original.pptx')
const name='Kanatbek_Nurdos_Prezentatsiya.pptx'
const f=JSON.parse(await fs.readFile('facts.json','utf8'))
const {req,tests,readiness:rd,requirements:R,m}=f
const skip=f.testcases.filter(t=>t.status==='not run').map(t=>t.id)
assert.deepEqual(skip,['T-03','T-30','T-32'])
assert.equal(R.length,16)
assert.equal(R[15].tests,'T-31')
const bytes=execFileSync('git',['show','60a38c9:docs/thesis/output/'+name],{maxBuffer:20000000})
await fs.writeFile(source,bytes)
const fontPolicy={basis:'reference',families:['Arial'],referencePath:source,referenceSha256:createHash('sha256').update(bytes).digest('hex')}
const pres=await PresentationFile.importPptx(await FileBlob.load(source))
const data=(await pres.inspect({select:'$.slides[*]',include:['id','index','layout','notes.text','elements.id','elements.name','elements.text','elements.kind','elements.position','elements.style']})).records
assert.equal(data.length,16)
const box=(n,id)=>data[n-1].elements.find(e=>e.name==='TextBox '+id)
const change=(n,id,value,from=null)=>{
 const item=box(n,id), old=from??item.text
 assert.ok(item.text.includes(old),'Missing '+old)
 pres.resolve(item.id).text.replace(old,value)
}
const slide=n=>pres.slides.items[n-1]
const note=(n,t)=>{slide(n).speakerNotes.text=t}
const setCell=(n,r,col,value,color='#1A1A1A',size=18)=>{
 const table=slide(n).tables.items[0]
 table.cells.set(r,col,value)
 table.getCell(r,col).text.style={typeface:'Arial',fontSize:size+'pt',bold:false,color}
}
change(4,3,'Five of '+req.total+' requirements use a five-second target')
change(4,7,'R-16 queues alerts for members after the return deadline plus reserve, then for contacts 15 min later.')
const sub4=pres.resolve(box(4,7).id)
sub4.text.style={typeface:'Arial',fontSize:'17pt',color:'#45454A',bold:false}
setCell(4,5,2,'≥ 29 of 30 reports within 5 s of reconnection','#1A1A1A',20)
note(4,'We specified '+req.total+' requirements. These five use a five-second target. For reports and positions, the receiving client must be able to read at least 95 percent of updates in time. We also test separation warnings and count false alarms. For SOS we measure both activation and cancellation. Offline recovery starts when the connection returns. A separate rule, R-16, applies if a group misses its return deadline. The first scheduled check after the reserve expires queues an alert for group members. If the group still has not returned 15 minutes after that threshold, linked emergency contacts enter the queue. Marking the group as returned cancels pending alerts. The full list appears on the two backup slides.')
assert.equal(slide(5).images.items.length,1)
await slide(5).images.items[0].replace({blob:await fs.readFile('output/architecture.png'),contentType:'image/png'})
change(5,7,'R-15 push, R-16 queue','R-15 push')
change(7,3,'The project is '+rd.total+'% ready by the section 6 Г assessment')
change(7,8,rd.total_exact+'%')
change(7,9,'weighted readiness (70% required)')
change(7,10,'• Kazakh review (R-12)','• pilot with people')
note(7,'Section 6 Г assigns a weight to each of the eight sections of the diploma. We multiplied each weight by the estimated completion of that section, then added the contributions. The result is '+rd.total_exact+' percent, or '+rd.total+' percent rounded. This measures progress on the diploma. We report acceptance test outcomes separately. Verification has the lowest section estimate because we still need field evidence. We also need an external mail service, push receipts from phones and a native review of the Kazakh interface.')
change(8,3,'Median report delivery took '+m.M1.median+' s with Realtime')
change(8,8,tests.passed+' of '+tests.total+' acceptance tests passed.\n'+skip.length+' not run (T-03, T-30 and T-32).')
const result=pres.resolve(box(8,8).id)
result.text.style={typeface:'Arial',fontSize:'18pt',bold:true,color:'#1E7F3B'}
setCell(8,0,1,'p95 or count','#FFFFFF',18)
slide(8).tables.items[0].getCell(0,1).text.bold=true
note(8,'We compared two ways of receiving the same reports. The median was '+m.M1.median+' seconds with Realtime and '+m.M1.base_median+' seconds with polling every 30 seconds. Their ratio was '+m.M1.ratio+'. We used the time of the authorized read by the receiving account. Both clients shared one computer and the positions were simulated. All 30 offline reports arrived after reconnection. '+tests.brief+' T-03 needs external email on iOS, T-30 needs physical push receipts and T-32 needs a native Kazakh reviewer. The SQL test T-31 verified the notification queue and cancellation for a late group. It sent no real messages.')
change(9,3,'Field tests on phones are still needed')
change(9,6,'• One computer, server in ap-south-1','• one host, stable network – lower bound')
change(9,6,'• Temporary RLS policy for test reports','• offline emulated in Chromium')
change(9,6,'• Simulated GPS and offline mode','• simulated GPS positions')
change(10,3,'The prototype met '+req.met+' of '+req.total+' requirements in the lab')
change(10,7,String(req.met))
change(10,8,'met in the lab')
change(10,10,String(req.partial))
change(10,11,'partially met\nR-01 and R-12')
change(10,13,String(req.not_verified))
change(10,14,'not verified\nR-15')
const plan=box(10,16).text.split('\n')
change(10,16,'1. Test email sign-in on an installed iOS app (R-01) and push on both phones (R-15).',plan[1])
change(10,16,'2. Ask a native Kazakh speaker to review the interface and previews (R-12).',plan[2])
change(10,16,'3. Run the field test and a pilot with consenting participants.',plan[3])
note(10,'The laboratory results support our hypothesis under the tested conditions. '+req.brief+' R-01 still needs external email sign-in on an installed iOS app. Automated language checks passed for R-12, but a native speaker has yet to review the Kazakh text. R-15 concerns actual push receipts. We cannot count a database queue entry as a delivered phone notification. R-16 passed because its acceptance criterion covers queueing and cancellation. '+tests.brief+' Our next step is a controlled field test on two phones. Thank you. We are ready for your questions.')
for (const n of [11,12]) {
 const rows=R.slice((n-11)*8,(n-10)*8)
 change(n,3,'Status of all '+req.total+' requirements ('+(n-10)+' of 2)')
 const table=slide(n).tables.items[0]
 if(n===12)table.insertRows({index:8,count:1})
 rows.forEach((r,j)=>{
  const i=j+1
  for(const [c,val] of [r.id,r.name,r.status].entries()){
   const color=c!==2?'#1A1A1A':({'met':'#18753A','partially met':'#9B5400','not verified':'#C5362B'})[val]
   setCell(n,i,c,val,color)
   table.getCell(i,c).fill=i%2?'#FFFFFF':'#EDF8F1'
  }
  table.rows[i].height=53.76
 })
 note(n,n===11?'R-01 is partially met because we still need to verify external email on iOS. R-02 through R-08 met their acceptance criteria in the tested environment.':'R-12 needs native Kazakh review. R-15 remains unverified on physical devices. The R-16 SQL test T-31 checked both queue stages, duplicate suppression and cancellation without sending messages.')
}
const candidatePath=path.join(dir,'candidate.pptx')
await (await PresentationFile.exportPptx(pres)).save(candidatePath)
console.log('Candidate written')
const skill=process.env.SKILL_DIR
if(skill){
 const {finalizePresentation}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')).href)
 const target=path.join(dir,'verified',String(Date.now()),name)
 await fs.mkdir(path.dirname(target),{recursive:true})
 const owners=[3,4,7,8,11,12,13,15]
 await finalizePresentation({workspaceDir:dir,candidatePath,finalPath:target,sourcePresentationPath:source,
   pythonExecutable:process.env.RUNTIME_PYTHON,integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),
   layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),
   layoutArgs:['--expected-slide-size-emu','12191695,6858000','--validate-bullet-geometry','--cover-role','preserve',...owners.flatMap(i=>['--require-native-table-slide',String(i)])],
   requiredNativeTableOwnerSlides:owners,requiredNativeChartOwnerSlides:[],fontPolicy,verifyArtifactToolImport:true,receiptPath:path.join(dir,'validation-'+Date.now()+'.json')})
 await fs.copyFile(target,path.join('output',name))
}else await fs.copyFile(candidatePath,path.join('output',name))
console.log('Saved',name)
