/* FurniView AR application logic */
const $ = (id) => document.getElementById(id);
const state = { modelUrl: 'models/chair.glb', markerUrl: 'markers/marker01.patt', modelReady:false, markerReady:false, scene:null, markerEntity:null, chairEntity:null, cameraStarted:false, appliedScale:1, rotation:0, markerSize:0.20, localModelUrl:null, localMarkerUrl:null, markerImageUrl:null, language:'en' };
const sections = ['overview','viewer','calibration','placement','marker'];
function toast(message){const t=$('toast');t.textContent=message;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2800)}
function navigate(id){sections.forEach(s=>$(s).classList.toggle('active',s===id));document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.section===id));const titles={overview:'Project overview',viewer:'AR camera viewer',calibration:'Scale calibration',placement:'Furniture placement test',marker:'Marker & project files'};$('pageTitle').textContent=titles[id]||'Project overview';window.scrollTo({top:0,behavior:'smooth'})}
document.querySelectorAll('[data-section]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.section)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.go)));
$('helpBtn').addEventListener('click',()=>toast('Add your GLB and PATT files, set the printed marker width, then start the AR viewer.'));
async function checkAsset(url){try{const r=await fetch(url,{method:'HEAD',cache:'no-store'});return r.ok}catch(e){return false}}
async function initAssets(){
  state.modelReady=await checkAsset(state.modelUrl);state.markerReady=await checkAsset(state.markerUrl);
  updateAssetStatus();
}
function updateAssetStatus(){
  $('modelStatus').textContent=state.modelReady?'Ready':'Not loaded';$('modelSub').textContent=state.modelReady?'chair.glb available':'Add models/chair.glb';$('modelDot').textContent=state.modelReady?'✓':'—';$('modelDot').style.color=state.modelReady?'#1da77a':'#c2cad5';
  $('markerStatus').textContent=state.markerReady?'Ready':'Not loaded';$('markerSub').textContent=state.markerReady?'marker01.patt available':'Add markers/marker01.patt';$('markerDot').textContent=state.markerReady?'✓':'—';$('markerDot').style.color=state.markerReady?'#1da77a':'#c2cad5';
  $('glbFileStatus').textContent=state.modelReady?'Model file available':'No model selected';$('pattFileStatus').textContent=state.markerReady?'Pattern file available':'No marker selected';
  $('viewerWarning').textContent=(!state.modelReady||!state.markerReady)?'Select the required files below or add them to the project folders before starting AR.':'Assets detected. You can start the AR viewer.';
}
function updateModelTransform(){if(state.chairEntity){const s=state.appliedScale*Number($('viewerScale').value);state.chairEntity.setAttribute('scale',`${s} ${s} ${s}`);state.chairEntity.setAttribute('rotation',`0 ${Number($('viewerRotation').value)} 0`)}}
$('glbUpload').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;if(state.localModelUrl)URL.revokeObjectURL(state.localModelUrl);state.localModelUrl=URL.createObjectURL(f);state.modelUrl=state.localModelUrl;state.modelReady=true;updateAssetStatus();toast('3D model selected for this session.')});
$('pattUpload').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;if(state.localMarkerUrl)URL.revokeObjectURL(state.localMarkerUrl);state.localMarkerUrl=URL.createObjectURL(f);state.markerUrl=state.localMarkerUrl;state.markerReady=true;updateAssetStatus();toast('Pattern marker selected for this session.')});
$('markerImageUpload').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;if(state.markerImageUrl)URL.revokeObjectURL(state.markerImageUrl);state.markerImageUrl=URL.createObjectURL(f);$('markerPreview').src=state.markerImageUrl;$('markerPreview').hidden=false;$('markerPreviewEmpty').hidden=true});
function makeScene(){
  const mount=$('arMount');mount.innerHTML='';
  const scene=document.createElement('a-scene');
  scene.setAttribute('embedded','');scene.setAttribute('vr-mode-ui','enabled: false');scene.setAttribute('renderer','logarithmicDepthBuffer: true; precision: medium;');
  scene.setAttribute('arjs','sourceType: webcam; facingMode: environment; debugUIEnabled: false; trackingMethod: best;');
  scene.setAttribute('loading-screen','enabled: false');
  const assets=document.createElement('a-assets');
  const model=document.createElement('a-asset-item');model.setAttribute('id','chairAsset');model.setAttribute('src',state.modelUrl);assets.appendChild(model);scene.appendChild(assets);
  const marker=document.createElement('a-marker');marker.setAttribute('type','pattern');marker.setAttribute('url',state.markerUrl);marker.setAttribute('size',String(state.markerSize));marker.setAttribute('smooth','true');marker.setAttribute('smoothCount','5');marker.setAttribute('smoothTolerance','0.01');marker.setAttribute('smoothThreshold','2');
  const chair=document.createElement('a-entity');chair.setAttribute('gltf-model','#chairAsset');chair.setAttribute('position','0 0 0');chair.setAttribute('scale','1 1 1');chair.setAttribute('rotation','0 0 0');chair.setAttribute('id','arChair');
  chair.addEventListener('model-loaded',()=>{state.chairEntity=chair;updateModelTransform();toast('3D chair loaded. Point at the marker.')});
  chair.addEventListener('model-error',()=>toast('Could not load chair.glb. Check the file format and path.'));
  marker.appendChild(chair);scene.appendChild(marker);
  const camera=document.createElement('a-entity');camera.setAttribute('camera','');scene.appendChild(camera);
  const cameraReady=()=>{
    if(state.cameraStarted)return;
    state.cameraStarted=true;
    $('cameraStatus').textContent='Active';$('cameraDot').textContent='✓';$('cameraDot').style.color='#1da77a';
    $('arState').textContent='Camera active · scan marker';
    $('cameraPlaceholder').style.display='none';
    $('stopCamera').disabled=false;
  };
  scene.addEventListener('camera-init',cameraReady);
  scene.addEventListener('camera-error',()=>{stopCamera();$('arState').textContent='Camera unavailable';$('cameraStatus').textContent='Error';toast('Camera could not start. Allow camera permission and use HTTPS or localhost.')});
  marker.addEventListener('markerFound',()=>{$('arState').textContent='Marker detected · chair visible';});
  marker.addEventListener('markerLost',()=>{$('arState').textContent='Camera active · scan marker';});
  mount.appendChild(scene);state.scene=scene;state.markerEntity=marker;state.chairEntity=chair;
  // AR.js may create its video element outside the A-Frame scene and some
  // builds do not bubble camera-init. Hide the start overlay once video plays.
  const waitForVideo=()=>{
    if(!state.scene)return;
    const videos=[...document.querySelectorAll('video')];
    const video=videos.find(v=>v.srcObject || v.readyState>=2);
    if(video){
      const onReady=()=>cameraReady();
      video.addEventListener('playing',onReady,{once:true});
      video.addEventListener('loadedmetadata',onReady,{once:true});
      if(video.readyState>=2)cameraReady();
      return;
    }
    if(!state.cameraStarted)state.videoWaitTimer=setTimeout(waitForVideo,250);
  };
  waitForVideo();
}
$('startCamera').addEventListener('click',()=>{
  if(!state.modelReady||!state.markerReady){toast('Please select chair.glb and marker01.patt first.');navigate('marker');return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Camera access requires a supported browser and HTTPS.');return}
  $('arState').textContent='Starting camera…';$('startCamera').disabled=true;$('cameraPlaceholder').style.display='flex';$('cameraPlaceholder').querySelector('b').textContent='Starting camera…';makeScene();
});
function stopCamera(){
  clearTimeout(state.videoWaitTimer);
  // Stop every stream opened by this page (AR.js can attach its video to body).
  document.querySelectorAll('video').forEach(video=>{
    try{if(video.srcObject)video.srcObject.getTracks().forEach(track=>track.stop())}catch(e){}
    try{video.pause();video.srcObject=null}catch(e){}
  });
  if(state.scene){try{const systems=state.scene.systems;if(systems&&systems.arjs&&systems.arjs.arToolkitSource){const source=systems.arjs.arToolkitSource;if(source.stop)source.stop();if(source.domElement&&source.domElement.srcObject)source.domElement.srcObject.getTracks().forEach(t=>t.stop())}}catch(e){}}
  const mount=$('arMount');mount.innerHTML='';state.scene=null;state.markerEntity=null;state.chairEntity=null;state.cameraStarted=false;
  $('cameraPlaceholder').style.display='flex';$('cameraPlaceholder').querySelector('b').textContent='Your AR view will appear here';$('startCamera').disabled=false;
  $('cameraStatus').textContent='Not started';$('cameraDot').textContent='—';$('cameraDot').style.color='';
  $('arState').textContent='Camera not started';$('stopCamera').disabled=true;
}
$('stopCamera').addEventListener('click',stopCamera);
$('viewerScale').addEventListener('input',()=>{$('viewerScaleOut').textContent=Number($('viewerScale').value).toFixed(2)+'×';updateModelTransform()});
$('viewerRotation').addEventListener('input',()=>{$('viewerRotationOut').textContent=$('viewerRotation').value+'°';updateModelTransform()});
$('resetViewer').addEventListener('click',()=>{$('viewerScale').value=1;$('viewerRotation').value=0;$('viewerScaleOut').textContent='1.00×';$('viewerRotationOut').textContent='0°';state.appliedScale=1;updateModelTransform()});
function val(id){return Number($(id).value)}
function calculateScale(){
  const real=[val('realHeight'),val('realWidth'),val('realDepth')],model=[val('modelHeight'),val('modelWidth'),val('modelDepth')];
  if([...real,...model].some(v=>!Number.isFinite(v)||v<=0)){toast('Enter positive values for all dimensions.');return null}
  const ratios=real.map((v,i)=>v/model[i]);const multiplier=ratios.reduce((a,b)=>a+b,0)/3;
  const calibrated=model.map(v=>v*multiplier);const diffs=calibrated.map((v,i)=>Math.abs(v-real[i])/real[i]*100);
  $('recommendedScale').textContent=multiplier.toFixed(3)+'×';$('calibratedDimensions').textContent=calibrated.map(v=>v.toFixed(1)).join(' × ')+' cm';$('maxDifference').textContent=Math.max(...diffs).toFixed(1)+'%';$('dimensionStatus').textContent=real.map(v=>v+'').join(' × ')+' cm';
  return {multiplier,calibrated,diffs,real,model};
}
['realHeight','realWidth','realDepth','modelHeight','modelWidth','modelDepth'].forEach(id=>$(id).addEventListener('input',calculateScale));
$('markerWidth').addEventListener('input',()=>{const v=val('markerWidth');if(v>0)state.markerSize=v/100});
$('applyCalibration').addEventListener('click',()=>{const result=calculateScale();if(!result)return;state.appliedScale=result.multiplier;updateModelTransform();state.markerSize=val('markerWidth')/100;if(state.markerEntity)state.markerEntity.setAttribute('size',String(state.markerSize));toast('Calibration applied to the AR model. Restart the camera if marker size changed.')});
function setupImagePreview(inputId,imgId){$(inputId).addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;$(imgId).src=URL.createObjectURL(f);$(imgId).hidden=false})}
setupImagePreview('placeAImage','placeAPreview');setupImagePreview('placeBImage','placeBPreview');
function compare(){
  const chairW=val('realWidth'),chairD=val('realDepth');const a={name:$('placeAName').value||'Location A',w:val('placeAWidth'),d:val('placeADepth'),score:val('placeAScore')};const b={name:$('placeBName').value||'Location B',w:val('placeBWidth'),d:val('placeBDepth'),score:val('placeBScore')};
  const evaluate=o=>{const fits=o.w>=chairW&&o.d>=chairD;const areaRatio=(chairW*chairD)/(Math.max(1,o.w*o.d));return {fits,score:Number(o.score)+(fits?2:0)-Math.max(0,areaRatio-.7)*2}};
  const ea=evaluate(a),eb=evaluate(b);let winner;if(ea.score===eb.score)winner='Both locations score similarly';else winner=ea.score>eb.score?a.name:b.name;
  $('comparisonWinner').textContent=winner==='Both locations score similarly'?winner:`Recommended: ${winner}`;
  $('comparisonDetail').textContent=`${a.name}: ${ea.fits?'chair footprint fits the recorded space':'recorded space is smaller than the chair footprint'}, visual score ${a.score}/5. ${b.name}: ${eb.fits?'chair footprint fits the recorded space':'recorded space is smaller than the chair footprint'}, visual score ${b.score}/5. Check walking clearance and obstacles in person before deciding.`;
  toast('Location comparison updated.');
}
$('comparePlaces').addEventListener('click',compare);
function exportSummary(){
  const s=calculateScale();const textLines=[
    'AR FURNITURE VISUALIZATION — PROJECT SUMMARY','',
    'Chair actual dimensions (cm): '+['realHeight','realWidth','realDepth'].map(val).join(' × '),
    'Chair model dimensions (cm): '+['modelHeight','modelWidth','modelDepth'].map(val).join(' × '),
    'Recommended uniform multiplier: '+(s?s.multiplier.toFixed(3):'Not available'),
    'Printed marker width (cm): '+val('markerWidth'),'',
    'LOCATION A: '+$('placeAName').value,'Available space (cm): '+val('placeAWidth')+' × '+val('placeADepth'),
    'Visual score: '+val('placeAScore')+'/5','Notes: '+$('placeANotes').value,'',
    'LOCATION B: '+$('placeBName').value,'Available space (cm): '+val('placeBWidth')+' × '+val('placeBDepth'),
    'Visual score: '+val('placeBScore')+'/5','Notes: '+$('placeBNotes').value,'',
    'Comparison: '+$('comparisonWinner').textContent,'Details: '+$('comparisonDetail').textContent,
    '','Reminder: verify physical clearances and AR scale experimentally.'
  ];
  const blob=new Blob([textLines.join('\n')],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='AR-Furniture-Project-Summary.txt';a.click();URL.revokeObjectURL(a.href);
}
$('exportReport').addEventListener('click',exportSummary);
$('languageBtn').addEventListener('click',()=>toast('Arabic interface can be added as a separate localization pass.'));
calculateScale();initAssets();
window.addEventListener('beforeunload',stopCamera);
