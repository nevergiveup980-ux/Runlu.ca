import test from 'node:test';
import assert from 'node:assert/strict';
import {connectMedia} from './media.mjs';
test('OS controls follow the current song; cleanup removes private metadata',()=>{
 const handlers=new Map(),positions=[];
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{audioSession:{},mediaSession:{setActionHandler:(k,v)=>handlers.set(k,v),setPositionState:v=>positions.push(v)}}});
 globalThis.MediaMetadata=class{constructor(v){Object.assign(this,v);}};
 const a=new EventTarget(),b=new EventTarget();
 for(const x of [a,b])Object.assign(x,{duration:182,currentTime:5,playbackRate:1,pause(){this.dispatchEvent(new Event('pause'));},play(){this.dispatchEvent(new Event('play'));return Promise.resolve();}});
 globalThis.document={querySelectorAll:()=>[a,b]};
 const cleanA=connectMedia(a,'Private A','V1'),cleanB=connectMedia(b,'Private B','V2');
 a.play();assert.equal(navigator.audioSession.type,'playback');assert.equal(navigator.mediaSession.metadata.title,'Private A');
 handlers.get('seekto')({seekTime:999});assert.equal(a.currentTime,182);
 b.play();a.pause();assert.equal(navigator.mediaSession.playbackState,'playing');
 cleanA();assert.equal(navigator.mediaSession.metadata.title,'Private B');
 handlers.get('seekbackward')({seekOffset:10});assert.equal(b.currentTime,0);
 handlers.get('pause')();assert.equal(navigator.mediaSession.playbackState,'paused');
 cleanB();assert.equal(navigator.mediaSession.metadata,null);assert.equal(handlers.get('play'),null);assert.ok(positions.length);
 delete globalThis.navigator;delete globalThis.document;delete globalThis.MediaMetadata;
});
test('native player still works without optional media APIs',()=>{
 const a=new EventTarget();a.pause=()=>{};
 globalThis.document={querySelectorAll:()=>[a]};
 const clear=connectMedia(a,'A','V1');assert.doesNotThrow(()=>a.dispatchEvent(new Event('play')));clear();delete globalThis.document;
});
