import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRecord,exportLyrics,importLyrics} from './lyric-library.mjs';
const id='12345678-1234-4234-8234-123456789abc',other='12345678-1234-4234-8234-123456789abd';
const data={lyrics:'由内而生',timeline:[{start:0,end:2,text:'由内而生'}],visual:'particles'};
test('round trip',()=>{const r=importLyrics(id,exportLyrics(id,data));assert.equal(r.lyrics,data.lyrics);assert.equal(r.visual,'particles');assert.equal(r.timeline[0].text,data.lyrics)});
test('wrong song rejected',()=>assert.throws(()=>importLyrics(other,exportLyrics(id,data))));
test('invalid record rejected',()=>{assert.throws(()=>validateRecord('bad',data));assert.throws(()=>validateRecord(id,{...data,visual:'bad'}));assert.throws(()=>validateRecord(id,{...data,timeline:[{start:2,end:1,text:'x'}]}))});
