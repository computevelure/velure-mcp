import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { createClient } from 'velure-sdk';

const client=createClient({baseUrl:process.env.VELURE_API_URL??'http://127.0.0.1:8787',timeoutMs:30000,apiToken:process.env.VELURE_API_TOKEN||undefined});
const server=new McpServer({name:'velure-compute',version:'0.2.0'});
const input=z.string().max(262144);
const id=z.string().regex(/^[a-f0-9]{64}$/);
const artifact=z.object({schema:z.string(),id,task:z.string(),words:z.number().int().nonnegative(),characters:z.number().int().nonnegative(),outputDigest:id});
const step=z.object({name:z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/),input:z.union([input,z.object({from:z.string(),field:z.enum(['words','characters'])})])});
function run(fn){return async args=>{
 try{return {content:[{type:'text',text:JSON.stringify(await fn(args))}]};}
 catch(error){return {isError:true,content:[{type:'text',text:JSON.stringify({error:error.code??'EXECUTION_FAILED'})}]};}
};}
server.registerTool('velure_health',{description:'Check the configured local Velure API.',inputSchema:{},annotations:{readOnlyHint:true}},run(()=>client.health()));
server.registerTool('velure_resolve',{description:'Resolve text analysis using the local persistent artifact registry. May save a derived artifact.',inputSchema:{input},annotations:{readOnlyHint:false,idempotentHint:true,openWorldHint:false}},run(({input})=>client.resolve(input)));
server.registerTool('velure_workflow',{description:'Run ordered text-analysis steps. Later steps may use earlier output counts. May persist artifacts.',inputSchema:{steps:z.array(step).min(1).max(32)},annotations:{readOnlyHint:false,idempotentHint:true,openWorldHint:false}},run(({steps})=>client.workflow(steps)));
server.registerTool('velure_verify',{description:'Verify a text-analysis artifact by deterministic replay using the original input.',inputSchema:{input,artifact},annotations:{readOnlyHint:true}},run(({input,artifact})=>client.verify(input,artifact)));
await server.connect(new StdioServerTransport());
