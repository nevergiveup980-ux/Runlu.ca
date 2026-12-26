let recognizer=null,busy=false,networkLocked=false;
const nativeFetch=self.fetch.bind(self);
self.fetch=(input,init)=>{
 const method=(init?.method??(input instanceof Request?input.method:'GET')).toUpperCase();
 if(networkLocked||!['GET','HEAD'].includes(method)||init?.body)return Promise.reject(Error('Network request not allowed during recognition'));
 return nativeFetch(input,init);
};
const send=(type,extra={})=>self.postMessage({type,...extra});
self.onmessage=async({data})=>{
 if(busy)return;
 if(data.type==='init'&&!recognizer){
  busy=true;
  try{
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.0');
   env.allowLocalModels=false;env.useBrowserCache=true;
   env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;
   recognizer=await pipeline('automatic-speech-recognition','onnx-community/whisper-base',{
    revision:'0dc963c325ab2554e6dcedbb458decbffb4dc5b1',dtype:'q8',device:'wasm',
    progress_callback:p=>send('progress',{phase:p.status,file:p.file??'',progress:Number.isFinite(p.progress)?Math.round(p.progress):null})
   });
   networkLocked=true;send('ready');
  }catch(e){send('error',{stage:'init',message:String(e?.message??e).slice(0,250)});}
  finally{busy=false;}
 }else if(data.type==='transcribe'&&recognizer){
  busy=true;
  try{
   const audio=data.audio;
   if(!(audio instanceof Float32Array)||audio.length<1600||audio.length>320000)throw Error('Invalid audio sample');
   const language=data.language==='zh'?'chinese':'english';
   const result=await recognizer(audio,{language,task:'transcribe',return_timestamps:true,max_new_tokens:128});
   send('result',{chunks:result.chunks??[],text:result.text??''});
  }catch(e){send('error',{stage:'transcribe',message:String(e?.message??e).slice(0,250)});}
  finally{busy=false;}
 }
};
