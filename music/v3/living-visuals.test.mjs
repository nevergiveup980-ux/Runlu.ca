import test from 'node:test';
import assert from 'node:assert/strict';
import {spectrumBands,drawVisual} from './living-visuals.mjs';
test('empty spectrum',()=>assert.deepEqual(spectrumBands([],48000,2048),[0,0,0]));
test('frequency separation',()=>{const a=new Uint8Array(1024);a.fill(255,1,11);assert.deepEqual(spectrumBands(a,48000,2048),[1,0,0])});
test('both render modes',()=>{let strokes=0,fills=0;const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},arc(){},stroke(){strokes++},fill(){fills++}};drawVisual(ctx,640,360,1,[.5,.2,.1]);drawVisual(ctx,640,360,1,[.5,.2,.1],'particles');assert.equal(strokes,6);assert.equal(fills,96)});
