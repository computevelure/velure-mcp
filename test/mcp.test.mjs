import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { createApi } from 'velure-api';
test('stdio MCP client reaches protected Velure API and reuses persisted artifacts',async t=>{
 const directory=await mkdtemp(join(tmpdir(),'velure-mcp-'));
 const token='a'.repeat(48);
 const server=await createApi({directory,apiToken:token});server.listen(0,'127.0.0.1');await once(server,'listening');
 const client=new Client({name:'test-client',version:'0.1.0'});
 t.after(async()=>{try{await client.close();}finally{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});}});
 await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../src/index.mjs',import.meta.url))],env:{VELURE_API_URL:'http://127.0.0.1:'+server.address().port,VELURE_API_TOKEN:token}}));
 const {tools}=await client.listTools();
 assert.deepEqual(tools.map(x=>x.name).sort(),['velure_health','velure_resolve','velure_verify','velure_workflow']);
 const call=async(name,args)=>{const result=await client.callTool({name,arguments:args});assert.notEqual(result.isError,true);return JSON.parse(result.content[0].text);};
 assert.equal((await call('velure_health',{})).status,'ok');
 const first=await call('velure_resolve',{input:'one two'});
 assert.equal(first.artifact.mode,'execute');
 assert.equal((await call('velure_resolve',{input:'one two'})).artifact.mode,'reuse');
 assert.equal((await call('velure_verify',{input:'one two',artifact:first.artifact})).ok,true);
 assert.equal((await call('velure_workflow',{steps:[{name:'a',input:'one two'},{name:'b',input:{from:'a',field:'words'}}]})).steps.length,2);
});

test('missing credentials cannot resolve against protected API',async t=>{
 const directory=await mkdtemp(join(tmpdir(),'velure-mcp-auth-'));
 const server=await createApi({directory,apiToken:'b'.repeat(48)});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const client=new Client({name:'unauthenticated-test',version:'0.2.0'});
 t.after(async()=>{try{await client.close();}finally{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});}});
 await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../src/index.mjs',import.meta.url))],env:{VELURE_API_URL:'http://127.0.0.1:'+server.address().port,VELURE_API_TOKEN:''}}));
 const result=await client.callTool({name:'velure_resolve',arguments:{input:'unauthorized'}});
 assert.equal(result.isError,true);
 assert.equal(JSON.parse(result.content[0].text).error,'UNAUTHORIZED');
});
