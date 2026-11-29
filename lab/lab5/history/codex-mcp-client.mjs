import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT='C:/Users/User/Documents/Codex/aidev-uller123';
const LAB=path.join(ROOT,'lab/lab5');
const PKG='C:/Users/User/AppData/Local/npm-cache/_npx/bdf144d619d34fdb/node_modules';
const {Client}=await import(pathToFileURL(path.join(PKG,'@modelcontextprotocol/sdk/dist/esm/client/index.js')).href);
const {StdioClientTransport}=await import(pathToFileURL(path.join(PKG,'@modelcontextprotocol/sdk/dist/esm/client/stdio.js')).href);
const FILE='H0ryN5d8FYzxcSGcZNwsGY';
const transport=new StdioClientTransport({
 command:process.execPath,args:[path.join(PKG,'figma-console-mcp/dist/local.js')],
 cwd:ROOT,env:{...process.env,FIGMA_WS_HOST:'127.0.0.1',FIGMA_WS_PORT:'9224'},stderr:'pipe',maxBufferSize:20*1024*1024
});
const client=new Client({name:'Codex-HW5-MCP',version:'1.0.0'},{capabilities:{}});
let stderr='';transport.stderr?.on('data',b=>{stderr=(stderr+b.toString()).slice(-12000);});
const action=process.argv[2] || 'inspect';
const runId=new Date().toISOString().replace(/[:.]/g,'-');
const audit=[];
async function tool(name,args={}) {
 const start=new Date().toISOString();
 const response=await client.callTool({name,arguments:args},undefined,{timeout:350000});
 const txt=response.content?.filter(c=>c.type==='text').map(c=>c.text).join('\n') || '';
 let parsed;try{parsed=JSON.parse(txt);}catch{parsed={text:txt};}
 const entry={at:start,tool:name,arguments:name==='figma_execute'?{fileKey:args.fileKey,timeout:args.timeout,codeCharacters:args.code.length}:args,response:parsed};
 audit.push(entry);
 await fs.mkdir(path.join(LAB,'history'),{recursive:true});
 await fs.writeFile(path.join(LAB,`history/codex-mcp-${action}-${runId}.json`),JSON.stringify(audit,null,2));
 await fs.writeFile(path.join(LAB,`history/codex-mcp-${action}-log.json`),JSON.stringify(audit,null,2));
 if(response.isError || parsed.success===false || parsed.error) throw new Error(`${name}: ${parsed.error||parsed.message||txt}`);
 return parsed;
}
async function execute(code,timeout=120000) {return tool('figma_execute',{fileKey:FILE,timeout,code});}
try {
 await client.connect(transport);
 console.log('MCP connected through official SDK and installed figma-console-mcp.');
 let listed;
 for(let i=0;i<8;i++) {
  try {listed=await tool('figma_list_open_files');} catch(error) {if(!/No files connected/i.test(error.message))throw error; listed={};}
  if(JSON.stringify(listed).includes(FILE))break;
  await new Promise(r=>setTimeout(r,2500));
 }
 if(!JSON.stringify(listed).includes(FILE))throw new Error('Authorized Figma file is not connected to this MCP client.');
 console.log('Authorized file confirmed:',FILE);
 if(action==='inspect') {
  const inspected=await execute(`return {fileKey:figma.fileKey,pages:figma.root.children.map(p=>({id:p.id,name:p.name,children:p.children.map(n=>({id:n.id,name:n.name,type:n.type}))}))};`);
  console.log(JSON.stringify(inspected));
 } else if(action==='patch-selected-topic') {
  const changed=await execute(`const p=figma.root.children.find(p=>p.name==='ДЗ 5 — Макеты'); await figma.setCurrentPageAsync(p); const f=p.children.find(n=>n.getPluginData('codexHw5Key')==='museums'); const n=f.findOne(n=>n.name==='Topic/museums'); for(const t of n.findAll(n=>n.type==='TEXT'))await figma.loadFontAsync(t.fontName); const key=Object.keys(n.componentProperties).find(k=>k==='Label'||k.startsWith('Label#')); if(!key)throw new Error('Label property missing');n.setProperties({[key]:'✓ Музеи'});const b=await f.exportAsync({format:'PNG',constraint:{type:'SCALE',value:1}});return {id:f.id,label:n.componentProperties[key].value,png:figma.base64Encode(b)};`);
  await fs.writeFile(path.join(LAB,'images/figma-02-museums.png'),Buffer.from(changed.result.png,'base64'));
  audit[audit.length-1].response.result={id:changed.result.id,label:changed.result.label,exportedBytes:Buffer.byteLength(changed.result.png,'base64')};
  for(const file of [`history/codex-mcp-${action}-${runId}.json`,`history/codex-mcp-${action}-log.json`])await fs.writeFile(path.join(LAB,file),JSON.stringify(audit,null,2));
  console.log('Selected topic now uses a checkmark as well as colour; actual PNG exported.');
 } else if(action==='focus') {
  const focused=await execute(`const p=figma.root.children.find(p=>p.name==='ДЗ 5 — Макеты'); await figma.setCurrentPageAsync(p); const frames=p.children.filter(n=>n.getPluginData('codexHw5Owned')==='1'); figma.currentPage.selection=[]; figma.viewport.scrollAndZoomIntoView(frames); return {pageId:p.id,frames:frames.map(n=>({id:n.id,name:n.name})),viewport:figma.viewport.bounds};`);
  console.log(JSON.stringify(focused.result));
 } else if(action==='build') {
  const script=await fs.readFile(new URL('./figma_build.mjs.txt',import.meta.url),'utf8');
  const DATA=JSON.parse(await fs.readFile(path.join(LAB,'figma-data.json'),'utf8'));
  const images={};
  for(const name of ['hero','palace-commons','house-photo','1905-commons','architecture-photo','stone-commons','vysotsky-commons','yeltsin-commons']) {
   images[name]=[...await fs.readFile(path.join(LAB,'figma-import',name+'.jpg'))];
  }
  console.log('Preparing native byte transfer for',Object.keys(images).length,'JPEGs (no image data enters model text).');
  const imported=await execute(`const images=${JSON.stringify(images)}; const p=figma.root.children.find(p=>p.name==='ДЗ 5 — Макеты'); if(!p)throw new Error('Authorized page not found'); await figma.setCurrentPageAsync(p); const hashes={}; for(const [name,bytes] of Object.entries(images)){const img=figma.createImage(new Uint8Array(bytes));hashes[name]=img.hash;} p.setPluginData('codexHw5Images',JSON.stringify(hashes)); return {pageId:p.id,imageHashes:hashes};`,120000);
  console.log('Images imported:',JSON.stringify(imported.result));
  const dataCode=`const DATA=${JSON.stringify(DATA)};\n`;
  const shared=dataCode+script;
  const prepared=await execute(shared+'\nreturn await prepare();',120000);
  console.log('Components and fonts prepared:',JSON.stringify(prepared.result));
  if(process.argv.includes('--rebuild')) {const cleaned=await execute(`const p=figma.root.children.find(p=>p.name==='ДЗ 5 — Макеты');const owned=p.children.filter(n=>n.getPluginData('codexHw5Owned')==='1');const ids=owned.map(n=>n.id);for(const n of owned)n.remove();return {replacedOwnFrames:ids};`);console.log('Rebuilding owned frames:',JSON.stringify(cleaned.result));}
  const frames=[];
  for(const key of ['catalog','museums','overview','stops','saved','favorites','fromfavorites']) {
   const made=await execute(shared+`\nreturn await buildScreen(${JSON.stringify(key)});`,120000);
   frames.push(made.result);
   console.log('Frame created:',JSON.stringify(made.result));
  }
  await fs.writeFile(path.join(LAB,'history/codex-figma-frames.json'),JSON.stringify(frames,null,2));
  const qa=await execute(shared+'\nreturn await auditFrames();',120000);
  await fs.writeFile(path.join(LAB,'history/codex-figma-qa.json'),JSON.stringify(qa.result,null,2));
  console.log('Layout audit:',JSON.stringify(qa.result));
  for(let i=0;i<frames.length;i++) {
   const exp=await execute(`const n=await figma.getNodeByIdAsync(${JSON.stringify(frames[i].id)}); const b=await n.exportAsync({format:'PNG',constraint:{type:'SCALE',value:1}}); return {nodeId:n.id,name:n.name,png:figma.base64Encode(b)};`,120000);
   const file=path.join(LAB,'images',`figma-${String(i+1).padStart(2,'0')}-${frames[i].key}.png`);
   await fs.mkdir(path.dirname(file),{recursive:true});
   await fs.writeFile(file,Buffer.from(exp.result.png,'base64'));
   // Keep logs compact while preserving the fact that export returned actual bytes.
   audit[audit.length-1].response.result={nodeId:exp.result.nodeId,name:exp.result.name,exportedBytes:Buffer.byteLength(exp.result.png,'base64'),file:path.relative(ROOT,file)};
   await fs.writeFile(path.join(LAB,`history/codex-mcp-${action}-${runId}.json`),JSON.stringify(audit,null,2));
   await fs.writeFile(path.join(LAB,`history/codex-mcp-${action}-log.json`),JSON.stringify(audit,null,2));
   console.log('PNG exported:',path.basename(file));
  }
  console.log('BUILD_COMPLETE');
 } else throw new Error('Unsupported action '+action);
} catch(error) {
 console.error('MCP operation failed:',error.message);
 if(stderr) console.error('Server diagnostics:',stderr.slice(-4000));
 process.exitCode=1;
} finally {await client.close().catch(()=>{});}
