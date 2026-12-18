'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { waitForControlledSnapshot, observe } = require('./browser/rp209-worker-observation.cjs');
const script = 'http://localhost/sw.js';
const good = JSON.stringify({workerReady:true,controller:true,title:'UmmahSalah'});
test('RP209 ignores incomplete by-value observation and requires complete matching state', async () => {
  const reads = [undefined, '{}', JSON.stringify({workerReady:true,controller:false,title:'UmmahSalah'}), good];
  const page = {evaluate: async (fn, expected) => {assert.equal(fn, observe);assert.equal(expected,script);return reads.shift();}};
  assert.deepEqual(await waitForControlledSnapshot(page,script,{timeout:200,interval:1}),JSON.parse(good));
  assert.equal(reads.length,0);
});
test('RP209 rejects permanently mismatched controller or incomplete snapshot', async () => {
  await assert.rejects(waitForControlledSnapshot({evaluate:async()=>JSON.stringify({workerReady:true,controller:false,title:'UmmahSalah'})},script,{timeout:25,interval:1}),/deadline exceeded/);
});
test('RP209 bounds a hung evaluation', async () => {
  await assert.rejects(waitForControlledSnapshot({evaluate:()=>new Promise(()=>{})},script,{timeout:25,interval:1}),/deadline exceeded/);
});
test('RP209 retries navigation context replacement only and propagates other errors', async () => {
  let count=0;
  const page={evaluate:async()=>{if(!count++)throw Error('Execution context was destroyed');return good;}};
  assert.deepEqual(await waitForControlledSnapshot(page,script,{timeout:200,interval:1}),JSON.parse(good));
  await assert.rejects(waitForControlledSnapshot({evaluate:async()=>{throw Error('browser closed');}},script,{timeout:200,interval:1}),/browser closed/);
});
