import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{createWorkerHandler} from '../src/traffic-worker.mjs';
const env={TI_PREVIEW_HOST:'ti-preview.runlu.ca',TI_ACCESS_ISSUER:'https://fixture.cloudflareaccess.com',TI_ACCESS_AUDIENCE:'fixture',TI_OWNER_EMAIL:'owner@fixture.example'};
test('missing configuration fails closed',async()=>{const r=await worker.fetch(new Request('https://ti-preview.runlu.ca/'),{});assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'private, no-store')});
test('production host cannot be configured as preview',()=>assert.throws(()=>createWorkerHandler({...env,TI_PREVIEW_HOST:'pulse.runlu.ca'})));
test('unauthenticated report never invokes analytics handler',async()=>{let reads=0;const h=createWorkerHandler(env,{analyticsHandler:{fetch:async()=>{reads++;throw Error('unexpected')}}});assert.equal((await h(new Request('https://ti-preview.runlu.ca/api/report'))).status,403);assert.equal(reads,0)});
test('wrong host never invokes analytics handler',async()=>{let reads=0;const h=createWorkerHandler(env,{analyticsHandler:{fetch:async()=>{reads++;throw Error('unexpected')}}});assert.equal((await h(new Request('https://pulse.runlu.ca/api/report'))).status,404);assert.equal(reads,0)});
