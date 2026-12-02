(() => {
  'use strict';
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d',{alpha:false}),W=canvas.width,H=canvas.height,TILE=18;let worldW=4000,worldRise=0,camY=0;
  ctx.imageSmoothingEnabled=false;
  const titleUI=document.getElementById('title-screen'),levelUI=document.getElementById('level-select'),wardrobeUI=document.getElementById('wardrobe-screen'),pauseUI=document.getElementById('pause-screen'),endUI=document.getElementById('end-screen'),editorUI=document.getElementById('editor-ui'),editorToggle=document.getElementById('editor-toggle'),gameShell=document.getElementById('game-shell');
  let customEditorTestActive=false;
  let backgroundTheme='forest',groundMaterial='grass';let started=false,paused=false,ended=false,editorMode=false,editorTool='select',editorFacing=1,editorSpikeRotation=0,editorCollapsed=false,terrainDrawOrder=null,dragItem=null,selectedItem=null,linkingDoor=null,savedEnemyLayout=[],removedEnemyIds=[],nextActorId=1,nextNestId=1,nextFlyId=5,savedBossSpot=null,bossEnabled=true,useDefaultEnemies=true,undoStack=[],redoStack=[],lastLayoutSnapshot=null,historyMuted=false,activeDevLevelId=null,activePlayableDraftId=null,editingPrivateDraft=false,devLevels={},developerLevels={},personalLevels={},customLevels={},editorAccess="custom",playableDrafts={},workingDraftData=null,keys=new Set(),pressed=new Set(),released=new Set(),p,enemies=[],shots=[],friendly=[],flies=[],boss,cam=0,time=0,msg='',msgTime=0,checkpoint=null,checkpoints=[],circuitStates={},doorSlides=new WeakMap(),nextLogicId=1,particles=[];
  const floors=[{x:0,y:440,w:700},{x:950,y:440,w:470},{x:1660,y:440,w:580},{x:2460,y:440,w:1540}];
  const platforms=[...floors.map(a=>({...a,h:120,kind:'ground'})),
    {x:738,y:438,w:54,h:12,kind:'lily'},{x:846,y:420,w:54,h:12,kind:'lily'},
    {x:378,y:378,w:90,h:36,kind:'grayBlocks'},{x:540,y:324,w:72,h:36,kind:'grayBlocks'},{x:612,y:378,w:72,h:36,kind:'woodBlocks'},
    {x:1026,y:342,w:108,h:36,kind:'grayBlocks'},
    {x:1116,y:396,w:72,h:36,kind:'woodBlocks'},{x:1278,y:378,w:72,h:36,kind:'grayBlocks'},
    {x:1458,y:438,w:54,h:12,kind:'lily'},{x:1566,y:420,w:54,h:12,kind:'lily'},
    {x:1692,y:396,w:72,h:36,kind:'grayBlocks'},{x:1782,y:342,w:126,h:36,kind:'grayBlocks'},{x:1926,y:360,w:72,h:36,kind:'woodBlocks'},{x:2034,y:396,w:90,h:36,kind:'grayBlocks'},{x:2142,y:342,w:72,h:36,kind:'grayBlocks'},
    {x:2286,y:438,w:54,h:12,kind:'lily'},{x:2376,y:420,w:54,h:12,kind:'lily'},
    {x:2556,y:378,w:72,h:36,kind:'woodBlocks'},{x:2718,y:342,w:144,h:36,kind:'grayBlocks'},{x:2898,y:342,w:72,h:36,kind:'grayBlocks'},{x:3006,y:396,w:108,h:36,kind:'grayBlocks'},
    {x:3276,y:414,w:72,h:36,kind:'woodBlocks'},{x:3366,y:378,w:72,h:36,kind:'grayBlocks'},{x:3456,y:342,w:90,h:36,kind:'grayBlocks'},{x:3600,y:378,w:72,h:36,kind:'woodBlocks'},{x:3744,y:342,w:90,h:36,kind:'grayBlocks'}];
  function tileizePlatforms(items){return items.flatMap(a=>{if(a.kind!=='grayBlocks'&&a.kind!=='woodBlocks')return[{...a}];let out=[],cols=Math.max(1,Math.round(a.w/TILE)),rows=Math.max(1,Math.round(a.h/TILE)),x=snapGrid(a.x),y=snapGrid(a.y);for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)out.push({x:x+c*TILE,y:y+r*TILE,w:TILE,h:TILE,kind:a.kind});return out})}platforms.splice(0,platforms.length,...tileizePlatforms(platforms));const defaultPlatforms=platforms.map(a=>({...a}));
  let checkpointSpots=[{x:2502,y:414}],refillSpot={x:1206},nests=[{x:1134,y:162},{x:3150,y:162}];
  const defaultLevel={checkpoint:checkpointSpots[0]?{...checkpointSpots[0]}:null,refill:refillSpot?{...refillSpot}:null,nests:nests.map(n=>({...n}))};
  const SOLID_BLOCK_KINDS=new Set(['grayBlocks','woodBlocks','mossStone','copperStone','sandStone','iceStone','basaltBlock','darkWood','brickBlock','netBlock']);
  const PAINT_KINDS=new Set([...SOLID_BLOCK_KINDS,'spikeBlock','waterBlock','logBlock','leafBlock']);
  const GROUND_MATERIALS=new Set(['grass',...[...SOLID_BLOCK_KINDS].filter(kind=>kind!=='netBlock'),'logBlock','leafBlock']);
  const BACKGROUND_THEMES=new Set(['forest','autumn','desert','snow']);
  function snapGrid(v){return Math.round(v/TILE)*TILE}
  function maxCameraX(){return worldW<=Math.ceil(W/TILE)*TILE?0:Math.max(0,worldW-W)}
  function layoutData(){return{version:3,worldW,worldRise,backgroundTheme,groundMaterial,platforms:platforms.filter(a=>a.kind!=='ground').map(a=>({...a})),grounds:platforms.filter(a=>a.kind==='ground').map(a=>({...a})),puddles:puddles.map(a=>({...a})),water:water.map(a=>({...a})),flies:flySpots.map(a=>({...a})),useDefaultEnemies,checkpoint:checkpointSpots[0]?{...checkpointSpots[0]}:null,checkpoints:checkpointSpots.map(spot=>({...spot})),refill:refillSpot?{...refillSpot}:null,nests:nests.map(n=>({...n})),enemies:enemies.map(e=>({id:e.editorId,type:e.type,x:e.x,y:e.y,home:e.home,homeY:e.homeY,surface:e.surface,start:e.start,dir:e.dir,jumpHeight:e.type==='snake'?snakeJumpBlocks(e):undefined})),removedEnemies:[...removedEnemyIds],boss:savedBossSpot?{...savedBossSpot}:null,bossEnabled,nextNestId,nextActorId,nextFlyId,nextLogicId}}
  const devLibraryKey='pvp-developer-level-library',personalLibraryKey='pvp-custom-level-library',personalDraftKey='pvp-custom-working-draft';
  function loadDevLibrary(){try{developerLevels=JSON.parse(localStorage.getItem(devLibraryKey)||'{}')||{};personalLevels=JSON.parse(localStorage.getItem(personalLibraryKey)||'{}')||{};if(Array.isArray(developerLevels)||typeof developerLevels!=='object')developerLevels={};if(Array.isArray(personalLevels)||typeof personalLevels!=='object')personalLevels={};devLevels=personalLevels;const draft=JSON.parse(localStorage.getItem(personalDraftKey)||'null');if(draft&&Array.isArray(draft.platforms)&&Array.isArray(draft.grounds))workingDraftData=draft}catch(e){developerLevels={};personalLevels={};devLevels=personalLevels}refreshDevLevelList()}
  function persistDevLibrary(){try{localStorage.setItem(editorAccess==='developer'?devLibraryKey:personalLibraryKey,JSON.stringify(devLevels));if(editorAccess==='custom'){personalLevels=devLevels;customLevels=personalLevels;refreshPlayableLevelLists()}else developerLevels=devLevels;refreshDevLevelList()}catch(e){say('Could not save this level in your browser.',2)}}
  function refreshDevLevelList(){const select=document.getElementById('editor-level-list');if(!select)return;select.innerHTML='';const draft=document.createElement('option');draft.value='';draft.textContent='Unsaved draft · working copy';select.appendChild(draft);if(workingDraftData){const recovered=document.createElement('option');recovered.value='__draft__';recovered.textContent='Recover last unsaved canvas';select.appendChild(recovered)}for(const [id,level] of Object.entries(devLevels)){const option=document.createElement('option');option.value=id;option.textContent=level.name||'Untitled level';select.appendChild(option)}select.value=activeDevLevelId||''}
  function saveWorkingLevel(){const data=layoutData();if(activeDevLevelId&&devLevels[activeDevLevelId]){devLevels[activeDevLevelId].data=data;persistDevLibrary()}else{workingDraftData=JSON.parse(JSON.stringify(data));try{localStorage.setItem(editorAccess==='developer'?'pvp-working-draft':personalDraftKey,JSON.stringify(data));if(editorAccess==='developer'&&activePlayableDraftId){playableDrafts[activePlayableDraftId]={data,updatedAt:Date.now()};localStorage.setItem('pvp-playable-drafts',JSON.stringify(playableDrafts))}}catch(e){say('Could not save the level draft in this browser.',2)}}}
  function saveLayout(){try{terrainDrawOrder=null;pruneMossGrips();const raw=JSON.stringify(layoutData());if(!historyMuted&&lastLayoutSnapshot!==null&&raw!==lastLayoutSnapshot){undoStack.push(lastLayoutSnapshot);if(undoStack.length>80)undoStack.shift();redoStack.length=0}lastLayoutSnapshot=raw;saveWorkingLevel()}catch(e){say('Could not save developer level in this browser.',2)}}
  function applyLayoutData(d){linkingDoor=null;backgroundTheme=BACKGROUND_THEMES.has(d.backgroundTheme)?d.backgroundTheme:'forest';groundMaterial=GROUND_MATERIALS.has(d.groundMaterial)?d.groundMaterial:'grass';syncAppearanceInputs();worldW=Number.isFinite(d.worldW)?clamp(Math.round(d.worldW/TILE)*TILE,Math.ceil(W/TILE)*TILE,1000*TILE):4000;worldRise=Number.isFinite(d.worldRise)?clamp(Math.round(d.worldRise/TILE)*TILE,0,200*TILE):0;cam=clamp(cam,0,maxCameraX());camY=clamp(camY,-worldRise,0);syncLevelSizeInputs();const ground=Array.isArray(d.grounds)?d.grounds.filter(a=>a&&a.kind==='ground'&&[a.x,a.y,a.w,a.h].every(Number.isFinite)).map(a=>({...a,x:snapGrid(a.x),y:snapGrid(a.y)})):[],items=Array.isArray(d.platforms)?d.platforms.filter(a=>a&&(PAINT_KINDS.has(a.kind)||a.kind==='nestBlock'||a.kind==='swingPole'||a.kind==='lily'||a.kind==='mossGrip'||a.kind==='switchBlock'||a.kind==='doorBlock')&&[a.x,a.y,a.w,a.h].every(Number.isFinite)).map(a=>({...a,x:snapGrid(a.x),y:snapGrid(a.y),w:a.kind==='mossGrip'?TILE:Math.max(TILE,Math.round(a.w/TILE)*TILE),h:a.kind==='lily'?12:a.kind==='mossGrip'||a.kind==='switchBlock'?TILE:a.kind==='doorBlock'?2*TILE:a.kind==='waterBlock'?H-snapGrid(a.y):Math.max(TILE,Math.round(a.h/TILE)*TILE)})):[];if(Number.isFinite(d.worldW)&&d.worldW<worldW){const full=ground.filter(a=>a.kind==='ground'&&!a.custom);if(full.length===1&&full[0].x===0&&full[0].w>=d.worldW-TILE)full[0].w=worldW}platforms.splice(0,platforms.length,...ground,...(d.version>=2?items:tileizePlatforms(items)));terrainDrawOrder=null;nextLogicId=Number.isInteger(d.nextLogicId)?d.nextLogicId:Math.max(0,...platforms.filter(a=>a.kind==='switchBlock').map(a=>Number(String(a.logicId||'').replace('switch-',''))||0))+1;resetCircuits();if(Array.isArray(d.puddles))puddles.splice(0,puddles.length,...d.puddles.filter(z=>Number.isFinite(z.x)&&Number.isFinite(z.w)).map(z=>({x:snapGrid(z.x),w:Math.max(TILE,Math.round(z.w/TILE)*TILE)})));if(Array.isArray(d.water))water.splice(0,water.length,...d.water.filter(z=>Number.isFinite(z.x)&&Number.isFinite(z.w)&&Number.isFinite(z.surface)).map(z=>({...z,x:snapGrid(z.x),w:Math.max(TILE,Math.round(z.w/TILE)*TILE)})));else water.splice(0,water.length,...defaultWater.map(a=>({...a})));restoreGroundUnderWater();pruneMossGrips();if(Array.isArray(d.flies)){flySpots.splice(0,flySpots.length,...d.flies.filter(f=>Number.isFinite(f.x)&&Number.isFinite(f.b??f.y)).map((f,i)=>({...f,id:f.id||('fly-'+(i+1)),b:f.b??f.y,y:f.b??f.y})));nextFlyId=Number.isFinite(d.nextFlyId)?d.nextFlyId:flySpots.length+1}else{flySpots.splice(0,flySpots.length,...defaultFlySpots.map(a=>({...a})));nextFlyId=5}useDefaultEnemies=typeof d.useDefaultEnemies==='boolean'?d.useDefaultEnemies:(Array.isArray(d.enemies)&&d.enemies.length>0);checkpointSpots=(Array.isArray(d.checkpoints)?d.checkpoints:d.checkpoint?[d.checkpoint]:[]).filter(spot=>Number.isFinite(spot?.x)&&Number.isFinite(spot?.y)).map(spot=>({x:snapGrid(spot.x),y:snapGrid(spot.y)}));if(d.refill===null)refillSpot=null;else if(d.refill)refillSpot={x:snapGrid(d.refill.x)};if(Array.isArray(d.nests))nests=d.nests.filter(n=>Number.isFinite(n.x)&&Number.isFinite(n.y)).map(n=>({...n,x:n.id?Math.round((n.x-TILE/2)/TILE)*TILE+TILE/2:snapGrid(n.x),y:snapGrid(n.y)}));if(Array.isArray(d.enemies))savedEnemyLayout=d.enemies;if(Array.isArray(d.removedEnemies))removedEnemyIds=[...d.removedEnemies];savedBossSpot=d.boss&&Number.isFinite(d.boss.x)?{x:d.boss.x,y:d.boss.y,face:d.boss.face===1?1:-1}:null;bossEnabled=d.bossEnabled!==false;nextNestId=Number.isFinite(d.nextNestId)?d.nextNestId:1;const ids=savedEnemyLayout.map(e=>Number(String(e.id||'').replace('extra-',''))).filter(Number.isFinite);if(Number.isFinite(d.nextActorId))nextActorId=d.nextActorId;else if(ids.length)nextActorId=Math.max(...ids)+1;if(started){flies=flySpots.map(f=>({...f,spotId:f.id,y:f.b}));checkpoints=checkpointSpots.map(spot=>({...spot,active:false}));checkpoint=null;enemies=newEnemies();if(boss){boss.x=savedBossSpot?.x??3550;boss.y=savedBossSpot?.y??352;boss.face=savedBossSpot?.face??-1;boss.dead=!bossEnabled;boss.hp=boss.max;boss.active=false}}}
  function historyStep(undo){const from=undo?undoStack:redoStack,to=undo?redoStack:undoStack;if(!from.length)return;const current=JSON.stringify(layoutData()),target=from.pop();to.push(current);historyMuted=true;applyLayoutData(JSON.parse(target));historyMuted=false;lastLayoutSnapshot=target;saveWorkingLevel();selectedItem=null;syncSnakeJumpEditor();syncCircuitEditor();dragItem=null;say(undo?'Undo.':'Redo.',.8)}
    let water=[{x:700,w:250,surface:456},{x:1420,w:240,surface:456},{x:2240,w:220,surface:456}];const puddles=[{x:432,w:126},{x:1134,w:108},{x:1908,w:90}],flySpots=[{id:'fly-1',x:320,b:350,t:0},{id:'fly-2',x:1360,b:321,t:2},{id:'fly-3',x:2495,b:332,t:4},{id:'fly-4',x:3190,b:365,t:1}];
  const defaultWater=water.map(a=>({...a})),defaultFlySpots=flySpots.map(a=>({...a}));
  const defaultPuddles=puddles.map(a=>({...a}));
  const officialLevelData=JSON.parse(JSON.stringify(layoutData()));
  const playableLevelsKey='pvp-playable-levels',officialLevelKey='pvp-first-level-layout',forestDeletedKey='pvp-forest-level-deleted';
  let playableLevels={},officialLevelOverride=null,forestLevelDeleted=false,selectedGameLevelId='forest';
  let activeLevelTab='story',customLevelPage=0,storyLevelPage=0;
  function showCustomLevelPage(){const [create,...choices]=[...document.getElementById('custom-level-choices').children],perPage=(window.matchMedia('(max-width:500px)').matches?4:window.matchMedia('(max-width:650px)').matches?6:12)-1,total=Math.max(1,Math.ceil(choices.length/perPage));customLevelPage=Math.max(0,Math.min(customLevelPage,total-1));create?.classList.remove('hidden');choices.forEach((choice,index)=>choice.classList.toggle('hidden',Math.floor(index/perPage)!==customLevelPage));document.getElementById('level-custom-pager').classList.toggle('hidden',total<=1);document.getElementById('level-page-status').textContent=`PAGE ${customLevelPage+1} / ${total}`;document.getElementById('level-page-prev').disabled=customLevelPage===0;document.getElementById('level-page-next').disabled=customLevelPage===total-1}
  function showStoryLevelPage(){const forest=document.getElementById('level-forest'),choices=[...(forestLevelDeleted?[]:[forest]),...document.getElementById('published-level-choices').children],perPage=window.matchMedia('(max-width:500px)').matches?4:window.matchMedia('(max-width:650px)').matches?6:12,total=Math.max(1,Math.ceil(choices.length/perPage));storyLevelPage=Math.max(0,Math.min(storyLevelPage,total-1));choices.forEach((choice,index)=>choice.classList.toggle('hidden',Math.floor(index/perPage)!==storyLevelPage));document.getElementById('level-story-pager').classList.toggle('hidden',total<=1);document.getElementById('story-page-status').textContent='PAGE '+(storyLevelPage+1)+' / '+total;document.getElementById('story-page-prev').disabled=storyLevelPage===0;document.getElementById('story-page-next').disabled=storyLevelPage===total-1}
  function setLevelTab(tab){activeLevelTab=tab;for(const name of ['story','custom']){const button=document.getElementById('level-tab-'+name),panel=document.getElementById('level-'+name+'-panel'),active=name===tab;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));panel.classList.toggle('hidden',!active)}}
  const deletedKey='pvp-deleted-levels',personalDeletedKey='pvp-custom-deleted-levels';function deletedLevels(){try{return JSON.parse(localStorage.getItem(editorAccess==='developer'?deletedKey:personalDeletedKey)||'{}')||{}}catch(e){return{}}}function keepDeleted(type,id,level){const trash=deletedLevels();trash[type+':'+id]={type,id,level,deletedAt:Date.now()};localStorage.setItem(editorAccess==='developer'?deletedKey:personalDeletedKey,JSON.stringify(trash))}
  async function restoreDeleted(type){const trash=deletedLevels(),items=Object.values(trash).filter(item=>item.type===type);if(!items.length){say('No deleted levels to restore.',2);return}const item=items.sort((a,b)=>b.deletedAt-a.deletedAt)[0];if(type==='private'){devLevels[item.id]=item.level;persistDevLibrary()}else if(editorAccess==='developer'&&type==='playable'){playableLevels[item.id]=item.level;if(!await publishLevels()){delete playableLevels[item.id];return}}else if(editorAccess==='developer'&&type==='forest'){forestLevelDeleted=false;if(!await publishLevels()){forestLevelDeleted=true;return}}else return;delete trash[type+':'+item.id];localStorage.setItem(editorAccess==='developer'?deletedKey:personalDeletedKey,JSON.stringify(trash));say('Restored “'+(item.level.name||'The Wild Forest')+'”.',2.5)}
  function loadPlayableLevels(){const bundle=window.PVP_PUBLISHED_LEVELS||{};playableLevels=bundle.levels&&typeof bundle.levels==='object'&&!Array.isArray(bundle.levels)?JSON.parse(JSON.stringify(bundle.levels)):{};officialLevelOverride=bundle.forest&&Array.isArray(bundle.forest.platforms)?JSON.parse(JSON.stringify(bundle.forest)):null;forestLevelDeleted=bundle.forestDeleted===true;try{const legacy=JSON.parse(localStorage.getItem(playableLevelsKey)||'{}')||{};if(legacy&&typeof legacy==='object'&&!Array.isArray(legacy)){let migrated=false;for(const [id,level] of Object.entries(legacy))if(Array.isArray(level?.data?.platforms)&&(!playableLevels[id]||JSON.stringify(level.data)!==JSON.stringify(playableLevels[id].data))){const personalId=playableLevels[id]?'recovered-'+id:id;if(!personalLevels[personalId]&&!personalLevels['recovered-'+id]){personalLevels[personalId]={name:(level.name||'Recovered level')+(playableLevels[id]?' · recovered browser copy':''),data:level.data};migrated=true}}if(migrated)localStorage.setItem(personalLibraryKey,JSON.stringify(personalLevels))}const oldForest=JSON.parse(localStorage.getItem(officialLevelKey)||'null');if(oldForest&&Array.isArray(oldForest.platforms)&&Array.isArray(oldForest.grounds)&&JSON.stringify(oldForest)!==JSON.stringify(officialLevelOverride||officialLevelData)&&!personalLevels['recovered-forest']){personalLevels['recovered-forest']={name:'Recovered Forest Edit',data:oldForest};localStorage.setItem(personalLibraryKey,JSON.stringify(personalLevels))}customLevels=personalLevels;devLevels=editorAccess==='developer'?developerLevels:personalLevels;playableDrafts=JSON.parse(localStorage.getItem('pvp-playable-drafts')||'{}')||{}}catch(e){customLevels=personalLevels;playableDrafts={}}refreshPlayableLevelLists()}
  function savePlayableLevels(){refreshPlayableLevelLists()}
  function playableLevelData(id){return id==='forest'?(officialLevelOverride||officialLevelData):id?.startsWith('custom:')?(customLevels[id.slice(7)]?.data||officialLevelData):(playableLevels[id]?.data||officialLevelData)}
  function refreshPlayableLevelLists(){const forestChoice=document.getElementById('level-forest');if(forestChoice)forestChoice.classList.toggle('hidden',forestLevelDeleted);const story=document.getElementById('published-level-choices');if(story){story.innerHTML='';let number=forestLevelDeleted?1:2;for(const [id,level] of Object.entries(playableLevels)){const button=levelTile(level.name||'Untitled level',number++,'Published adventure');button.addEventListener('click',()=>{selectedGameLevelId=id;startSelectedLevel()});story.appendChild(button)}}document.getElementById('level-story-empty').classList.toggle('hidden',!forestLevelDeleted||!!Object.keys(playableLevels).length);const storyCount=document.querySelector('#level-story-panel .panel-progress');if(storyCount)storyCount.textContent=String((forestLevelDeleted?0:1)+Object.keys(playableLevels).length).padStart(2,'0')+' LEVELS';const builder=document.getElementById('editor-game-level-list');if(builder){builder.innerHTML='';if(!forestLevelDeleted){const option=document.createElement('option');option.value='forest';option.textContent='01 · The Wild Forest';builder.appendChild(option)}let number=forestLevelDeleted?1:2;for(const [id,level] of Object.entries(playableLevels)){const option=document.createElement('option');option.value=id;option.textContent=String(number++).padStart(2,'0')+' · '+(level.name||'Untitled level');builder.appendChild(option)}if(![...builder.options].some(option=>option.value===selectedGameLevelId))builder.value=builder.options[0]?.value||'';else builder.value=selectedGameLevelId}
    const menuLevels=document.getElementById('custom-level-choices');if(menuLevels){menuLevels.innerHTML='';const create=document.createElement('button');create.type='button';create.className='level-choice level-tile create-level-tile';create.setAttribute('aria-label','Create custom level');create.textContent='+';create.addEventListener('click',()=>openEditor('custom'));menuLevels.appendChild(create);let number=1;for(const [id,level] of Object.entries(customLevels)){const button=levelTile(level.name||'Untitled level',number++,'Saved on this device');button.addEventListener('click',()=>{selectedGameLevelId='custom:'+id;startSelectedLevel()});menuLevels.appendChild(button)}document.getElementById('custom-level-count').textContent=Object.keys(customLevels).length;document.getElementById('level-custom-empty').classList.toggle('hidden',!!menuLevels.children.length);showCustomLevelPage()}showStoryLevelPage();if(forestLevelDeleted&&!Object.keys(playableLevels).length&&activeLevelTab==='story')setLevelTab('custom')}
  function levelTile(name,number,caption){const button=document.createElement('button');button.type='button';button.className='level-choice level-tile custom-level-choice';button.innerHTML='<span class="tile-art custom-art" aria-hidden="true"><span class="tile-sun"></span><span class="tile-pines"></span><span class="tile-ground"></span></span><span class="tile-content"><span class="level-number"></span><b></b><small></small><span class="tile-play">PLAY LEVEL →</span></span>';button.querySelector('.level-number').textContent=String(number).padStart(2,'0');button.querySelector('b').textContent=name;button.querySelector('small').textContent=caption;return button}
  loadDevLibrary();
  loadPlayableLevels();
  lastLayoutSnapshot=JSON.stringify(layoutData());
  const spritePalettes={
    frog:{G:'#3e7137',g:'#7fc65c',l:'#bce78c',h:'#dcf2a3',w:'#f7f3dc',k:'#28392f',b:'#172a2b',p:'#dc7992'},
    fox:{O:'#8f4c2e',o:'#d6793e',l:'#eca559',c:'#f1d5ad',h:'#fff0ce',w:'#fff8e8',k:'#352b29',b:'#1c2426'},
    snake:{d:'#224c47',s:'#317d68',g:'#57a785',l:'#91d2a8',h:'#d5e7b5',w:'#f4e5a0',k:'#182d2c',p:'#d77473'},
    eagle:{d:'#302f2d',s:'#604632',g:'#8a5d3d',l:'#b78550',h:'#f2ead0',w:'#fffaf0',y:'#e8b64f',k:'#20282a'},
    wasp:{k:'#2b2a28',Y:'#aa712b',y:'#e9b43f',h:'#ffdc69',w:'#dcefe5',v:'#91b8b4',c:'#fff2cc'},
    bear:{d:'#362b29',s:'#624137',b:'#865a40',l:'#a9744c',h:'#c99969',c:'#dbc09a',w:'#f1e5c9',k:'#201f20'}
  };
  const wardrobeStorageKey='pvp-frog-wardrobe-v1';
  const frogSkins={
    moss:{name:'MOSS GREEN',outline:'#29483c',palette:{}},
    pond:{name:'POND BLUE',outline:'#214e5b',palette:{G:'#2b6879',g:'#55a9c5',l:'#a2dbea',h:'#dcf2ee'}},
    sunset:{name:'SUNSET CORAL',outline:'#613e48',palette:{G:'#8b5360',g:'#d88a77',l:'#f1bba2',h:'#ffe1bb'}},
    golden:{name:'GOLDEN LILY',outline:'#594b2f',palette:{G:'#88733e',g:'#d3b851',l:'#f2df87',h:'#fff2bd'}},
    lavender:{name:'MOON LAVENDER',outline:'#403c63',palette:{G:'#615982',g:'#9b8ed4',l:'#d2c1ee',h:'#efe6ff'}},
    black:{name:'MIDNIGHT BLACK',outline:'#080d13',palette:{G:'#171e25',g:'#252c35',l:'#515c67',h:'#89939a',k:'#0e151b',b:'#070c10'}},
    midnight:{name:'DEEP BLUE',outline:'#263650',palette:{G:'#31446e',g:'#425d9c',l:'#829ed5',h:'#cbdaf4'}},
    rose:{name:'WILD ROSE',outline:'#653f58',palette:{G:'#965679',g:'#cc79a0',l:'#edaec9',h:'#fbdce5'}},
    mint:{name:'RIVER MINT',outline:'#225956',palette:{G:'#34847b',g:'#59bdaa',l:'#a3e0c6',h:'#e0f3d6'}},
    ivory:{name:'IVORY',outline:'#5b5c4f',palette:{G:'#a9aa8c',g:'#e3dcbd',l:'#f3edda',h:'#fffaf0'}}
  };
  const frogHats={
    none:{name:'NO HAT',rows:[],colors:{}},
    top:{name:'TOP HAT',rows:['........kkkkkk..','........kbbbbk..','........kggggk..','......kkkkkkkkkk'],colors:{k:'#263532',b:'#384643',g:'#e5c86f'}},
    leaf:{name:'LEAF CROWN',rows:['...........l....','.........llgl...','........lggggl..','........kkkkkk..'],colors:{k:'#29533b',g:'#5ea966',l:'#b6de75'}},
    mushroom:{name:'MUSHROOM CAP',rows:['........rrrrr...','.......rwwrrr...','......rrrrrrrr..','.......kkkkkk...'],colors:{k:'#5e3d3c',r:'#d66f5e',w:'#fff0ce'}},
    crown:{name:'GOLD CROWN',rows:['.........y.y.y..','.........yyyyy..','.........ygggy..','........yyyyyyy.'],colors:{y:'#f3ca54',g:'#5dba9f'}},
    cap:{name:'TRAIL CAP',rows:['........cccccc..','.......cccccccc.','.......cwwwwwkc.','......kkkkkkkkkk'],colors:{k:'#405b43',c:'#6da16a',w:'#d5e6a4'}},
    baseball:{name:'BASEBALL CAP',rows:['........kkkkkk..','........krrrrk..','........krwwrk..','........kkkkkkkk'],colors:{k:'#663639',r:'#d36a5e',w:'#fff0d5'}}
  };
  const frogGlasses={
    none:{name:'NO GLASSES',rows:[],colors:{}},
    shades:{name:'SUNGLASSES',rows:['.........kkkkkk.','.........kddkdk.','.........kkkkkk.'],colors:{k:'#172a32',d:'#3d555e'}},
    round:{name:'ROUND SPECS',rows:['..........kkkk..','.........kwkwkk.','..........kkkk..'],colors:{k:'#765b3c',w:'#d6f1e8'}},
    monocle:{name:'MONOCLE',rows:['.........kkkk...','.........kwwk...','.........kkkk...'],colors:{k:'#d4a84e',w:'#dbf3e8'}}
  };
  for(const hat of Object.values(frogHats))if(hat.rows.some(row=>row.length!==16||[...row].some(pixel=>pixel!=='.'&&!hat.colors[pixel])))throw Error('Invalid frog hat sprite');
  for(const glasses of Object.values(frogGlasses))if(glasses.rows.some(row=>row.length!==16||[...row].some(pixel=>pixel!=='.'&&!glasses.colors[pixel])))throw Error('Invalid frog glasses sprite');
  const frogColorPalettes=Object.fromEntries(Object.entries(frogSkins).map(([id,skin])=>[id,{...spritePalettes.frog,...skin.palette}]));
  let frogLook={skin:'moss',hat:'none',glasses:'none'};
  try{const saved=JSON.parse(localStorage.getItem(wardrobeStorageKey)||'null');if(frogSkins[saved?.skin])frogLook.skin=saved.skin;if(frogHats[saved?.hat])frogLook.hat=saved.hat;if(frogGlasses[saved?.glasses])frogLook.glasses=saved.glasses}catch{}
  // Sprite rows share one origin; the eagle uses a wider 20-pixel wing span.
  const spritePixels={
    frog:[
      '................',
      '................',
      '................',
      '................',
      '.........Gww....',
      '.........Gwb....',
      '.........GGG....',
      '........gGGGgg..',
      '........ggggkkkg',
      '........gggggllg',
      '...GGGGGgggggg..',
      '..GGGGgggghggg..',
      '.GGGGGllllGG....',
      '.llllGGlllGGGG..',
      '.....GG.....GG..',
      '................'
    ],
    fox:[
      '................',
      '................',
      '................',
      '................',
      '...........O.O..',
      '...........OOO..',
      '...........OOO..',
      '..........oOwbo.',
      '.ooo......oOocck',
      'Oolooooooooolccc',
      'wwoooooOOOOooccc',
      'wwoooooOOOOoooo.',
      'Oooooccccccokk..',
      '....okkcckkokk..',
      '.....kk..kk.kk..',
      '.....kkk.kkkkkk.'
    ],
    snake:[
      '................',
      '...........dd...',
      '..........dggdd.',
      '.........dglgwd.',
      '.........dggkkdd',
      '.........dghggpd',
      '.........dggggdd',
      '...ddd..ddsggdd.',
      '..dgggddgggggd..',
      '.dgglgggllggd...',
      'dgggggggggggd...',
      'dggssggggssgd...',
      '.dssssddssssd...',
      '..dddd..dddd....',
      '................',
      '................'
    ],
    eagle:[
      '....................',
      '.....dd.............',
      '...ddssdd...........',
      '.ddssgggssdd........',
      'dssggllllggssdd.....',
      'dsggllllllggggssdd..',
      '.dsggllllgggggggssdd',
      '..dssgggggggghhhhwdy',
      '...dssggggggghwwkkyd',
      '..ddssggggggghhwwkyd',
      '.dssddddssgghhhhydd.',
      'dssdd...dssgghhdd...',
      '.dd.....dssggdd.....',
      '.........dssdd......',
      '.........dyyyd......',
      '.........y.y.y......'
    ],
    wasp:[
      '...........k....',
      '......vv...kk...',
      '.....vwwv.vwwv..',
      '....vwwwwvwwwwv.',
      '.....vvvv.vvvv..',
      '.........kYYYY..',
      '.......kkkyyYykk',
      '..kkkkyykkYyykc.',
      '.kYYykYykkyyYkk.',
      'kYYkkYyykkYYYYk.',
      '.kYYykYykkyyk...',
      '..kkkkyykkYk....',
      '.....k..k.kk....',
      '.....k..k..k....',
      '....kk..kk......',
      '................'
    ],
    bear:[
      '..ddd......ddd..',
      '.dsbbd....dbbsd.',
      '.dbbbddddddbbbd.',
      'dssssbbbbbbssssd',
      'dsbbbbbbbbbbbbsd',
      'dbbbbbbbbbbbbbbd',
      'dbbbbbhbbbbhbbbd',
      'dbbbbkwbbbbwkbbd',
      'dbbbbbbccccbbbbd',
      'dbbbbbcckkccbbbd',
      'dbbbbbbccccbbbbd',
      'dbbbbbbbbbbbbbbd',
      '.dbbbbsbbbbbbbd.',
      '.dssbbsssssbbbd.',
      '.dssdd.....ddssd',
      '.dddd.......dddd'
    ]
  };
  function makeSpriteFrame(id,edit){
    const grid=spritePixels[id].map(row=>[...row]),width=grid[0].length;
    const put=(x,y,pixel)=>{if(x>=0&&x<width&&y>=0&&y<16)grid[y][x]=pixel};
    const fill=(x,y,w,h,pixel)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,pixel)};
    const shift=(left,top,right,bottom,dx,dy)=>{const copy=[];for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)if(grid[y]?.[x]&&grid[y][x]!=='.')copy.push({x,y,pixel:grid[y][x]});fill(left,top,right-left+1,bottom-top+1,'.');for(const item of copy)put(item.x+dx,item.y+dy,item.pixel)};
    edit({put,fill,shift});return grid.map(row=>row.join(''));
  }
  function wallFrogFrame(phase){
    return makeSpriteFrame('frog',({fill,shift})=>{
      if(phase===2)shift(1,10,10,13,-1,-1);
      if(phase===3)shift(1,10,10,13,-2,-1);
      if(phase<2){
        fill(5,14,2,1,'.');fill(12,14,2,1,'.');
        fill(2+phase,13,4,1,'G');fill(2+phase,14,3,1,'g');
        fill(12,12-phase,3,1,'G');fill(13,13-phase,3,1,'l');
        fill(13,8-phase,2,1,'G');fill(14,9-phase,2,1,'l');
      }else{
        fill(0,14,16,2,'.');
        fill(0,9+phase,3+phase,2,'G');fill(0,11+phase,4,1,'g');
        fill(1,14,3,1,'l');fill(11,14-phase,3,2,'G');fill(13,14-phase,3,1,'l');
      }
    });
  }
  const spriteFrames={
    frog:{
      walkA:makeSpriteFrame('frog',({fill})=>{fill(5,14,2,1,'.');fill(12,14,2,1,'.');fill(2,14,4,1,'G');fill(13,14,3,1,'G');fill(2,15,3,1,'G');fill(14,15,2,1,'G')}),
      walkB:makeSpriteFrame('frog',({fill})=>{fill(5,14,2,1,'.');fill(12,14,2,1,'.');fill(7,14,3,1,'G');fill(10,14,3,1,'G');fill(8,15,2,1,'G');fill(10,15,3,1,'G')}),
      leap:makeSpriteFrame('frog',({fill})=>{fill(5,14,2,1,'.');fill(12,14,2,1,'.');fill(1,14,5,1,'G');fill(0,15,4,1,'G');fill(11,13,3,1,'G');fill(12,14,2,1,'G')}),
      wallSlideA:wallFrogFrame(0),
      wallSlideB:wallFrogFrame(1),
      wallHopA:wallFrogFrame(2),
      wallHopB:wallFrogFrame(3),
      charge:makeSpriteFrame('frog',({shift,fill})=>{shift(8,4,15,9,0,1);fill(2,14,4,1,'G');fill(11,14,5,1,'G');fill(10,10,3,1,'l')}),
      tongue:makeSpriteFrame('frog',({put,fill})=>{fill(13,8,3,1,'k');fill(13,9,3,1,'p');put(12,9,'k')})
    },
    fox:{
      walkA:makeSpriteFrame('fox',({fill,shift})=>{shift(0,8,3,12,0,-1);fill(0,14,16,2,'.');fill(4,14,3,1,'k');fill(3,15,3,1,'k');fill(12,14,3,1,'k');fill(13,15,3,1,'k')}),
      walkB:makeSpriteFrame('fox',({fill,shift})=>{shift(0,8,3,12,0,1);fill(0,14,16,2,'.');fill(6,14,3,1,'k');fill(7,15,3,1,'k');fill(10,14,3,1,'k');fill(9,15,3,1,'k')})
    },
    snake:{
      rise:makeSpriteFrame('snake',({shift,fill})=>{shift(9,1,15,7,0,-1);fill(10,7,3,2,'g');fill(11,5,2,1,'h')}),
      fall:makeSpriteFrame('snake',({shift,fill})=>{shift(9,1,15,7,0,1);fill(8,8,4,2,'s');fill(3,11,4,1,'l')})
    },
    eagle:{
      wingUp:makeSpriteFrame('eagle',({shift,fill})=>{shift(0,1,11,6,0,-1);fill(10,5,4,2,'s');fill(3,1,5,1,'l')}),
      wingDown:makeSpriteFrame('eagle',({shift,fill})=>{shift(0,1,11,6,0,2);fill(10,6,4,3,'g');fill(1,9,4,1,'s')})
    },
    bear:{
      windup:makeSpriteFrame('bear',({fill})=>{fill(0,4,3,3,'s');fill(1,3,2,2,'b');fill(13,4,3,3,'s');fill(13,3,2,2,'b');fill(7,9,2,1,'k')}),
      swipe:makeSpriteFrame('bear',({fill})=>{fill(0,7,4,4,'b');fill(0,8,2,3,'h');fill(13,7,3,4,'b');fill(14,8,2,3,'h');fill(7,9,2,2,'k')}),
      charge:makeSpriteFrame('bear',({shift,fill})=>{shift(1,0,14,5,0,1);fill(0,11,3,3,'s');fill(13,11,3,3,'s');fill(7,9,2,1,'k')}),
      roar:makeSpriteFrame('bear',({fill})=>{fill(0,3,4,4,'b');fill(12,3,4,4,'b');fill(6,9,4,3,'k');fill(7,9,2,1,'w')})
    }
  };
  const outlineTints={frog:'#29483c',fox:'#49362f',snake:'#174c58',eagle:'#283537',wasp:'#394344'};
  const outlineRadius={frog:1,fox:1,snake:1,eagle:1,wasp:1};
  for(const [id,rows] of Object.entries(spritePixels)){
    const width=id==='eagle'?20:16;
    if(rows.length!==16||rows.some(row=>row.length!==width||[...row].some(pixel=>pixel!=='.'&&!spritePalettes[id][pixel])))throw Error(`Invalid ${id} sprite`);
  }
  function traceOutline(rows,radius){
    const width=rows[0].length,height=rows.length,edge=Array.from({length:height+radius*2},()=>Array(width+radius*2).fill(false));
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rows[y][x]!=='.'){
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
        if(!dx&&!dy)continue;
        const xx=x+dx,yy=y+dy;
        if(xx<0||xx>=width||yy<0||yy>=height||rows[yy][xx]==='.')edge[yy+radius][xx+radius]=true;
      }
    }
    const runs=[];
    for(let y=0;y<edge.length;y++)for(let x=0;x<edge[y].length;){if(!edge[y][x]){x++;continue}let end=x+1;while(end<edge[y].length&&edge[y][end])end++;runs.push({x:x-radius,y:y-radius,w:end-x});x=end}
    return runs;
  }
  const spriteOutlines=Object.fromEntries(Object.keys(outlineTints).map(id=>[id,traceOutline(spritePixels[id],outlineRadius[id])]));
  const frameOutlines=Object.fromEntries(Object.entries(spriteFrames).filter(([id])=>outlineTints[id]).map(([id,poses])=>[id,Object.fromEntries(Object.entries(poses).map(([pose,rows])=>[pose,traceOutline(rows,outlineRadius[id])]))]));
  for(const [id,poses] of Object.entries(spriteFrames))for(const [pose,rows] of Object.entries(poses))if(rows.length!==16||rows.some(row=>row.length!==spritePixels[id][0].length||[...row].some(pixel=>pixel!=='.'&&!spritePalettes[id][pixel])))throw Error(`Invalid ${id} ${pose} frame`);
  const spriteCache=new Map();
  function sprite(id,x,y,s=2,flip=false,alpha=1,pose='idle',animate=true,target=ctx){
    const rows=spriteFrames[id]?.[pose]||spritePixels[id],colors=id==='frog'?frogColorPalettes[frogLook.skin]:spritePalettes[id];
    if(!rows)return;
    const width=rows[0].length,extra=spriteOutlines[id]?(id==='snake'?0:Math.max(1,Math.floor(s/2))):0;
    const wingLift=animate&&id==='wasp'&&Math.sin(time*35)>0?-1:0,variant=id==='frog'?`|${frogLook.skin}|${frogLook.hat}|${frogLook.glasses}`:'',key=`${id}|${pose}|${s}|${wingLift}${variant}`;
    let image=spriteCache.get(key);
    if(!image){
      image=document.createElement('canvas');image.width=width*s+extra*2;image.height=16*s+extra*2;
      const draw=image.getContext('2d');draw.imageSmoothingEnabled=false;
      if(spriteOutlines[id]){draw.fillStyle=id==='frog'?frogSkins[frogLook.skin].outline:outlineTints[id];const outline=frameOutlines[id]?.[pose]||spriteOutlines[id];for(const run of outline)draw.fillRect(run.x*s,run.y*s,run.w*s+extra*2,s+extra*2)}
      for(let py=0;py<16;py++){
        const row=rows[py];
        for(let px=0;px<width;){
          const pixel=row[px];let end=px+1;
          while(end<width&&row[end]===pixel)end++;
          if(pixel!=='.'){draw.fillStyle=colors[pixel];const lift=wingLift&&(pixel==='v'||pixel==='w')?-1:0;draw.fillRect(px*s+extra,(py+lift)*s+extra,(end-px)*s,s)}
          px=end;
        }
      }
      if(id==='frog')for(const [item,startY] of [[frogHats[frogLook.hat],0],[frogGlasses[frogLook.glasses],4]])for(let py=0;py<item.rows.length;py++)for(let px=0;px<16;px++){const pixel=item.rows[py][px];if(pixel!=='.'){draw.fillStyle=item.colors[pixel];draw.fillRect(px*s+extra,(py+startY)*s+extra,s,s)}}
      spriteCache.set(key,image);
    }
    target.save();target.globalAlpha=alpha;target.translate(Math.round(x),Math.round(y));
    if(flip){target.translate(width*s,0);target.scale(-1,1)}
    target.drawImage(image,-extra,-extra);target.restore();
  }
  const wardrobeCanvas=document.getElementById('wardrobe-canvas'),wardrobeCtx=wardrobeCanvas?.getContext?.('2d');
  function syncWardrobe(){
    if(!wardrobeUI)return;
    for(const button of wardrobeUI.querySelectorAll('[data-skin]'))button.setAttribute('aria-pressed',String(button.dataset.skin===frogLook.skin));
    for(const button of wardrobeUI.querySelectorAll('[data-hat]'))button.setAttribute('aria-pressed',String(button.dataset.hat===frogLook.hat));
    for(const button of wardrobeUI.querySelectorAll('[data-glasses]'))button.setAttribute('aria-pressed',String(button.dataset.glasses===frogLook.glasses));
    document.getElementById('wardrobe-look-name').textContent=`${frogSkins[frogLook.skin].name} · ${frogHats[frogLook.hat].name} · ${frogGlasses[frogLook.glasses].name}`;
  }
  function chooseFrogLook(kind,value){
    if(kind==='skin'&&frogSkins[value])frogLook.skin=value;
    else if(kind==='hat'&&frogHats[value])frogLook.hat=value;
    else if(kind==='glasses'&&frogGlasses[value])frogLook.glasses=value;
    else return;
    for(const key of spriteCache.keys())if(key.startsWith('frog|'))spriteCache.delete(key);
    try{localStorage.setItem(wardrobeStorageKey,JSON.stringify(frogLook))}catch{}
    syncWardrobe();
  }
  function openWardrobe(){if(!wardrobeUI)return;titleUI.classList.add('hidden');wardrobeUI.classList.remove('hidden');syncWardrobe();document.getElementById('wardrobe-back')?.focus?.()}
  function closeWardrobe(){if(!wardrobeUI)return;wardrobeUI.classList.add('hidden');titleUI.classList.remove('hidden');document.getElementById('title-customize')?.focus?.()}
  function drawWardrobePreview(){
    if(!wardrobeCtx||wardrobeUI.classList.contains('hidden'))return;
    const c=wardrobeCtx;c.imageSmoothingEnabled=false;
    c.fillStyle='#a8cec0';c.fillRect(0,0,256,256);
    c.fillStyle='#7bac87';c.fillRect(0,118,256,106);
    c.fillStyle='#5d9971';for(let i=0;i<7;i++){const x=i*43-12;c.fillRect(x,92+(i%3)*14,15,126)}
    c.fillStyle='#f3dda1';c.fillRect(180,26,38,38);
    c.fillStyle='#42765b';c.fillRect(0,206,256,50);
    c.fillStyle='#5d9a66';c.fillRect(0,203,256,8);
    c.fillStyle='#86b96d';for(let i=0;i<12;i++)c.fillRect(i*23,194+(i%3)*4,3,12);
    c.fillStyle='#314f44';c.fillRect(47,205,162,8);
    c.fillStyle='#d9cb8e';c.fillRect(55,210,146,16);
    c.fillStyle='#314f44';c.fillRect(62,226,132,4);
    sprite('frog',64,76+Math.round(Math.sin(time*3)*2),8,false,1,Math.floor(time*3)%2?'walkA':'idle',false,c);
    c.fillStyle='#b9d9ab';c.fillRect(0,234,256,22);
    c.fillStyle='#78a880';c.fillRect(0,234,256,3);
  }
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),box=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2;
  const bearCenter=()=>boss.y+boss.h/2;
  function say(t,n=2){msg=t;msgTime=n}
  function newPlayer(){return{type:'frog',x:90,y:408,w:29,h:31,vx:0,vy:0,face:1,grounded:false,health:3,maxHealth:3,hitsTaken:0,deathTimer:0,deathReason:'',inv:0,energy:100,staminaDelay:0,charge:0,charging:false,chargeBuffer:0,chargeReleaseBuffer:0,queuedCharge:0,jumpBuffer:0,coyote:0,fly:false,tongue:0,tongueSwitchHits:new Set(),stun:0,refillCd:0,grapple:null,grappleCooldown:0,grappleAngle:0,flipTimer:0,flipFrom:0,flipDir:1,airJumpReady:false,airDash:null,spinActive:false,spinPending:false,spinTime:0,dismountInputLock:false,wallDir:0,wallKey:null,wallJumpTime:0,wallRegrabTime:0,wallLeapPose:0,roofGrip:false}}
  function settleFoxSpawn(e){
    const left=e.x-e.w/2+2,right=e.x+e.w/2-2,top=e.y-e.h/2,bottom=e.y+e.h/2;
    const blocks=platforms.filter(a=>solidTerrain(a)&&right>a.x&&left<a.x+a.w&&!(a.kind==='ground'&&groundIsPit(a,left,right)));
    const overlap=blocks.filter(a=>bottom>a.y&&top<a.y+a.h).sort((a,b)=>Math.abs(a.y-bottom)-Math.abs(b.y-bottom))[0];
    if(overlap){e.y=overlap.y-e.h/2;e.vy=0}
    else if(e.y>H+e.h){const floor=blocks.filter(a=>a.y<H).sort((a,b)=>b.y-a.y)[0];if(floor){e.y=floor.y-e.h/2;e.vy=0}}
  }
  function newEnemies(){const fixed=useDefaultEnemies?[
    {type:'fox',x:405,y:419,w:34,h:29,start:365,range:105,dir:1,hp:2,stamina:100,rest:0,sprint:false},
    {type:'snake',x:827.5,y:463,w:32,h:28,home:827.5,surface:456,state:'idle',tell:0,cool:.7,vy:0,hp:2,jumpHeight:6},
    {type:'snake',x:1577,y:463,w:32,h:28,home:1577,surface:456,state:'idle',tell:0,cool:1.5,vy:0,hp:2,jumpHeight:6},
    {type:'snake',x:2373.5,y:463,w:32,h:28,home:2373.5,surface:456,state:'idle',tell:0,cool:2.1,vy:0,hp:2,jumpHeight:6},
    {type:'wasp',x:1930,y:222,w:30,h:30,home:1930,homeY:222,hp:2,fire:1.1},
    {type:'fox',x:2745,y:419,w:34,h:29,start:2730,range:105,dir:-1,hp:2,stamina:100,rest:0,sprint:false},
    {type:'wasp',x:2960,y:255,w:30,h:30,home:2960,homeY:255,hp:2,fire:1.4},
  ]:[];fixed.forEach((e,i)=>e.editorId=`base-${i}`);const list=fixed.concat(nests.map(makeEagle));for(let i=0;i<nests.length;i++)list[fixed.length+i].editorId=`nest-${i}`;
    for(const e of list){const saved=savedEnemyLayout.find(q=>q.id===e.editorId)||savedEnemyLayout.find(q=>!q.id&&q.type===e.type);if(saved&&e.type!=='eagle'){if(Number.isFinite(saved.x))e.x=saved.x;if(Number.isFinite(saved.y))e.y=saved.y;if(Number.isFinite(saved.homeY))e.homeY=saved.homeY;if(Number.isFinite(saved.start))e.start=saved.start;if(Number.isFinite(saved.home))e.home=saved.home;if(Number.isFinite(saved.surface))e.surface=saved.surface;if(saved.dir===1||saved.dir===-1)e.dir=saved.dir;if(e.type==='snake')e.jumpHeight=Number.isFinite(saved.jumpHeight)?saved.jumpHeight:6}}
    for(const s of savedEnemyLayout){if(!s||!String(s.id||'').startsWith('extra-')||removedEnemyIds.includes(s.id))continue;let e;if(s.type==='fox')e={type:'fox',x:s.x,y:s.y,w:34,h:29,start:Number.isFinite(s.start)?s.start:s.x,range:105,dir:s.dir===-1?-1:1,hp:2,stamina:100,rest:0,sprint:false};else if(s.type==='wasp')e={type:'wasp',x:s.x,y:s.y,w:30,h:30,home:Number.isFinite(s.home)?s.home:s.x,homeY:Number.isFinite(s.homeY)?s.homeY:s.y,dir:s.dir===-1?-1:1,hp:2,fire:1.4};else if(s.type==='snake')e={type:'snake',x:s.x,y:s.y,w:32,h:28,home:Number.isFinite(s.home)?s.home:s.x,surface:Number.isFinite(s.surface)?s.surface:456,dir:s.dir===-1?-1:1,state:'idle',tell:0,cool:1,vy:0,hp:2,jumpHeight:Number.isFinite(s.jumpHeight)?s.jumpHeight:6};if(e){e.editorId=s.id;list.push(e)}}for(const e of list){if(e.type==='fox')settleFoxSpawn(e);else if(e.type==='snake'){const pool=snakeWaterAt(e.x)||nearestSnakeWater(e.x);if(pool)alignSnakeToWater(e,pool,e.x)}}return list.filter(e=>!removedEnemyIds.includes(e.editorId)&&(e.type!=='snake'||!!snakeWaterAt(e.x)))}
    function placeOnSafeFloor(x=90){
      const initialFoot=p.y+p.h,step=TILE;let spawn=null;
      for(let ring=0;ring<=Math.ceil(worldW/step)&&!spawn;ring++){
        const offsets=ring===0?[0]:[ring*step,-ring*step];
        for(const offset of offsets){
          const at=clamp(x+offset,p.w/2,worldW-p.w/2),left=at-p.w/2,right=at+p.w/2;
          const candidates=platforms.filter(a=>a.kind!=='waterBlock'&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.w)&&a.w>0&&right>a.x&&left<a.x+a.w&&a.y>=initialFoot-8&&a.y<H).sort((a,b)=>b.y-a.y);
          const floor=candidates.find(a=>{
            const wetBlock=platforms.some(q=>q.kind==='waterBlock'&&right>q.x&&left<q.x+q.w&&a.y>q.y+TILE/2&&a.y-p.h<q.y+q.h);
            const wetZone=water.some(q=>at>q.x+8&&at<q.x+q.w-8&&a.y>q.surface+2);
            return !wetBlock&&!wetZone;
          });
          if(floor){spawn={x:at,floor};break}
        }
      }
      if(!spawn){
        const ground=platforms.filter(a=>a.kind==='ground'&&a.w>=p.w+2&&a.y<H).sort((a,b)=>Math.abs(a.x+a.w/2-x)-Math.abs(b.x+b.w/2-x))[0];
        if(ground){const at=clamp(x,ground.x+p.w/2,ground.x+ground.w-p.w/2);spawn={x:at,floor:ground}}
        else{const at=clamp(x,p.w/2,worldW-p.w/2),floor={x:at-350,y:440,w:700,h:120,kind:'ground',spawnFloor:true};platforms.push(floor);spawn={x:at,floor}}
      }
      p.x=spawn.x;p.y=spawn.floor.y-p.h-8;p.vx=0;p.vy=0;p.grounded=false;
    }    function reset(){resetCircuits();p=newPlayer();placeOnSafeFloor(90);enemies=newEnemies();shots=[];friendly=[];particles=[];time=0;cam=0;camY=0;checkpoints=checkpointSpots.map(spot=>({...spot,active:false}));checkpoint=null;
    flies=flySpots.map(f=>({...f,spotId:f.id,y:f.b}));
    boss={x:savedBossSpot?.x??3550,y:savedBossSpot?.y??352,w:76,h:88,hp:8,max:8,mode:'idle',timer:1.25,cycle:0,face:savedBossSpot?.face??-1,vx:0,flash:0,active:false,dead:!bossEnabled};
    started=true;paused=false;ended=false;editorMode=false;editorUI.classList.add('hidden');editorToggle.classList.add('hidden');gameShell.classList.remove('editing');titleUI.classList.add('hidden');levelUI.classList.add('hidden');pauseUI.classList.add('hidden');endUI.classList.add('hidden');say('Find a flower checkpoint. The bear waits beyond the last ridge.',4)}
  function startSelectedLevel(){customEditorTestActive=false;activeDevLevelId=null;activePlayableDraftId=null;editingPrivateDraft=false;applyLayoutData(playableLevelData(selectedGameLevelId));reset()}
  function selectedPersonalLevel(){if(!selectedGameLevelId?.startsWith('custom:'))return null;const id=selectedGameLevelId.slice(7);return Object.prototype.hasOwnProperty.call(personalLevels,id)&&Array.isArray(personalLevels[id]?.data?.platforms)&&Array.isArray(personalLevels[id]?.data?.grounds)?{id,level:personalLevels[id]}:null}
  function editPausedCustomLevel(){if(!started||ended||!paused||pauseUI.classList.contains('hidden'))return;if(customEditorTestActive&&editorAccess==='custom'){devLevels=personalLevels;toggleEditor(true);document.getElementById('editor-status').textContent=activeDevLevelId&&devLevels[activeDevLevelId]?'Editing “'+devLevels[activeDevLevelId].name+'” · changes save to your custom level in this browser':'Editing your unsaved custom draft · choose SAVE FILE to add it to Custom Levels';return}const selected=selectedPersonalLevel();if(!selected)return;editorAccess='custom';devLevels=personalLevels;activateDevLevel(selected.id,selected.level.data);toggleEditor(true);document.getElementById('editor-status').textContent='Editing “'+selected.level.name+'” · changes save to your custom level in this browser'}
  document.getElementById('story-page-prev').onclick=()=>{storyLevelPage--;showStoryLevelPage()};document.getElementById('story-page-next').onclick=()=>{storyLevelPage++;showStoryLevelPage()};document.getElementById('level-page-prev').onclick=()=>{customLevelPage--;showCustomLevelPage()};
  document.getElementById('level-page-next').onclick=()=>{customLevelPage++;showCustomLevelPage()};
  window.addEventListener('resize',()=>{showCustomLevelPage();showStoryLevelPage()});
  document.getElementById('title-customize')?.addEventListener('click',openWardrobe);
  document.getElementById('wardrobe-back')?.addEventListener('click',closeWardrobe);
  document.getElementById('wardrobe-done')?.addEventListener('click',closeWardrobe);
  for(const button of wardrobeUI?.querySelectorAll('[data-skin]')||[])button.addEventListener('click',()=>chooseFrogLook('skin',button.dataset.skin));
  for(const button of wardrobeUI?.querySelectorAll('[data-hat]')||[])button.addEventListener('click',()=>chooseFrogLook('hat',button.dataset.hat));
  for(const button of wardrobeUI?.querySelectorAll('[data-glasses]')||[])button.addEventListener('click',()=>chooseFrogLook('glasses',button.dataset.glasses));
  window.addEventListener('keydown',e=>{if(wardrobeUI&&!wardrobeUI.classList.contains('hidden')){if(e.key==='Escape'){closeWardrobe();e.preventDefault()}e.stopImmediatePropagation()}},true);
  syncWardrobe();
  document.getElementById('title-play').onclick=()=>{titleUI.classList.add('hidden');levelUI.classList.remove('hidden');setLevelTab(forestLevelDeleted?'custom':'story')};for(const tab of ['story','custom'])document.getElementById('level-tab-'+tab).onclick=()=>setLevelTab(tab);document.getElementById('level-forest').onclick=()=>{selectedGameLevelId='forest';startSelectedLevel()};document.getElementById('level-back').onclick=()=>{levelUI.classList.add('hidden');titleUI.classList.remove('hidden')};document.getElementById('resume-button').onclick=()=>{paused=false;pauseUI.classList.add('hidden')};document.getElementById('pause-retry-button').onclick=reset;document.getElementById('pause-edit-custom-button').onclick=editPausedCustomLevel;document.getElementById('menu-button').onclick=()=>{started=false;paused=false;editorMode=false;editorToggle.classList.add('hidden');gameShell.classList.remove('editing');titleUI.classList.remove('hidden');pauseUI.classList.add('hidden');editorUI.classList.add('hidden')};document.getElementById('retry-button').onclick=reset;document.getElementById('end-menu-button').onclick=()=>{started=false;ended=false;paused=false;editorMode=false;editorToggle.classList.add('hidden');gameShell.classList.remove('editing');editorUI.classList.add('hidden');pauseUI.classList.add('hidden');levelUI.classList.add('hidden');titleUI.classList.remove('hidden');endUI.classList.add('hidden')};
  function keyname(e){return e.code==='Space'?'Space':e.code}
  window.addEventListener('keydown',e=>{if(e.target instanceof HTMLElement&&e.target.matches('input,textarea,select,[contenteditable="true"]'))return;let k=keyname(e);if(e.ctrlKey&&!e.repeat&&((e.shiftKey&&!e.altKey&&k==='KeyE')||(e.altKey&&!e.shiftKey&&k==='KeyL'))){e.preventDefault();showBuilderLogin();return}if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))e.preventDefault();if(editorMode&&k==='Escape'){toggleEditor(false);return}if(editorMode&&k==='Delete'){deleteSelected();return}if(editorMode&&e.ctrlKey&&k==='KeyZ'){e.preventDefault();historyStep(!e.shiftKey);return}if(editorMode&&e.ctrlKey&&k==='KeyY'){e.preventDefault();historyStep(false);return}if(editorMode&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){if(k==='ArrowLeft'||k==='ArrowRight')cam=clamp(cam+(k==='ArrowRight'?TILE*6:-TILE*6),0,maxCameraX());else camY=clamp(camY+(k==='ArrowDown'?TILE*6:-TILE*6),-worldRise,0);return}if(editorMode)return;if(!keys.has(k))pressed.add(k);keys.add(k);if(started&&!e.repeat){if(k==='KeyW'){if(e.shiftKey||down('ShiftLeft','ShiftRight'))startCharge();else normalJump()}else if((k==='ShiftLeft'||k==='ShiftRight')&&down('KeyW')&&p?.jumpBuffer>0)startCharge()}if(!started){if(k==='Enter'){if(!titleUI.classList.contains('hidden'))document.getElementById('title-play').click();else if(!levelUI.classList.contains('hidden')){if(activeLevelTab==='story')document.querySelector('#level-story-panel .level-choice:not(.hidden)')?.click();else document.querySelector('#level-custom-panel .level-choice:not(.hidden)')?.click()}}}else if(k==='KeyP'&&!e.repeat&&started&&!ended){paused=!paused;pauseUI.classList.toggle('hidden',!paused);if(paused)syncPauseUI()}else if(ended&&k==='Enter')reset()});
  window.addEventListener('keyup',e=>{let k=keyname(e);keys.delete(k);released.add(k);if(k==='KeyW'&&p)p.airDash=null;if(k==='KeyW'||k==='ShiftLeft'||k==='ShiftRight')launchJump()});window.addEventListener('blur',()=>{keys.clear();pressed.clear();released.clear();if(p){p.airDash=null;p.charging=false;p.charge=p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=p.jumpBuffer=0}});
  const touchMap={left:'KeyA',right:'KeyD',charge:'TouchCharge',jump:'KeyW'};
  document.querySelectorAll('.mobile-controls button').forEach(b=>{const a=b.dataset.action,code=()=>a==='attack'?'Space':touchMap[a];const dn=e=>{e.preventDefault();let k=code();if(!keys.has(k))pressed.add(k);keys.add(k);if(k==='KeyW')normalJump();else if(k==='TouchCharge')startCharge()},up=e=>{e.preventDefault();let k=code();keys.delete(k);released.add(k);if(k==='KeyW'&&p)p.airDash=null;if(k==='TouchCharge')launchJump()};b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up)});
  const down=(...ks)=>ks.some(k=>keys.has(k)), just=(...ks)=>ks.some(k=>pressed.has(k)), up=(...ks)=>ks.some(k=>released.has(k));

  function makeEagle(n,i){return{type:'eagle',editorId:`nest-${i}`,x:n.x,y:n.y-15,w:38,h:30,home:n.x,homeY:n.y-15,nestIndex:i,phase:i*1.4,hp:2,swoop:0,cool:6.8,dir:n.dir===-1?-1:1}}
  function syncEagles(){if(!started)return;enemies=enemies.filter(e=>e.type!=='eagle').concat(nests.map(makeEagle))}
  function toggleEditor(force){if(!started||ended)return;const opening=force===true||(!force&&!editorMode);if(opening){const chosenData=activeDevLevelId&&devLevels[activeDevLevelId]?devLevels[activeDevLevelId].data:workingDraftData||newPlayableLevelData();activePlayableDraftId=editorAccess==='developer'&&activePlayableDraftId?activePlayableDraftId:null;applyLayoutData(JSON.parse(JSON.stringify(chosenData)));lastLayoutSnapshot=JSON.stringify(layoutData());undoStack=[];redoStack=[]}editorMode=force??!editorMode;if(!editorMode)customEditorTestActive=editorAccess==='custom';paused=false;pauseUI.classList.add('hidden');dragItem=null;selectedItem=null;syncSnakeJumpEditor();syncCircuitEditor();keys.clear();pressed.clear();released.clear();editorUI.classList.toggle('hidden',!editorMode);gameShell.classList.toggle('editing',editorMode);gameShell.classList.toggle('custom-editing',editorMode&&editorAccess==='custom');document.getElementById('editor-mode-caption').textContent=editorAccess==='developer'?'PUBLISH MODE · FULL ACCESS':'CUSTOM LEVEL · THIS DEVICE';if(editorMode){refreshDevLevelList();document.getElementById('editor-status').textContent=editorAccess==='developer'?'Developer level editor':'Your custom levels are saved in this browser'}else{linkingDoor=null;saveLayout()}}
  editorToggle.addEventListener('click',()=>toggleEditor());document.getElementById('editor-close').addEventListener('click',()=>toggleEditor(false));
  const editorPanel=document.getElementById('editor-ui'),editorHead=editorPanel.querySelector('.editor-head'),collapseButton=document.getElementById('editor-collapse');
  collapseButton.addEventListener('click',()=>{editorCollapsed=!editorCollapsed;editorPanel.classList.toggle('minimized',editorCollapsed);collapseButton.textContent=editorCollapsed?'⌄':'⌃';collapseButton.setAttribute('aria-expanded',String(!editorCollapsed));collapseButton.setAttribute('aria-label',editorCollapsed?'Expand level builder':'Minimize level builder')});
  let panelDrag=null;editorHead.addEventListener('pointerdown',ev=>{if(ev.button!==0||ev.target.closest('button'))return;const r=editorPanel.getBoundingClientRect(),host=gameShell.getBoundingClientRect();panelDrag={x:ev.clientX-r.left,y:ev.clientY-r.top,host};editorHead.setPointerCapture(ev.pointerId);ev.preventDefault()});editorHead.addEventListener('pointermove',ev=>{if(!panelDrag)return;const r=panelDrag.host,maxX=gameShell.clientWidth-editorPanel.offsetWidth,maxY=gameShell.clientHeight-editorPanel.offsetHeight;editorPanel.style.left=`${clamp(ev.clientX-r.left-panelDrag.x,0,maxX)}px`;editorPanel.style.top=`${clamp(ev.clientY-r.top-panelDrag.y,0,maxY)}px`;editorPanel.style.right='auto'});const endPanelDrag=()=>{panelDrag=null};editorHead.addEventListener('pointerup',endPanelDrag);editorHead.addEventListener('pointercancel',endPanelDrag);
  document.querySelectorAll('.editor-tools [data-tool]').forEach(b=>b.addEventListener('click',()=>{chooseEditorTool(b.dataset.tool);selectedItem=null;syncSnakeJumpEditor();syncCircuitEditor()}));
  document.getElementById('editor-undo').addEventListener('click',()=>historyStep(true));document.getElementById('editor-redo').addEventListener('click',()=>historyStep(false));
  function activateDevLevel(id,data){activeDevLevelId=id||null;activePlayableDraftId=null;editingPrivateDraft=!id;if(!id)workingDraftData=JSON.parse(JSON.stringify(data));undoStack=[];redoStack=[];applyLayoutData(JSON.parse(JSON.stringify(data)));lastLayoutSnapshot=JSON.stringify(layoutData());refreshDevLevelList();document.getElementById('editor-status').textContent=id?`Editing “${devLevels[id].name}” · changes save locally`:'Unsaved draft · use SAVE to create a developer level file';selectedItem=null;syncSnakeJumpEditor();syncCircuitEditor();dragItem=null}
  function extendFullGround(data,oldWidth,newWidth){const grounds=Array.isArray(data.grounds)?data.grounds.filter(a=>a.kind==='ground'&&!a.custom):[];if(grounds.length===1&&grounds[0].x===0&&Math.abs(grounds[0].y-440)<=TILE&&grounds[0].w>=oldWidth-TILE)grounds[0].w=newWidth}
  function syncAppearanceInputs(){const background=document.getElementById('editor-background-theme'),ground=document.getElementById('editor-ground-material');if(background)background.value=backgroundTheme;if(ground)ground.value=groundMaterial}
  function saveAppearance(){saveLayout();document.getElementById('editor-status').textContent='Appearance saved in the current draft.';say('Appearance saved in the current draft.',2)}
  for(const id of ['editor-background-theme','editor-ground-material'])document.getElementById(id).addEventListener('change',()=>{const background=document.getElementById('editor-background-theme').value,ground=document.getElementById('editor-ground-material').value;if(!BACKGROUND_THEMES.has(background)||!GROUND_MATERIALS.has(ground))return;backgroundTheme=background;groundMaterial=ground;saveAppearance()});
  function syncLevelSizeInputs(){const width=document.getElementById('editor-width-blocks'),up=document.getElementById('editor-up-blocks');if(width)width.value=Math.round(worldW/TILE);if(up)up.value=Math.round(worldRise/TILE);const summary=document.getElementById('editor-size-summary');if(summary)summary.textContent='LENGTH '+Math.round(worldW/TILE)+' BLOCKS ('+worldW.toLocaleString()+' px) · HEIGHT '+Math.round(worldRise/TILE)+' BLOCKS'}
  document.getElementById('editor-apply-size').addEventListener('click',()=>{const widthInput=document.getElementById('editor-width-blocks'),upInput=document.getElementById('editor-up-blocks'),width=Number(widthInput.value),up=Number(upInput.value);if(!Number.isInteger(width)||width<Math.ceil(W/TILE)||width>1000||!Number.isInteger(up)||up<0||up>200){const error='Minimum length is 54 blocks (one screen). Height is 0–200 blocks.';document.getElementById('editor-status').textContent=error;say(error,3);return}const oldWidth=worldW,oldRise=worldRise,newWidth=width*TILE;const fullGround=platforms.filter(a=>a.kind==='ground'&&!a.custom);if(fullGround.length===1&&fullGround[0].x===0&&fullGround[0].w>=oldWidth-TILE&&Math.abs(fullGround[0].y-440)<=TILE)fullGround[0].w=newWidth;worldW=newWidth;worldRise=up*TILE;cam=newWidth!==oldWidth?maxCameraX():clamp(cam,0,maxCameraX());camY=worldRise!==oldRise&&newWidth===oldWidth?-worldRise:clamp(camY,-worldRise,0);syncLevelSizeInputs();syncSnakeJumpEditor();saveLayout();const destination='Level size saved in the current draft.';document.getElementById('editor-status').textContent=destination;say(destination,3)});
  function blankDevLevel(){return{version:2,worldW:4000,worldRise:0,platforms:[],grounds:[{x:0,y:440,w:700,h:120,kind:'ground'}],puddles:[],checkpoint:null,refill:null,nests:[],enemies:[],removedEnemies:[],boss:null,bossEnabled:false,nextNestId:1,nextActorId:1}}
  function savePrivateFile(){saveLayout();if(activeDevLevelId&&devLevels[activeDevLevelId]){devLevels[activeDevLevelId].data=layoutData();persistDevLibrary();say('Saved “'+devLevels[activeDevLevelId].name+'”.',2);return}const name=prompt('Name this '+(editorAccess==='developer'?'private':'custom')+' level:','My Forest Level');if(!name||!name.trim())return;const id='file-'+Date.now()+'-'+Math.floor(Math.random()*10000);devLevels[id]={name:name.trim(),data:layoutData()};activeDevLevelId=id;editingPrivateDraft=false;persistDevLibrary();document.getElementById('editor-status').textContent='Editing “'+devLevels[id].name+'” · changes auto-save';say('Created “'+devLevels[id].name+'”.',2)}
  function loadPlayableToCanvas(){if(editorAccess!=='developer')return;const id=document.getElementById('editor-game-level-list').value;if(!id){say('Create a new playable level first.',2);return}selectedGameLevelId=id;const name=id==='forest'?'The Wild Forest':playableLevels[id]?.name||'playable level',draft=playableDrafts[id]?.data;activateDevLevel(null,draft&&Array.isArray(draft.platforms)&&Array.isArray(draft.grounds)?draft:playableLevelData(id));activePlayableDraftId=id;editingPrivateDraft=false;document.getElementById('editor-status').textContent=draft?`Recovered draft of “${name}” · choose UPDATE SELECTED to publish`:`Editing draft of “${name}” · choose UPDATE SELECTED to publish`;say(draft?`Recovered your saved draft of ${name}.`:`Loaded ${name} to the canvas.`,2)}
  async function updatePlayableLevel(){if(editorAccess!=='developer')return;const id=document.getElementById('editor-game-level-list').value,name=id==='forest'?'The Wild Forest':playableLevels[id]?.name;if(!id||!name||!confirm('Publish current canvas over “'+name+'”?'))return;const data=layoutData(),old=id==='forest'?officialLevelOverride:playableLevels[id]?.data;if(id==='forest')officialLevelOverride=data;else playableLevels[id].data=data;if(await publishLevels()){delete playableDrafts[id];localStorage.setItem('pvp-playable-drafts',JSON.stringify(playableDrafts));activePlayableDraftId=id;selectedGameLevelId=id;say('Published “'+name+'”.',2)}else if(id==='forest')officialLevelOverride=old;else playableLevels[id].data=old}
  function newPlayableLevelData(){return{version:3,worldW:4000,worldRise:0,backgroundTheme:'forest',groundMaterial:'grass',platforms:[],grounds:[{x:0,y:440,w:4000,h:120,kind:'ground'}],puddles:[],water:[],flies:[],checkpoint:null,refill:null,nests:[],enemies:[],removedEnemies:[],boss:null,bossEnabled:false,useDefaultEnemies:false,nextNestId:1,nextActorId:1,nextFlyId:1}}
  async function addPlayableLevel(){if(editorAccess!=='developer')return;let index=1,names=new Set(Object.values(playableLevels).map(level=>(level.name||'').toLowerCase()));while(names.has('new level '+index))index++;const name='New Level '+index,id='play-'+Date.now()+'-'+Math.floor(Math.random()*10000),data=newPlayableLevelData();playableLevels[id]={name,data};if(!(await publishLevels())){delete playableLevels[id];return}selectedGameLevelId=id;activateDevLevel(null,data);activePlayableDraftId=id;document.querySelector('[data-editor-tab="levels"]').click();say(name+' published. Edit it, then choose UPDATE SELECTED.',3)}
  document.querySelectorAll('[data-editor-tab]').forEach(button=>button.addEventListener('click',()=>{const target=button.dataset.editorTab;if(editorAccess!=='developer'&&target==='levels')return;document.querySelectorAll('[data-editor-tab]').forEach(tab=>tab.classList.toggle('active',tab===button));document.getElementById('editor-files-panel').classList.toggle('hidden',target!=='files');document.getElementById('editor-levels-panel').classList.toggle('hidden',target!=='levels');if(target==='levels'&&activeDevLevelId){saveLayout();activeDevLevelId=null;editingPrivateDraft=true;refreshDevLevelList();document.getElementById('editor-status').textContent='Canvas is a draft for playable levels. Private files are unchanged.'}}));
  document.getElementById('editor-level-list').addEventListener('change',ev=>{const id=ev.target.value;if(!id||id==='__draft__'){activateDevLevel(null,workingDraftData||officialLevelData);return}if(devLevels[id])activateDevLevel(id,devLevels[id].data)});
  document.getElementById('editor-save-help').addEventListener('click',ev=>{const guide=document.getElementById('editor-save-guide'),opening=guide.classList.contains('hidden');guide.classList.toggle('hidden',!opening);ev.currentTarget.setAttribute('aria-expanded',String(opening));ev.currentTarget.textContent=opening?'HIDE GUIDE':'SAVE GUIDE'});
  document.getElementById('editor-new-level').addEventListener('click',()=>activateDevLevel(null,blankDevLevel()));
  document.getElementById('editor-save-level').addEventListener('click',savePrivateFile);
  document.getElementById('editor-backup-levels').addEventListener('click',()=>{try{saveLayout();const keys=[personalLibraryKey,personalDraftKey,personalDeletedKey,devLibraryKey,playableLevelsKey,officialLevelKey,forestDeletedKey,deletedKey,'pvp-playable-drafts','pvp-working-draft','pvp-level-layout'],storage={};for(const key of keys){const value=localStorage.getItem(key);if(value!==null)storage[key]=value}const blob=new Blob([JSON.stringify({format:'prey-vs-predators-library',version:2,savedAt:new Date().toISOString(),published:{version:1,forest:officialLevelOverride,forestDeleted:forestLevelDeleted,levels:playableLevels},storage},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='prey-vs-predators-all-levels.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('All levels and drafts backed up to a JSON file.',2.5)}catch(e){say('Level backup could not be downloaded in this browser.',2.5)}});
  document.getElementById('editor-load-game-level').addEventListener('click',loadPlayableToCanvas);
  document.getElementById('editor-update-game-level').addEventListener('click',updatePlayableLevel);
  document.getElementById('editor-add-game-level').addEventListener('click',addPlayableLevel);document.getElementById('editor-delete-game-level').addEventListener('click',async()=>{if(editorAccess!=='developer')return;const id=document.getElementById('editor-game-level-list').value;if(!id)return;const name=id==='forest'?'The Wild Forest':playableLevels[id]?.name||'Untitled level';if(!confirm('Delete published level “'+name+'”?'))return;const old=id==='forest'?officialLevelOverride:playableLevels[id];if(id==='forest')forestLevelDeleted=true;else delete playableLevels[id];if(await publishLevels()){keepDeleted(id==='forest'?'forest':'playable',id,id==='forest'?{name,data:old||officialLevelData}:old);selectedGameLevelId='forest';say('Published level deleted.',2)}else{if(id==='forest')forestLevelDeleted=false;else playableLevels[id]=old}});
  const levelNameInput=document.getElementById('editor-level-name');
  document.getElementById('editor-game-level-list').addEventListener('change',ev=>{selectedGameLevelId=ev.target.value;if(levelNameInput)levelNameInput.value=ev.target.value==='forest'?'':playableLevels[ev.target.value]?.name||''});
  document.getElementById('editor-rename-game-level').addEventListener('click',async()=>{if(editorAccess!=='developer')return;const id=document.getElementById('editor-game-level-list').value;if(!id||id==='forest'||!playableLevels[id])return;const name=(levelNameInput?.value||'').trim();if(!name)return;const old=playableLevels[id].name;playableLevels[id].name=name;if(await publishLevels())say('Published name “'+name+'”.',2);else playableLevels[id].name=old});
  document.getElementById('editor-delete-level').addEventListener('click',()=>{if(!activeDevLevelId||!devLevels[activeDevLevelId]){say('Choose a saved developer level to delete.',1.7);return}const name=devLevels[activeDevLevelId].name;if(!confirm(`Move the developer level “${name}” to deleted levels?`))return;keepDeleted('private',activeDevLevelId,devLevels[activeDevLevelId]);delete devLevels[activeDevLevelId];persistDevLibrary();activateDevLevel(null,officialLevelData);say('Developer level deleted. The official forest is unchanged.',2)});
  document.getElementById('editor-restore-deleted').addEventListener('click',()=>{if(editorAccess!=='developer')return;const recent=Object.values(deletedLevels()).filter(item=>item.type==='playable'||item.type==='forest').sort((a,b)=>b.deletedAt-a.deletedAt)[0];restoreDeleted(recent?.type||'playable')});document.getElementById('editor-restore-deleted-private').addEventListener('click',()=>restoreDeleted('private'));
  document.getElementById('editor-export').addEventListener('click',()=>{saveLayout();const data=JSON.stringify(layoutData()),blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='prey-vs-predators-level.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Level JSON exported.',2)});document.getElementById('editor-import').addEventListener('click',()=>document.getElementById('editor-file').click());document.getElementById('editor-file').addEventListener('change',async ev=>{const f=ev.target.files[0];if(!f)return;const previous=layoutData(),previousId=activeDevLevelId,previousDraftId=activePlayableDraftId;let applying=false;try{if(f.size>2_000_000)throw Error('Level file is too large');const raw=await f.text();if(raw.length>2_000_000)throw Error('Level file is too large');const data=JSON.parse(raw);if(!Array.isArray(data.platforms)||!Array.isArray(data.grounds))throw Error('Invalid level file');applying=true;activateDevLevel(null,data);say('Imported as an unsaved draft. Save to add it to your local library.',2.5)}catch(e){if(applying)try{activateDevLevel(previousId,previous);activePlayableDraftId=previousDraftId}catch{}say('That level file could not be loaded; your current canvas was kept.',2.5)}finally{ev.target.value=''}});
  document.getElementById('editor-empty').addEventListener('click',()=>{platforms.splice(0,platforms.length,...platforms.filter(a=>a.kind==='ground'&&!a.custom));puddles.splice(0);water.splice(0);flySpots.splice(0);flies=[];useDefaultEnemies=false;checkpointSpots=[];checkpoints=[];checkpoint=null;circuitStates={};refillSpot=null;nests=[];removedEnemyIds=enemies.filter(e=>e.editorId).map(e=>e.editorId);enemies=enemies.filter(e=>e.type!=='eagle'&&!e.editorId);savedEnemyLayout=[];savedBossSpot=null;bossEnabled=false;if(boss){boss.x=3550;boss.y=352;boss.dead=true;boss.hp=boss.max;boss.active=false}selectedItem=null;saveLayout();say('Map cleared. Ground strips remain as a starting canvas.',2.5)});
  document.getElementById('editor-reset').addEventListener('click',()=>{activateDevLevel(null,officialLevelData);say('Loaded a fresh forest into this unsaved draft.',2.5)});
  let offlineOwnerAuthenticated=false,offlinePublishedHandle=null;
  async function publishLevels(){if(editorAccess!=='developer')return false;try{const bundle={version:1,forest:officialLevelOverride,forestDeleted:forestLevelDeleted,levels:playableLevels};if(window.location?.protocol==='file:'){
      if(!offlineOwnerAuthenticated)throw Error('Enter your level builder code again.');
      if(!offlinePublishedHandle){
        if(typeof window.showOpenFilePicker!=='function')throw Error('This browser cannot save the bundled level file. Use Edge or Chrome.');
        const handles=await window.showOpenFilePicker({multiple:false,types:[{description:'Game levels JavaScript',accept:{'text/javascript':['.js']}}]});
        const selected=handles?.[0];
        if(selected?.name!=='published-levels.js')throw Error('Choose published-levels.js inside the Prey Vs Predators folder.');
        offlinePublishedHandle=selected;
      }
      const original=await (await offlinePublishedHandle.getFile()).text();
      if(!/^\s*window\.PVP_PUBLISHED_LEVELS\s*=/.test(original))throw Error('Selected file is not the game’s published-levels.js.');
      const replacement='window.PVP_PUBLISHED_LEVELS='+JSON.stringify(bundle)+';\n';
      const writable=await offlinePublishedHandle.createWritable();
      try{await writable.write(replacement);await writable.close()}catch(error){await writable.abort?.();throw error}
      window.PVP_PUBLISHED_LEVELS=JSON.parse(JSON.stringify(bundle));
    }else{
      const response=await fetch('/api/admin/publish',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(bundle)});
      if(!response.ok)throw Error((await response.text()).slice(0,150));
    }
    refreshPlayableLevelLists();return true}catch(error){if(error?.name==='AbortError')say('Publishing canceled; no level was changed.',3);else say('Publish failed: '+error.message,4);return false}}
  function openEditor(access){customEditorTestActive=false;editorAccess=access;devLevels=access==='developer'?developerLevels:personalLevels;let recovered=null;try{recovered=JSON.parse(localStorage.getItem(access==='developer'?'pvp-working-draft':personalDraftKey)||'null')}catch(e){}workingDraftData=null;activeDevLevelId=null;activePlayableDraftId=null;editingPrivateDraft=true;document.querySelector('[data-editor-tab="files"]').click();const draft=recovered&&Array.isArray(recovered.grounds)&&Array.isArray(recovered.platforms)?recovered:(access==='custom'?newPlayableLevelData():playableLevelData(selectedGameLevelId));reset();activateDevLevel(null,draft);toggleEditor(true);if(recovered)document.getElementById('editor-status').textContent='Recovered the last unsaved canvas. Choose NEW FILE for a blank level.'}
  let loginPausedRun=false;function showBuilderLogin(){if(editorMode||!document.getElementById('developer-login').classList.contains('hidden'))return;loginPausedRun=started&&!paused&&!ended;if(loginPausedRun)paused=true;document.getElementById('developer-login-status').textContent='';document.getElementById('developer-login').classList.remove('hidden');document.getElementById('developer-code').focus()}
  function closeBuilderLogin(){document.getElementById('developer-login').classList.add('hidden');if(loginPausedRun)paused=false;loginPausedRun=false}
  document.getElementById('developer-login-cancel').addEventListener('click',closeBuilderLogin);
  if(window.location?.hash==='#creator-login'){window.history?.replaceState?.(null,'',window.location.pathname+window.location.search);showBuilderLogin()}
  document.getElementById('developer-login-form').addEventListener('submit',async event=>{event.preventDefault();const status=document.getElementById('developer-login-status'),input=document.getElementById('developer-code'),code=input.value;input.value='';status.textContent='Checking access…';try{if(window.location?.protocol==='file:'){
        if(!window.PVP_OFFLINE_ACCESS)throw Error('Local owner access is missing. Run Set 2D-Animal-Game Developer Code.ps1 in the Create With Code 2 folder once.');
        if(!await window.PVP_VERIFY_OFFLINE_CODE?.(code))throw Error('Code was not accepted.');
        offlineOwnerAuthenticated=true;
      }else{
        const response=await fetch('/api/admin/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
        if(!response.ok)throw Error(response.status===503?'Publishing access is not configured on this host.':'Code was not accepted.');
      }
      status.textContent='';closeBuilderLogin();openEditor('developer')
    }catch(error){status.textContent=error.message}});
  function canvasPoint(ev){const r=canvas.getBoundingClientRect(),sx=canvas.width/r.width,sy=canvas.height/r.height,x=(ev.clientX-r.left)*sx,y=(ev.clientY-r.top)*sy;return{x,y:y+camY,wx:x+cam}}
  function hitItem(wx,y){for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.hp<=0&&!editorMode)continue;if(Math.abs(wx-e.x)<e.w/2+12&&Math.abs(y-e.y)<e.h/2+14){if(e.type==='eagle'){const n=nests[e.nestIndex],block=n&&platforms.find(a=>a.kind==='nestBlock'&&a.nestId===n.id);if(block)return{kind:'platform',obj:block,index:platforms.indexOf(block)};if(n)return{kind:'nest',obj:n,index:e.nestIndex}}return{kind:'enemy',obj:e,index:i}}}if(boss&&!boss.dead&&Math.abs(wx-boss.x)<boss.w/2+12&&y>=boss.y-12&&y<=boss.y+boss.h+12)return{kind:'boss',obj:boss};for(let i=nests.length-1;i>=0;i--){const n=nests[i];if(Math.abs(wx-n.x)<54&&Math.abs(y-n.y)<48)return{kind:'nest',obj:n,index:i}}for(let i=flies.length-1;i>=0;i--){const f=flies[i];if(Math.abs(wx-f.x)<14&&Math.abs(y-f.y)<14)return{kind:'fly',obj:f,index:i}}for(let i=checkpointSpots.length-1;i>=0;i--){const spot=checkpointSpots[i];if(Math.abs(wx-spot.x)<30&&y>spot.y-52&&y<spot.y+18)return{kind:'checkpoint',obj:spot,index:i}};if(refillSpot&&Math.abs(wx-refillSpot.x)<30&&y>370&&y<450)return{kind:'refill',obj:refillSpot};for(let i=platforms.length-1;i>=0;i--){const o=platforms[i];if(o.kind==='mossGrip'&&wx>=o.x-2&&wx<=o.x+o.w+2&&y>=o.y-2&&y<=o.y+o.h+2&&(wx<=o.x+6||wx>=o.x+o.w-6||y<=o.y+6||y>=o.y+o.h-6))return{kind:'platform',obj:o,index:i}}for(let i=platforms.length-1;i>=0;i--){const o=platforms[i];if(o.kind==='lily'&&wx>=o.x-5&&wx<=o.x+o.w+5&&y>=o.y-7&&y<=o.y+o.h+7)return{kind:'platform',obj:o,index:i}}for(let i=platforms.length-1;i>=0;i--){const o=platforms[i];if(o.kind==='waterBlock'&&wx>=o.x&&wx<=o.x+o.w&&y>=o.y+TILE/2&&y<=H)return{kind:'platform',obj:o,index:i}}for(let i=platforms.length-1;i>=0;i--){const o=platforms[i];if(o.kind!=='waterBlock'&&o.kind!=='mossGrip'&&wx>=o.x-5&&wx<=o.x+o.w+5&&y>=o.y-8&&y<=o.y+o.h+8)return{kind:'platform',obj:o,index:i}}for(let i=water.length-1;i>=0;i--){const z=water[i];if(wx>=z.x-8&&wx<=z.x+z.w+8&&y>=z.surface-8&&y<=H)return{kind:'waterZone',obj:z,index:i}}return null}
  const tileTools=new Set([...PAINT_KINDS,'mossGrip']);function tileCoord(v){return Math.floor(v/TILE)*TILE}function xTile(v){return clamp(tileCoord(v),0,Math.floor((worldW-TILE)/TILE)*TILE)}function yTile(v){return clamp(tileCoord(v),-worldRise,H-TILE)}
  function mossSupport(x,y){const cx=x+TILE/2,cy=y+TILE/2;return !platforms.some(a=>a.kind==='waterBlock'&&cx>=a.x&&cx<a.x+a.w&&cy>=a.y&&cy<a.y+a.h)&&platforms.some(a=>solidTerrain(a)&&cx>=a.x&&cx<a.x+a.w&&cy>=a.y&&cy<a.y+a.h)}
  function pruneMossGrips(){for(let i=platforms.length-1;i>=0;i--)if(platforms[i].kind==='mossGrip'&&!mossSupport(platforms[i].x,platforms[i].y))platforms.splice(i,1)}
  function hasMossGrip(wall,dir,top,bottom){const edge=dir>0?wall.x:wall.x+wall.w;return platforms.some(g=>g.kind==='mossGrip'&&Math.abs((dir>0?g.x:g.x+g.w)-edge)<1.5&&Math.min(bottom,g.y+g.h)-Math.max(top,g.y)>=6)}
  function hasRoofMossGrip(roof,left,right){const edge=roof.y+roof.h;return platforms.some(g=>g.kind==='mossGrip'&&Math.abs(g.y+g.h-edge)<1.5&&Math.min(right,g.x+g.w)-Math.max(left,g.x)>=6&&mossEdgeExposed(g,1))}
  function mossEdgeExposed(g,bottom){const px=g.x+g.w/2,py=bottom?g.y+g.h+1:g.y-1;return !platforms.some(a=>solidTerrain(a)&&px>=a.x&&px<a.x+a.w&&py>=a.y&&py<a.y+a.h)}
  function restoreGroundUnderWater(){let changed=true;while(changed){changed=false;const grounds=platforms.filter(a=>a.kind==='ground').sort((a,b)=>a.x-b.x);outer:for(let i=0;i<grounds.length;i++)for(let j=i+1;j<grounds.length;j++){const a=grounds[i],b=grounds[j],gapStart=a.x+a.w,gapEnd=b.x;if(a.x>b.x||gapEnd<=gapStart||a.y!==b.y||a.h!==b.h||!!a.custom!==!!b.custom)continue;const covers=platforms.filter(q=>q.kind==='waterBlock'&&q.y<a.y+a.h&&q.y+q.h>a.y&&q.x<gapEnd&&q.x+q.w>gapStart).sort((q,r)=>q.x-r.x);let covered=gapStart;for(const q of covers){if(q.x>covered+1)break;covered=Math.max(covered,q.x+q.w);if(covered>=gapEnd)break}if(covered>=gapEnd-1){a.w=b.x+b.w-a.x;platforms.splice(platforms.indexOf(b),1);changed=true;break outer}}}}  function putTile(tool,wx,y){const x=xTile(wx),gy=yTile(y);if(tool==='mossGrip'){if(mossSupport(x,gy)&&!platforms.some(a=>a.kind==='mossGrip'&&a.x===x&&a.y===gy))platforms.push({x,y:gy,w:TILE,h:TILE,kind:'mossGrip'});return}let found=platforms.find(a=>a.x===x&&a.y===gy&&PAINT_KINDS.has(a.kind));if(found){found.kind=tool;if(tool==='spikeBlock')found.rotation=editorSpikeRotation;else delete found.rotation;pruneMossGrips();return}platforms.push({x,y:gy,w:TILE,h:TILE,kind:tool,...(tool==='spikeBlock'?{rotation:editorSpikeRotation}:{})});pruneMossGrips()}
  function eraseAt(wx,y){const found=hitItem(wx,y);if(found){selectedItem=found;deleteSelected(false);return}const x=xTile(wx),gy=yTile(y),i=platforms.findIndex(a=>a.x===x&&a.y===gy&&a.kind!=='ground');if(i>=0)platforms.splice(i,1)}
  function paintSegment(tool,from,to){let x0=Math.round(from.x/TILE),y0=Math.round(from.y/TILE),x1=Math.round(to.x/TILE),y1=Math.round(to.y/TILE),dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(true){let x=clamp(x0*TILE,0,worldW-TILE),y=clamp(y0*TILE,-worldRise,H-TILE);if(tool==='erase')eraseAt(x+TILE/2,y+TILE/2);else putTile(tool,x,y);if(x0===x1&&y0===y1)break;let e2=2*err;if(e2>=dy){err+=dy;x0+=sx}if(e2<=dx){err+=dx;y0+=sy}}}
  function snakeWaterPools(){return[...platforms.filter(a=>a.kind==='waterBlock').map(a=>({x:a.x,w:a.w,surface:a.y+TILE/2})),...water]}
  function snakeWaterAt(x){return snakeWaterPools().find(z=>x>=z.x&&x<z.x+z.w)||null}
  function nearestSnakeWater(x){return snakeWaterPools().sort((a,b)=>Math.abs(clamp(x,a.x,a.x+a.w)-x)-Math.abs(clamp(x,b.x,b.x+b.w)-x))[0]||null}
  function alignSnakeToWater(e,pool,x){
    e.x=e.home=clamp(Math.floor(x/TILE)*TILE+TILE/2,pool.x+TILE/2,pool.x+pool.w-TILE/2);
    e.surface=pool.surface;e.y=pool.surface+8;e.state='idle';e.vy=0;
  }
  function placeTool(tool,wx,y){let x=xTile(wx),gy=clamp(tileCoord(y),-worldRise,432),item=null;if(tool==='basePlate'){const o={x,y:gy,w:TILE,h:TILE,kind:'ground',custom:true};platforms.push(o);item={kind:'platform',obj:o,resizeNew:true}}else if(tool==='waterArea'){const o={x,y:gy,w:TILE,h:H-gy,kind:'waterBlock',area:true};platforms.push(o);item={kind:'platform',obj:o,resizeNew:true}}else if(tool==='nestBlock'||tool==='nest'){const id='placed-'+nextNestId++,o={x,y:gy,w:TILE,h:TILE,kind:'nestBlock',nestId:id};platforms.push(o);nests.push({x:x+TILE/2,y:gy+TILE,id,dir:editorFacing});syncEagles();item={kind:'platform',obj:o}}else if(tool==='swingPole'){const o={x,y:gy,w:TILE,h:TILE,kind:'swingPole'};platforms.push(o);item={kind:'platform',obj:o}}else if(tool==='switchBlock'||tool==='doorBlock'){const o={x,y:gy,w:TILE,h:tool==='doorBlock'?2*TILE:TILE,kind:tool,circuit:tool==='doorBlock'?nextDoorCircuit():0};if(tool==='switchBlock')o.logicId='switch-'+nextLogicId++;else o.startOpen=false;platforms.push(o);resetCircuits();item={kind:'platform',obj:o}}else if(tool==='lily'){item={kind:'platform',obj:{x,y:gy,w:3*TILE,h:12,kind:'lily'}};platforms.push(item.obj)}else if(tool==='checkpoint'){const spot={x,y:gy};if(!checkpointSpots.some(other=>other.x===x&&other.y===gy)){checkpointSpots.push(spot);checkpoints.push({...spot,active:false})}item={kind:'checkpoint',obj:checkpointSpots.find(other=>other.x===x&&other.y===gy)}}else if(tool==='refill'){refillSpot={x};item={kind:'refill',obj:refillSpot}}else if(tool==='fly'){const spot={id:'fly-'+nextFlyId++,x:x+TILE/2,b:gy+TILE/2,t:0};flySpots.push(spot);const actor={...spot,y:spot.b,spotId:spot.id};flies.push(actor);item={kind:'fly',obj:actor}}else if(tool==='fox'){const e={type:'fox',editorId:'extra-'+nextActorId++,x:x+TILE/2,y:gy+TILE/2,w:34,h:29,start:x+TILE/2,range:105,dir:editorFacing,hp:2,stamina:100,rest:0,sprint:false};settleFoxSpawn(e);enemies.push(e);item={kind:'enemy',obj:e}}else if(tool==='wasp'){const e={type:'wasp',editorId:'extra-'+nextActorId++,x:x+TILE/2,y:gy+TILE/2,w:30,h:30,home:x+TILE/2,homeY:gy+TILE/2,dir:editorFacing,hp:2,fire:1.4};enemies.push(e);item={kind:'enemy',obj:e}}else if(tool==='snake'){const z=snakeWaterAt(x+TILE/2);if(z&&y>=z.surface-TILE/2&&y<H){const e={type:'snake',editorId:'extra-'+nextActorId++,x:x+TILE/2,y:z.surface+8,w:32,h:28,home:x+TILE/2,surface:z.surface,dir:editorFacing,state:'idle',tell:0,cool:1,vy:0,hp:2,jumpHeight:6};alignSnakeToWater(e,z,x+TILE/2);enemies.push(e);item={kind:'enemy',obj:e}}else say('Place water snake inside a water area.',2)}else if(tool==='bear'&&boss){bossEnabled=true;boss.x=clamp(x+TILE/2,100,worldW-100);boss.y=gy;boss.face=editorFacing;boss.dead=false;boss.hp=boss.max;boss.active=false;savedBossSpot={x:boss.x,y:boss.y,face:boss.face};item={kind:'boss',obj:boss}}return item}
  function moveItem(d,wx,y){const o=d.item.obj;if(d.resize){o.w=Math.min(Math.floor((worldW-o.x)/TILE)*TILE,Math.max(TILE,Math.round((d.startW+wx-d.startWX)/TILE)*TILE));if(d.item.kind==='waterZone')return;if(o.kind==='waterBlock'||o.kind==='lily'){if(o.kind==='waterBlock')o.h=H-o.y;return}o.h=Math.min(Math.floor((H-o.y)/TILE)*TILE,Math.max(TILE,Math.round((d.startH+y-d.startWY)/TILE)*TILE));return}const maxX=d.item.kind==='platform'||d.item.kind==='waterZone'?Math.max(0,Math.floor((worldW-o.w)/TILE)*TILE):Math.floor((worldW-TILE)/TILE)*TILE,nx=clamp(snapGrid(wx-d.dx),0,maxX),ny=o.kind==='ground'&&!o.custom?o.y:clamp(snapGrid(y-d.dy),-worldRise,Math.max(-worldRise,H-(o.kind==='waterBlock'?TILE:(o.h||TILE))));if(d.item.kind==='waterZone'){o.x=nx;o.surface=clamp(ny,0,H-TILE);return}if(d.item.kind==='platform'){if(o.kind==='mossGrip'&&!mossSupport(nx,ny))return;o.x=nx;o.y=ny;if(o.kind==='waterBlock')o.h=H-ny;if(o.kind==='nestBlock'){const n=nests.find(q=>q.id===o.nestId);if(n){n.x=nx+TILE/2;n.y=ny+TILE;const e=enemies.find(q=>q.type==='eagle'&&q.nestIndex===nests.indexOf(n));if(e){e.x=e.home=n.x;e.y=e.homeY=n.y-15}}}}else if(d.item.kind==='checkpoint'){const i=checkpointSpots.indexOf(o);o.x=nx;o.y=ny;if(checkpoints[i]){checkpoints[i].x=nx;checkpoints[i].y=ny}}else if(d.item.kind==='refill')o.x=nx;else if(d.item.kind==='fly'){o.x=nx;o.b=ny;o.y=ny;const spot=flySpots.find(f=>f.id===o.spotId);if(spot){spot.x=nx;spot.b=ny}}else if(d.item.kind==='nest'){o.x=nx;o.y=ny;const e=enemies.find(q=>q.type==='eagle'&&q.nestIndex===d.item.index);if(e){e.x=e.home=nx;e.y=e.homeY=ny-15}}else if(d.item.kind==='enemy'){const cx=clamp(Math.round((wx-d.dx-TILE/2)/TILE)*TILE+TILE/2,TILE/2,worldW-TILE/2),cy=clamp(Math.round((y-d.dy-TILE/2)/TILE)*TILE+TILE/2,-worldRise+TILE/2,H-TILE/2);if(o.type==='snake'){const pool=snakeWaterAt(cx);if(pool)alignSnakeToWater(o,pool,cx);return}o.x=cx;o.y=cy;if(o.type==='fox'){o.start=cx;settleFoxSpawn(o)}if(o.type==='wasp'){o.homeY=cy;o.home=cx}}else if(d.item.kind==='boss'){o.x=clamp(nx,100,worldW-100);o.y=ny;savedBossSpot={x:o.x,y:o.y,face:o.face}}}
  function deleteSelected(commit=true){if(!selectedItem)return;const {kind,obj}=selectedItem;if(kind==='platform'){const i=platforms.indexOf(obj);if(i>=0)platforms.splice(i,1);if(obj.kind==='nestBlock'){nests=nests.filter(n=>n.id!==obj.nestId);syncEagles()}if(obj.kind==='doorBlock'){if(linkingDoor===obj)linkingDoor=null;if(!platforms.some(a=>a.kind==='doorBlock'&&circuitOf(a)===circuitOf(obj)))for(const sw of platforms)if(sw.kind==='switchBlock'&&circuitOf(sw)===circuitOf(obj))sw.circuit=0}if(obj.kind==='switchBlock'||obj.kind==='doorBlock')resetCircuits();if(p?.grapple?.pole===obj)p.grapple=null}else if(kind==='waterZone'){const i=water.indexOf(obj);if(i>=0)water.splice(i,1)}else if(kind==='checkpoint'){const i=checkpointSpots.indexOf(obj);if(i>=0){const removed=checkpoints[i];checkpointSpots.splice(i,1);checkpoints.splice(i,1);if(checkpoint===removed)checkpoint=null}}else if(kind==='refill')refillSpot=null;else if(kind==='fly'){flySpots.splice(flySpots.findIndex(f=>f.id===obj.spotId),1);flies=flies.filter(f=>f!==obj)}else if(kind==='nest'){const i=nests.indexOf(obj);if(i>=0){const block=platforms.find(a=>a.kind==='nestBlock'&&a.nestId===obj.id);if(block)platforms.splice(platforms.indexOf(block),1);nests.splice(i,1);syncEagles()}}else if(kind==='enemy'){if(obj.type==='eagle'){const n=nests[obj.nestIndex];if(n){const block=platforms.find(a=>a.kind==='nestBlock'&&a.nestId===n.id);if(block)platforms.splice(platforms.indexOf(block),1);nests.splice(obj.nestIndex,1);syncEagles()}}else{if(obj.editorId)removedEnemyIds.push(obj.editorId);enemies=enemies.filter(e=>e!==obj)}}else if(kind==='boss'){bossEnabled=false;boss.dead=true;savedBossSpot=null}selectedItem=null;syncSnakeJumpEditor();syncCircuitEditor();if(commit)saveLayout()}
  canvas.addEventListener('pointerdown',ev=>{if(!editorMode)return;ev.preventDefault();const pt=canvasPoint(ev);if(linkingDoor){const sw=[...platforms].reverse().find(a=>a.kind==='switchBlock'&&pt.wx>=a.x-3&&pt.wx<=a.x+a.w+3&&pt.y>=a.y-3&&pt.y<=a.y+a.h+3);if(sw){sw.circuit=circuitOf(sw)===circuitOf(linkingDoor)?0:circuitOf(linkingDoor);resetCircuits();saveLayout();syncCircuitEditor();say(sw.circuit?'Switch linked. Click another or press DONE.':'Switch unlinked.',1.8)}return}canvas.setPointerCapture(ev.pointerId);if(tileTools.has(editorTool)||editorTool==='erase'){const at={x:xTile(pt.wx),y:yTile(pt.y)};paintSegment(editorTool,at,at);dragItem={paint:true,last:at,tool:editorTool};return}if(editorTool==='select'){selectedItem=hitItem(pt.wx,pt.y);syncFacingFromSelection();syncCircuitEditor();if(selectedItem){const itemY=selectedItem.kind==='waterZone'?selectedItem.obj.surface:selectedItem.obj.y;dragItem={item:selectedItem,dx:pt.wx-selectedItem.obj.x,dy:pt.y-itemY};if(selectedItem.kind==='waterZone'&&pt.wx>=selectedItem.obj.x+selectedItem.obj.w-10&&pt.y>=selectedItem.obj.surface-12&&pt.y<=selectedItem.obj.surface+12)Object.assign(dragItem,{resize:true,startWX:pt.wx,startW:selectedItem.obj.w});else if(selectedItem.kind==='platform'&&selectedItem.obj.kind==='waterBlock'&&pt.wx>=selectedItem.obj.x+selectedItem.obj.w-9&&pt.y>=selectedItem.obj.y+TILE/2-4&&pt.y<=selectedItem.obj.y+TILE/2+6)Object.assign(dragItem,{resize:true,startWX:pt.wx,startWY:pt.y,startW:selectedItem.obj.w,startH:selectedItem.obj.h});else if(selectedItem.kind==='platform'&&selectedItem.obj.kind==='lily'&&pt.wx>=selectedItem.obj.x+selectedItem.obj.w-9&&pt.y>=selectedItem.obj.y-7&&pt.y<=selectedItem.obj.y+selectedItem.obj.h+7)Object.assign(dragItem,{resize:true,startWX:pt.wx,startWY:pt.y,startW:selectedItem.obj.w,startH:selectedItem.obj.h});else if(selectedItem.kind==='platform'&&(SOLID_BLOCK_KINDS.has(selectedItem.obj.kind)||selectedItem.obj.kind==='ground')&&((selectedItem.obj.kind!=='ground'||selectedItem.obj.custom))&&pt.wx>=selectedItem.obj.x+selectedItem.obj.w-9&&pt.y>=selectedItem.obj.y+selectedItem.obj.h-9)Object.assign(dragItem,{resize:true,startWX:pt.wx,startWY:pt.y,startW:selectedItem.obj.w,startH:selectedItem.obj.h})}}else{selectedItem=placeTool(editorTool,pt.wx,pt.y);if(selectedItem){dragItem={item:selectedItem,dx:pt.wx-(selectedItem.obj.x??pt.wx),dy:pt.y-(selectedItem.obj.y??pt.y)};if(selectedItem.resizeNew)Object.assign(dragItem,{resize:true,startWX:pt.wx,startWY:pt.y,startW:TILE,startH:TILE});}syncSnakeJumpEditor();syncCircuitEditor()}});
  canvas.addEventListener('pointermove',ev=>{if(!editorMode||!dragItem)return;const pt=canvasPoint(ev);if(dragItem.paint){const at={x:xTile(pt.wx),y:yTile(pt.y)};paintSegment(dragItem.tool,dragItem.last,at);dragItem.last=at}else moveItem(dragItem,pt.wx,pt.y)});
  function selectedFacingTarget(){if(!selectedItem)return null;if(selectedItem.kind==='enemy')return selectedItem.obj;if(selectedItem.kind==='boss')return selectedItem.obj;if(selectedItem.kind==='nest')return selectedItem.obj;if(selectedItem.kind==='platform'&&selectedItem.obj.kind==='nestBlock')return nests.find(n=>n.id===selectedItem.obj.nestId)||null;return null}
  function updateRotationStatus(){document.getElementById('editor-rotation-status').textContent=`SPIKE ${['UP','RIGHT','DOWN','LEFT'][editorSpikeRotation]} · ENEMY ${editorFacing<0?'LEFT':'RIGHT'}`}
  function syncSnakeJumpEditor(){const panel=document.getElementById('editor-snake-jump'),input=document.getElementById('editor-snake-jump-blocks'),summary=document.getElementById('editor-snake-jump-limit'),snake=selectedItem?.kind==='enemy'&&selectedItem.obj.type==='snake'?selectedItem.obj:null;panel.classList.toggle('hidden',!snake);if(!snake)return;const max=snakeJumpMaxBlocks(snake);input.max=max;input.value=snakeJumpBlocks(snake);summary.textContent=`1–${max} blocks · selected water snake`}
  function nextDoorCircuit(){return Math.max(0,...platforms.filter(a=>a.kind==='doorBlock'||a.kind==='switchBlock').map(circuitOf))+1}
  function linkedDoorFor(sw){return platforms.find(a=>a.kind==='doorBlock'&&circuitOf(a)>0&&circuitOf(a)===circuitOf(sw))}
  function syncCircuitEditor(){const obj=selectedItem?.kind==='platform'&&['switchBlock','doorBlock'].includes(selectedItem.obj.kind)?selectedItem.obj:null,panel=document.getElementById('editor-circuit-panel'),door=obj?.kind==='doorBlock',sw=obj?.kind==='switchBlock';panel.classList.toggle('hidden',!obj);if(!obj)return;document.getElementById('editor-circuit-title').textContent=door?'SELECTED SLIDING DOOR':'SELECTED TONGUE SWITCH';document.getElementById('editor-door-start-row').classList.toggle('hidden',!door);document.getElementById('editor-link-switches').classList.toggle('hidden',!door);document.getElementById('editor-unlink-switch').classList.toggle('hidden',!sw||!linkedDoorFor(obj));if(door){document.getElementById('editor-door-start-open').checked=!!obj.startOpen;const count=platforms.filter(a=>a.kind==='switchBlock'&&circuitOf(obj)>0&&circuitOf(a)===circuitOf(obj)).length;document.getElementById('editor-link-summary').textContent=`${count} switch${count===1?'':'es'} linked · ${obj.startOpen?'starts open':'starts closed'}`;document.getElementById('editor-link-switches').textContent=linkingDoor===obj?'DONE LINKING':'LINK SWITCHES';document.getElementById('editor-link-switches').classList.toggle('active',linkingDoor===obj);document.getElementById('editor-link-help').textContent=linkingDoor===obj?'Click a switch to link it. Click it again to unlink. Press DONE LINKING when finished.':'Press LINK SWITCHES, then click the switches that should open this door.'}else{document.getElementById('editor-link-summary').textContent=linkedDoorFor(obj)?'Linked to a door. Select the door to see its links.':'Not linked to a door yet.';document.getElementById('editor-link-help').textContent='To link this switch, select a door and press LINK SWITCHES.'}}
  document.getElementById('editor-link-switches').addEventListener('click',()=>{const door=selectedItem?.kind==='platform'&&selectedItem.obj.kind==='doorBlock'?selectedItem.obj:null;if(!door)return;linkingDoor=linkingDoor===door?null:door;dragItem=null;syncCircuitEditor();say(linkingDoor?'Click switches to link or unlink them.':'Switch links saved.',2)});
  document.getElementById('editor-unlink-switch').addEventListener('click',()=>{const sw=selectedItem?.kind==='platform'&&selectedItem.obj.kind==='switchBlock'?selectedItem.obj:null;if(!sw)return;sw.circuit=0;resetCircuits();saveLayout();syncCircuitEditor();say('Switch unlinked.',1.5)});
  document.getElementById('editor-door-start-open').addEventListener('change',ev=>{const door=selectedItem?.kind==='platform'&&selectedItem.obj.kind==='doorBlock'?selectedItem.obj:null;if(!door)return;for(const other of platforms)if(other.kind==='doorBlock'&&circuitOf(other)===circuitOf(door))other.startOpen=ev.target.checked;resetCircuits();saveLayout();syncCircuitEditor();say(ev.target.checked?'Door starts open.':'Door starts closed.',1.5)});
  function syncFacingFromSelection(){const target=selectedFacingTarget();if(target)editorFacing=(target.face??target.dir)===-1?-1:1;else if(selectedItem?.obj?.kind==='spikeBlock')editorSpikeRotation=(selectedItem.obj.rotation||0)%4;updateRotationStatus();syncSnakeJumpEditor()}
  document.getElementById('editor-apply-snake-jump').addEventListener('click',()=>{const snake=selectedItem?.kind==='enemy'&&selectedItem.obj.type==='snake'?selectedItem.obj:null;if(!snake)return;const input=document.getElementById('editor-snake-jump-blocks'),value=Number(input.value),max=snakeJumpMaxBlocks(snake);if(!Number.isInteger(value)||value<1||value>max){input.value=snakeJumpBlocks(snake);say(`Choose a snake jump height from 1 to ${max} blocks.`,2);return}snake.jumpHeight=value;saveLayout();syncSnakeJumpEditor();say(`Snake jump height: ${value} block${value===1?'':'s'}.`,1.5)})
  function rotateEditorSelection(){
    if(selectedItem?.kind==='platform'&&selectedItem.obj.kind==='spikeBlock'){
      const spike=selectedItem.obj;spike.rotation=((spike.rotation||0)+1)%4;editorSpikeRotation=spike.rotation;saveLayout();
    }else{
      const target=selectedFacingTarget();
      if(target||['fox','snake','wasp','bear','nestBlock','nest'].includes(editorTool)){
        editorFacing=-editorFacing;
        if(target){if(selectedItem.kind==='boss'){target.face=editorFacing;savedBossSpot={x:target.x,y:target.y,face:editorFacing}}else{target.dir=editorFacing;if(selectedItem.kind==='nest'||!target.type){const i=nests.indexOf(target),e=enemies.find(q=>q.type==='eagle'&&q.nestIndex===i);if(e)e.dir=editorFacing}}saveLayout()}
      }else if(editorTool==='spikeBlock')editorSpikeRotation=(editorSpikeRotation+1)%4;
    }
    updateRotationStatus();
  }
  document.getElementById('editor-rotate').addEventListener('click',rotateEditorSelection);
  const paintToolButtons=[...document.querySelectorAll('.editor-tools [data-tool]')];function chooseEditorTool(tool){linkingDoor=null;editorTool=tool;paintToolButtons.forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));syncCircuitEditor()}function finishEditorPointer(){if(!dragItem)return;const finished=dragItem;const switchToSelect=!finished.paint||finished.tool==='waterBlock';dragItem=null;saveLayout();if(switchToSelect)chooseEditorTool('select')}canvas.addEventListener('pointerup',finishEditorPointer);canvas.addEventListener('pointercancel',finishEditorPointer);canvas.addEventListener('wheel',ev=>{if(editorMode){ev.preventDefault();if(ev.shiftKey)camY=clamp(camY+(ev.deltaY||ev.deltaX),-worldRise,0);else cam=clamp(cam+(ev.deltaY||ev.deltaX),0,maxCameraX())}},{passive:false});
  function drawCircuitLinks(){if(!editorMode)return;const selected=selectedItem?.obj,door=linkingDoor||selected?.kind==='doorBlock'&&selected||selected?.kind==='switchBlock'&&linkedDoorFor(selected);if(!door)return;ctx.save();ctx.lineWidth=2;for(const sw of platforms)if(sw.kind==='switchBlock'){const linked=circuitOf(door)>0&&circuitOf(sw)===circuitOf(door);if(linked){ctx.strokeStyle='rgba(156,238,132,.82)';ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(door.x+TILE/2-cam,door.y+TILE);ctx.lineTo(sw.x+TILE/2-cam,sw.y+TILE/2);ctx.stroke()}if(linkingDoor){ctx.setLineDash([]);ctx.strokeStyle=linked?'#a8f296':'#f0d78c';ctx.strokeRect(Math.round(sw.x-cam)-2,sw.y-2,TILE+4,TILE+4)}}ctx.setLineDash([]);ctx.strokeStyle='#a8f296';ctx.strokeRect(Math.round(door.x-cam)-2,door.y-2,TILE+4,2*TILE+4);ctx.restore()}
  function drawSwingRadiusGuides(){
    if(!editorMode)return;
    ctx.save();ctx.setLineDash([5,5]);ctx.lineWidth=1;
    for(const pole of platforms)if(pole.kind==='swingPole'){
      const x=pole.x+TILE/2-cam,y=pole.y+TILE/2;
      if(x<-GRAPPLE_LOCK_RADIUS||x>W+GRAPPLE_LOCK_RADIUS)continue;
      ctx.strokeStyle='rgba(246,220,153,.52)';ctx.beginPath();ctx.arc(x,y,GRAPPLE_LOCK_RADIUS,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle='rgba(226,240,153,.72)';ctx.beginPath();ctx.arc(x,y,GRAPPLE_MAX_RADIUS,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#f1e9a3';ctx.fillRect(Math.round(x)-2,Math.round(y)-2,4,4);
      ctx.font='bold 8px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='center';ctx.fillText('LOCK · 6 BLOCKS',x,y-GRAPPLE_LOCK_RADIUS-7);ctx.fillText('SWING · 5 BLOCKS',x,y-GRAPPLE_MAX_RADIUS-7);
    }
    ctx.restore();
  }
    function drawEditorOverlay(){if(!editorMode)return;ctx.save();ctx.strokeStyle='rgba(226,242,205,.16)';ctx.lineWidth=1;ctx.beginPath();const ox=((Math.round(-cam)%TILE)+TILE)%TILE;for(let x=ox;x<W;x+=TILE){ctx.moveTo(x+.5,camY);ctx.lineTo(x+.5,camY+H)}for(let y=Math.floor(camY/TILE)*TILE;y<camY+H;y+=TILE){ctx.moveTo(0,y+.5);ctx.lineTo(W,y+.5)}ctx.stroke();if(selectedItem){let o=selectedItem.obj,x=o.x-cam,y=selectedItem.kind==='waterZone'?o.surface:o.y,w=o.w||44,h=o.h||35;if(selectedItem.kind==='waterZone'){w=o.w;h=H-y}else if(selectedItem.kind==='platform'&&o.kind==='waterBlock'){y=o.y+TILE/2;h=H-y}else if(selectedItem.kind==='checkpoint'){y-=40;h=50}else if(selectedItem.kind==='refill'){y=382;h=58}else if(selectedItem.kind==='nest'){x-=46;y-=35;w=92;h=72}else if(selectedItem.kind==='fly'){x-=10;y-=10;w=20;h=20}else if(selectedItem.kind==='boss'){x-=o.w/2;h=o.h}else if(selectedItem.kind==='enemy'){x-=o.w/2;y-=o.h/2;h=o.h}ctx.strokeStyle='#e9ef9b';ctx.lineWidth=2;ctx.strokeRect(Math.round(x)+1,Math.round(y)+1,w-2,h-2);if(selectedItem.kind==='platform'&&o.kind==='waterBlock'){ctx.fillStyle='#f5e9a1';ctx.fillRect(Math.round(x+w-8),Math.round(y),8,8)}else if(selectedItem.kind==='platform'&&o.kind==='lily'){ctx.fillStyle='#f5e9a1';ctx.fillRect(Math.round(x+w-8),Math.round(y+(h-8)/2),8,8)}else if(selectedItem.kind==='platform'&&((SOLID_BLOCK_KINDS.has(o.kind)||o.kind==='ground'))&&(o.kind!=='ground'||o.custom)){ctx.fillStyle='#f5e9a1';ctx.fillRect(Math.round(x+w-8),Math.round(y+h-8),8,8)}else if(selectedItem.kind==='waterZone'){ctx.fillStyle='#f5e9a1';ctx.fillRect(Math.round(x+w-9),Math.round(y),9,9)}}ctx.restore()}

  const FLOWER_SAFE_RADIUS=3*TILE;
  function safe(x,y){return checkpoints.some(spot=>{if(!spot.active)return false;const dx=x-spot.x,dy=(y??spot.y-9)-(spot.y-9);return dx*dx+dy*dy<FLOWER_SAFE_RADIUS*FLOWER_SAFE_RADIUS})}
  function refill(heal){p.energy=100;p.staminaDelay=0;p.fly=false;if(heal){p.health=p.maxHealth;p.hitsTaken=0;p.inv=1.2}}
  function deathBurst(){
    const x=p.x,y=clamp(p.y+p.h/2,camY+22,camY+H-22),colors=['#d7f39a','#a9df76','#72bf6f','#f5edb4','#f3b88f'];
    for(let i=0;i<28;i++){const angle=i*Math.PI*2/28,speed=85+Math.random()*125,life=.35+Math.random()*.28;particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-35,life,maxLife:life,color:colors[i%colors.length],size:i%4===0?4:2+Math.floor(Math.random()*2)})}
    for(let i=0;i<8;i++)particles.push({x:x+(Math.random()-.5)*10,y:y+(Math.random()-.5)*10,vx:(Math.random()-.5)*55,vy:(Math.random()-.5)*55,life:.2,maxLife:.2,color:'#fff5c7',size:i%2?5:3});
  }
  function finishRespawn(){
    p.health=p.maxHealth;p.hitsTaken=0;p.energy=100;p.staminaDelay=0;p.inv=1.5;p.vx=p.vy=0;p.fly=false;p.grapple=null;p.grappleCooldown=0;p.grappleAngle=0;p.flipTimer=0;p.airJumpReady=false;p.airDash=null;p.spinActive=false;p.spinPending=false;p.dismountInputLock=false;p.wallDir=0;p.wallKey=null;p.wallJumpTime=p.wallRegrabTime=0;p.wallLeapPose=0;p.roofGrip=false;p.charging=false;p.charge=0;p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=p.jumpBuffer=p.coyote=0;
    if(checkpoint?.active){p.x=checkpoint.x;p.y=Math.max(-worldRise,checkpoint.y-p.h-36);p.grounded=false}else{p.x=90;p.y=408;placeOnSafeFloor(p.x)}
    p.deathTimer=0;cam=clamp(p.x-W*.38,0,maxCameraX());camY=clamp(p.y-H*.45,-worldRise,0);say(`${p.deathReason} Respawned with full health.`,2.4);p.deathReason='';
  }
  function respawn(why){if(p.deathTimer>0)return;deathBurst();p.health=0;p.hitsTaken=p.maxHealth;p.deathReason=why;p.deathTimer=.42;p.vx=p.vy=0;p.grapple=null;p.airDash=null;p.wallDir=0;p.roofGrip=false;p.charging=false;p.charge=p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=p.jumpBuffer=0;keys.clear();pressed.clear();released.clear()}
  function damage(n,insta=false,source='predator',dir=1){if(ended||p.deathTimer>0)return;if(source==='spikes'){respawn('The spikes caught you.');return}if(p.inv>0||safe(p.x,p.y+p.h/2))return;if(insta){respawn('A predator caught you.');return}p.hitsTaken=(p.hitsTaken||0)+1;p.health=Math.max(0,p.maxHealth-p.hitsTaken);p.inv=1.05;p.grapple=null;p.grappleAngle=0;p.flipTimer=0;p.airJumpReady=false;p.airDash=null;p.spinActive=false;p.spinPending=false;p.dismountInputLock=false;p.wallDir=0;p.wallKey=null;p.wallJumpTime=p.wallRegrabTime=0;p.wallLeapPose=0;p.roofGrip=false;p.vx=dir*235;p.vy=-260;if(p.hitsTaken>=p.maxHealth){respawn('A predator caught you.');return}say(`Hit! ${p.health} heart${p.health===1?'':'s'} remain.`,1.4)}
  const FLIP_WINDOW=3.5;
  function flipEnemy(e){
    if(e.hp<=0||e.faint||e.knocked)return;
    e.flipped=true;e.flipTime=FLIP_WINDOW;e.flipVy=0;e.flash=.2;e.stun=0;e.swoop=0;e.rise=0;e.recovering=false;
    e.flipLanded=e.type==='fox'||e.type==='snake'&&e.state!=='jump';
    if(e.type==='snake'&&e.flipLanded)e.y=e.surface-e.h/2;
    if(e.type==='wasp'){e.fire=Math.max(e.fire||0,WASP_FIRE_INTERVAL);if(e.editorId)for(let i=shots.length-1;i>=0;i--)if(shots[i].owner===e.editorId)shots.splice(i,1)}
    particles.push({x:e.x,y:e.y-e.h/2,vx:0,vy:-55,life:.55,color:'#f4dd8b'});
    say('Predator flipped! Touch it or use your tongue before it gets up.',2);
  }
  function launchEnemy(e,dir){
    e.flipped=false;e.knocked=true;e.knockVx=(dir||1)*320;e.knockVy=-560;e.knockSpin=0;e.stun=0;
    for(let i=0;i<5;i++)particles.push({x:e.x,y:e.y,vx:(Math.random()-.5)*150,vy:-80-Math.random()*80,life:.55,color:'#f5d888'});
    say('Predator launched!',.9);
  }
  function recoverEnemy(e){
    e.flipped=false;e.flipTime=0;e.flash=.15;
    if(e.type==='snake'){e.state='idle';e.y=e.surface+8;e.vy=0;e.cool=1.3}
    else if(e.type==='eagle'){e.rise=1.45;e.cool=7.2}
    else if(e.type==='wasp'){e.recovering=true;e.fire=Math.max(e.fire||0,1.5)}
  }
  function tongueReach(){return 8+Math.round(50*Math.sin(Math.PI*clamp((.22-p.tongue)/.22,0,1)))}
  function tongueHitsFlipped(e){const forward=(e.x-p.x)*p.face;return p.tongue>0&&forward>0&&forward<tongueReach()+e.w/2&&Math.abs(e.y-(p.y+18))<e.h/2+10}
  function updateFlippedEnemy(e,dt){
    if(!e.flipLanded){
      const previousBottom=e.y+e.h/2,nextVy=Math.min(850,e.flipVy+1300*dt),nextY=e.y+nextVy*dt;
      const landing=platforms.filter(a=>(solidTerrain(a)||a.kind==='lily')&&!(a.kind==='ground'&&groundIsPit(a,e.x-e.w/2,e.x+e.w/2))&&e.x+e.w/2>a.x&&e.x-e.w/2<a.x+a.w&&previousBottom<=a.y+5&&nextY+e.h/2>=a.y).sort((a,b)=>a.y-b.y)[0];
      if(e.type==='snake'&&previousBottom<=e.surface+5&&nextY+e.h/2>=e.surface){e.y=e.surface-e.h/2;e.flipVy=0;e.flipLanded=true}
      else if(landing){e.y=landing.y-e.h/2;e.flipVy=0;e.flipLanded=true}
      else{e.y=nextY;e.flipVy=nextVy}
      if(e.y>H+100){e.hp=0;e.faint=true;return}
    }else e.flipTime-=dt;
    if(box({x:p.x,y:p.y+p.h/2,w:p.w,h:p.h},e)||tongueHitsFlipped(e)){launchEnemy(e,Math.sign(e.x-p.x)||p.face);return}
    if(e.flipLanded&&e.flipTime<=0)recoverEnemy(e);
  }
  function updateKnockedEnemy(e,dt){e.x+=e.knockVx*dt;e.y+=e.knockVy*dt;e.knockVy+=1300*dt;e.knockSpin+=dt*9;if(e.y>H+100||e.x<-100||e.x>worldW+100){e.hp=0;e.faint=true;e.knocked=false}}
  function hurtBoss(n){if(boss.dead)return;boss.hp-=n;boss.flash=.16;boss.mode='recover';boss.timer=Math.max(boss.timer,.45);particles.push({x:boss.x,y:boss.y-18,vx:(Math.random()-.5)*50,vy:-60,life:.7,color:'#fff0a0'});if(boss.hp<=0){boss.hp=0;boss.dead=true;ended=true;document.getElementById('end-eyebrow').textContent='THE FOREST IS FREE';document.getElementById('end-title').textContent='VICTORY';document.getElementById('end-message').textContent=`The frog stood its ground. The prey are free to return to the forest.`;endUI.classList.remove('hidden')}}
  function spitOrEat(){if((p.wallDir&&!p.grounded)||p.roofGrip)return;if(p.grapple){releaseGrapple();return}if(tryGrapple())return;p.airDash=null;p.spinActive=false;p.spinPending=false;p.tongueSwitchHits=new Set();if(p.fly){p.fly=false;p.tongue=.18;friendly.push({x:p.x+p.face*23,y:p.y+13,vx:p.face*510,vy:-8,r:7,damage:1,life:2,switchHits:p.tongueSwitchHits});say('Fly spit! Flip predators or damage the bear.',1.5);return}let best=-1,d=150;for(let i=0;i<flies.length;i++){let f=flies[i],dx=(f.x-p.x)*p.face,dy=Math.abs(f.y-(p.y+14));if(dx>0&&dx<d&&dy<90){best=i;d=dx}}if(best>=0){flies.splice(best,1);p.fly=true;p.tongue=.22;say('Fly caught. Press Space again to spit it.',2)}else p.tongue=.22}
  function updateTongueSwitches(){if(p.tongue<=0)return;const mouthX=p.x+p.face*15,mouthY=p.y+18,reach=tongueReach();for(const sw of platforms)if(sw.kind==='switchBlock'&&!p.tongueSwitchHits?.has(sw)){const distance=(sw.x+sw.w/2-mouthX)*p.face;if(distance<0||distance>reach+sw.w/2||Math.abs(sw.y+sw.h/2-mouthY)>sw.h/2+4)continue;const blocked=platforms.some(a=>a!==sw&&solidTerrain(a)&&mouthY>=a.y&&mouthY<=a.y+a.h&&Math.min(mouthX,mouthX+p.face*distance)<a.x+a.w&&Math.max(mouthX,mouthX+p.face*distance)>a.x);if(blocked)continue;p.tongueSwitchHits.add(sw);toggleCircuit(sw)}}
  function abilities(){if(just('Space'))spitOrEat()}
  const JUMP_BUFFER=.16,COYOTE_TIME=.11,STAMINA_RECHARGE_DELAY=1.1,STAMINA_RECHARGE_RATE=26;
  const AIR_DASH_SPEED=300,AIR_DASH_RANGE=4*TILE;
  function canJump(){return started&&!paused&&!ended&&!editorMode&&p&&!p.grapple&&!p.roofGrip&&(p.grounded||p.coyote>0)}
  function tryNormalJump(){
    if(!p?.jumpBuffer||!canJump())return false;
    p.jumpBuffer=p.chargeBuffer=p.chargeReleaseBuffer=0;
    p.charging=false;p.charge=p.queuedCharge=p.coyote=0;
    p.vy=-500;p.grounded=false;
    return true;
  }
  function tryWallJump(){
    if(!p?.jumpBuffer||!p.wallDir||p.grounded||p.grapple||p.wallRegrabTime>0||paused||ended||editorMode)return false;
    const away=-p.wallDir;
    p.jumpBuffer=p.chargeBuffer=p.chargeReleaseBuffer=0;p.charging=false;p.charge=p.queuedCharge=p.coyote=0;
    p.vx=away*335;p.vy=-455;p.face=away;p.grounded=false;p.wallDir=0;p.wallKey=null;p.wallJumpTime=.3;p.wallRegrabTime=.08;p.wallLeapPose=.3;
    p.airJumpReady=true;p.airDash=null;p.spinActive=false;p.spinPending=false;p.flipTimer=0;
    for(let i=0;i<7;i++)particles.push({x:p.x-away*p.w/2,y:p.y+7+i*3,vx:-away*(25+Math.random()*55),vy:(Math.random()-.5)*80,life:.2+Math.random()*.18,color:i%2?'#c8dda1':'#77aa78',size:3});
    return true;
  }
  function flipRotation(){
    if(p.flipTimer<=0)return 0;
    const t=clamp(1-p.flipTimer/.58,0,1),ease=1-Math.pow(1-t,3);
    return p.flipFrom*(1-ease)+p.flipDir*Math.PI*2*ease;
  }
  function startSpin(){p.flipTimer=0;p.spinActive=true;p.spinPending=false;p.spinTime=0}
  function startAirDash(){
    const axis=(down('KeyD')?1:0)-(down('KeyA')?1:0),dir=axis||Math.sign(p.vx)||p.face||1;
    p.vy=0;p.airDash={phase:'dash',dir,remaining:AIR_DASH_RANGE,particleClock:0};p.face=dir;p.tongue=0;startSpin();
  }
  function tryAirJump(){
    if(!p?.jumpBuffer||!down('KeyW')||!p.airJumpReady||p.grapple||p.wallDir||p.roofGrip||p.grounded||p.coyote>0||paused||ended||editorMode)return false;
    p.airJumpReady=false;p.jumpBuffer=p.chargeBuffer=p.chargeReleaseBuffer=0;p.charging=false;p.charge=p.queuedCharge=0;
    p.airDash=null;p.vy=-400;p.tongue=0;startSpin();
    for(let i=0;i<7;i++)particles.push({x:p.x+(Math.random()-.5)*16,y:p.y+p.h-2,vx:(Math.random()-.5)*90,vy:40+Math.random()*90,life:.2+Math.random()*.15,color:i%2?'#c8ed9c':'#85ceaa',size:2});
    say('Air jump!',.6);return true;
  }
  function normalJump(){
    if(!started||paused||ended||editorMode||!p)return;
    if(p.grapple){releaseGrapple();return}
    p.jumpBuffer=JUMP_BUFFER;
  }
  function startCharge(){
    if(!started||paused||ended||editorMode||!p||p.charging)return;
    if(p.grapple){releaseGrapple();return}
    if((p.wallDir&&!p.grounded)||p.roofGrip){p.charging=false;p.charge=p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=0;normalJump();return}
    if(p.airJumpReady&&!p.grounded&&p.coyote<=0){normalJump();return}
    p.jumpBuffer=0;p.chargeBuffer=0;p.charging=true;p.charge=0;
  }
  function fireCharge(held){
    if(!canJump())return false;
    const q=Math.min(Math.max(.32,held/1.25),p.energy/34);
    p.energy=Math.max(0,p.energy-q*34);if(q>0)p.staminaDelay=STAMINA_RECHARGE_DELAY;
    p.vy=-(500+q*350);p.grounded=false;p.coyote=0;
    p.jumpBuffer=p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=0;
    say(q>0?'Charged leap!':'No stamina for a charged leap.',q>0?.7:1.3);
    return true;
  }
  function launchJump(){
    if(p?.dismountInputLock)return;
    if((p?.wallDir&&!p.grounded)||p?.roofGrip){p.charging=false;p.charge=p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=0;return}
    if(!p?.charging&&!p?.chargeBuffer)return;
    const held=p.charge;
    p.charging=false;p.charge=p.chargeBuffer=0;
    if(!started||paused||ended||editorMode)return;
    if(!fireCharge(held)){p.queuedCharge=held;p.chargeReleaseBuffer=JUMP_BUFFER}
  }

  const GRAPPLE_MAX_RADIUS=90,GRAPPLE_LOCK_RADIUS=108,GRAPPLE_MIN_RADIUS=24,GRAPPLE_LATCH_TIME=.12;
  function latchEase(grip){const t=1-clamp((grip.latchTime||0)/GRAPPLE_LATCH_TIME,0,1);return 1-Math.pow(1-t,3)}
  function clearTonguePath(targetX,targetY){
    const startX=p.x,startY=p.y+18,steps=Math.ceil(Math.hypot(targetX-startX,targetY-startY)/6);
    for(let i=2;i<steps-1;i++){
      const t=i/steps,x=startX+(targetX-startX)*t,y=startY+(targetY-startY)*t;
      if(platforms.some(a=>solidTerrain(a)&&x>a.x+2&&x<a.x+a.w-2&&y>a.y+2&&y<a.y+a.h-2))return false;
    }
    return true;
  }
  function grappleTarget(){
    if(!started||paused||ended||editorMode||!p||p.grapple||p.grappleCooldown>0)return null;
    let best=null,nearest=GRAPPLE_LOCK_RADIUS;
    for(const pole of platforms)if(pole.kind==='swingPole'){
      const anchorX=pole.x+TILE/2,anchorY=pole.y+TILE/2,surface=waterSurfaceAt(anchorX);
      if(Number.isFinite(surface)&&surface-anchorY<p.h+GRAPPLE_MIN_RADIUS-12)continue;
      const distance=Math.hypot(anchorX-p.x,anchorY-(p.y+18));
      if(distance>=nearest||!clearTonguePath(anchorX,anchorY))continue;
      if(distance<nearest){nearest=distance;best={pole,distance}}
    }
    return best;
  }
  function waterSurfaceAt(x){
    let surface=Infinity;
    for(const a of platforms)if(a.kind==='waterBlock'&&x+p.w/2>a.x&&x-p.w/2<a.x+a.w)surface=Math.min(surface,a.y+TILE/2);
    for(const z of water)if(x+p.w/2>z.x&&x-p.w/2<z.x+z.w)surface=Math.min(surface,z.surface);
    return surface;
  }
  function swingLengthLimit(){return GRAPPLE_MAX_RADIUS}
  function tryGrapple(){
    const target=grappleTarget();if(!target)return false;
    const {pole,distance}=target;
    p.grapple={pole,length:Math.max(GRAPPLE_MAX_RADIUS,distance),latchTime:GRAPPLE_LATCH_TIME};
    p.face=pole.x+TILE/2>=p.x?1:-1;
    p.grappleAngle=Math.atan2(pole.y+TILE/2-(p.y+16),pole.x+TILE/2-p.x)-(p.face<0?Math.PI:0);
    p.flipTimer=0;p.airDash=null;p.spinActive=false;p.spinPending=false;
    p.grounded=false;p.coyote=0;p.tongue=0;p.jumpBuffer=p.chargeBuffer=p.chargeReleaseBuffer=0;p.charging=false;p.charge=0;
    say('Tongue latched! A/D swing · Space release.',2);return true;
  }
  function releaseGrapple(){
    if(!p?.grapple)return;
    p.flipFrom=0;p.flipTimer=.58;p.flipDir=-p.face;
    p.airJumpReady=true;p.airDash=null;
    p.grapple=null;p.grappleCooldown=.28;
    p.vx=clamp(p.vx,-500,500);p.vy=(Math.min(p.vy,-130)-90)*Math.sqrt(1.2);
    p.grounded=false;p.coyote=0;p.jumpBuffer=0;p.tongue=0;p.charging=false;p.charge=p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=0;p.dismountInputLock=true;
    for(let i=0;i<10;i++)particles.push({x:p.x+(Math.random()-.5)*22,y:p.y+16+(Math.random()-.5)*16,vx:p.vx*.17+(Math.random()-.5)*130,vy:p.vy*.12+(Math.random()-.5)*140,life:.35+Math.random()*.35,color:i%2?'#f4d887':'#efa3b4'});
    say('Tongue released! Tap W in the air to spin jump.',1.5);
  }
  function updateSwing(dt,axis){
    const grip=p.grapple;if(!grip)return false;
    if(!platforms.includes(grip.pole)){p.grapple=null;return false}
    const anchorX=grip.pole.x+TILE/2,anchorY=grip.pole.y+TILE/2;
    if(grip.latchTime>0){grip.latchTime=Math.max(0,grip.latchTime-dt);p.vx*=.8;p.vy=0;p.grounded=false;return true}
    const pulling=grip.length>GRAPPLE_MAX_RADIUS;
    grip.length=Math.max(GRAPPLE_MAX_RADIUS,grip.length-160*dt);
    p.vx=pulling?p.vx*.8:clamp(p.vx+axis*410*dt,-390,390);
    p.vy=Math.min(760,p.vy+1450*dt);
    const oldX=p.x,oldY=p.y;
    let nextX=p.x+p.vx*dt,nextY=p.y+p.vy*dt;
    let dx=nextX-anchorX,dy=nextY+18-anchorY,dist=Math.max(1,Math.hypot(dx,dy));
    if(dist>grip.length){
      const nx=dx/dist,ny=dy/dist;
      nextX=anchorX+nx*grip.length;nextY=anchorY+ny*grip.length-18;
      const radial=p.vx*nx+p.vy*ny;
      if(radial>0){p.vx=(p.vx-radial*nx)*.997;p.vy=(p.vy-radial*ny)*.997}
    }
    nextX=clamp(nextX,p.w/2,worldW-p.w/2);nextY=Math.max(-worldRise,nextY);
    const blocked=(x,y)=>platforms.some(a=>solidTerrain(a)&&!(a.kind==='ground'&&groundIsPit(a,x-p.w/2+2,x+p.w/2-2))&&x+p.w/2-2>a.x&&x-p.w/2+2<a.x+a.w&&y+p.h-2>a.y&&y+2<a.y+a.h)||platforms.some(a=>a.kind==='waterBlock'&&x+p.w/2-2>a.x&&x-p.w/2+2<a.x+a.w&&y+p.h>=a.y+TILE/2-2)||water.some(z=>x+p.w/2-2>z.x&&x-p.w/2+2<z.x+z.w&&y+p.h>=z.surface-2);
    const steps=Math.max(1,Math.ceil(Math.hypot(nextX-oldX,nextY-oldY)/5));let collided=false;
    for(let i=1;i<=steps;i++){
      const t=i/steps,x=oldX+(nextX-oldX)*t,y=oldY+(nextY-oldY)*t;
      if(blocked(x,y)){collided=true;break}
      p.x=x;p.y=y;
    }
    if(collided){p.vx*=.55;p.vy*=.55}
    const targetAngle=Math.atan2(anchorY-(p.y+16),anchorX-p.x)-(p.face<0?Math.PI:0);
    const turn=Math.atan2(Math.sin(targetAngle-p.grappleAngle),Math.cos(targetAngle-p.grappleAngle));
    p.grappleAngle+=turn*Math.min(1,dt*13);
    p.grounded=false;return true;
  }
  function circuitOf(a){const value=Number(a.circuit);return Number.isInteger(value)&&value>0?value:0}
  function resetCircuits(){circuitStates={};doorSlides=new WeakMap();for(const door of platforms)if(door.kind==='doorBlock'&&circuitStates[circuitOf(door)]===undefined)circuitStates[circuitOf(door)]=!!door.startOpen}
  function circuitOn(a){return !!circuitStates[circuitOf(a)]}
  function doorOpen(a){return a.kind==='doorBlock'&&circuitOn(a)}
  function toggleCircuit(a){const id=circuitOf(a);if(!id||!linkedDoorFor(a))return;const wasOn=!!circuitStates[id];for(const door of platforms)if(door.kind==='doorBlock'&&circuitOf(door)===id&&!doorSlides.has(door))doorSlides.set(door,wasOn?1:0);circuitStates[id]=!wasOn;for(let i=0;i<6;i++)particles.push({x:a.x+TILE/2,y:a.y+TILE/2,vx:(Math.random()-.5)*80,vy:(Math.random()-.5)*80,life:.3,color:circuitStates[id]?'#9ee67d':'#e07a68',size:2});say(circuitStates[id]?'SWITCH ON — DOOR OPEN':'SWITCH OFF — DOOR CLOSED',1.4)}
  const solidTerrain=a=>a.kind==='ground'||a.kind==='spikeBlock'||a.kind==='switchBlock'||a.kind==='doorBlock'&&!doorOpen(a)||SOLID_BLOCK_KINDS.has(a.kind);
  const playerSolidTerrain=a=>solidTerrain(a)&&a.kind!=='spikeBlock';
  function spikeTouchesPlayer(a,startX,startY){
    if(Math.max(startX,p.x)+p.w/2<a.x||Math.min(startX,p.x)-p.w/2>a.x+a.w||Math.max(startY,p.y)+p.h<a.y||Math.min(startY,p.y)>a.y+a.h)return false;
    const travel=Math.max(Math.abs(p.x-startX),Math.abs(p.y-startY)),steps=Math.max(1,Math.ceil(travel/4));
    const turn=((a.rotation||0)%4+4)%4,angle=turn*Math.PI/2,cos=Math.round(Math.cos(angle)),sin=Math.round(Math.sin(angle));
    for(let row=0;row<a.h;row+=TILE)for(let col=0;col<a.w;col+=TILE){
      const cx=a.x+col+TILE/2,cy=a.y+row+TILE/2;
      const polygon=[[-1,-9],[1,-9],[8,8],[-8,8]].map(([x,y])=>[cx+x*cos-y*sin,cy+x*sin+y*cos]);
      for(let step=0;step<=steps;step++){
        const t=step/steps,x=startX+(p.x-startX)*t,y=startY+(p.y-startY)*t;
        const left=x-p.w/2,right=x+p.w/2,top=y,bottom=y+p.h;
        if(right<cx-TILE/2||left>cx+TILE/2||bottom<cy-TILE/2||top>cy+TILE/2)continue;
        const box=[[left,top],[right,top],[right,bottom],[left,bottom]];
        let separated=false;
        for(let i=-2;i<polygon.length;i++){
          const axis=i===-2?[1,0]:i===-1?[0,1]:[polygon[(i+1)%polygon.length][1]-polygon[i][1],polygon[i][0]-polygon[(i+1)%polygon.length][0]];
          const projected=points=>points.map(point=>point[0]*axis[0]+point[1]*axis[1]);
          const spike=projected(polygon),frog=projected(box);
          if(Math.max(...spike)<Math.min(...frog)-.05||Math.max(...frog)<Math.min(...spike)-.05){separated=true;break}
        }
        if(!separated)return true;
      }
    }
    return false;
  }
  const groundIsPit=(a,left,right)=>a.kind==='ground'&&(platforms.some(q=>q.kind==='waterBlock'&&q.y<=a.y+1&&q.y+q.h>a.y&&right>q.x&&left<q.x+q.w)||water.some(q=>q.surface>=a.y-1&&right>q.x&&left<q.x+q.w));
  function updateAirDash(dt){
    const dash=p.airDash;if(!dash)return;
    if(!down('KeyW')||p.grounded||p.grapple||p.wallDir||p.stun>0){p.airDash=null;return}
    if(dash.remaining<=0)p.airDash=null;
  }
  function updatePlayer(dt){if(p.inv>0)p.inv-=dt;if(p.tongue>0)p.tongue-=dt;if(p.flipTimer>0)p.flipTimer=Math.max(0,p.flipTimer-dt);p.wallJumpTime=Math.max(0,p.wallJumpTime-dt);p.wallRegrabTime=Math.max(0,p.wallRegrabTime-dt);p.wallLeapPose=Math.max(0,p.wallLeapPose-dt);if(p.spinPending&&p.tongue<=0)startSpin();if(p.spinActive)p.spinTime+=dt;if(p.dismountInputLock&&!down('KeyW','TouchCharge'))p.dismountInputLock=false;if(p.stun>0){p.stun-=dt;p.vx*=.94}p.staminaDelay=Math.max(0,(p.staminaDelay||0)-dt);p.grappleCooldown=Math.max(0,(p.grappleCooldown||0)-dt);if(p.staminaDelay===0&&p.energy<100)p.energy=Math.min(100,p.energy+STAMINA_RECHARGE_RATE*dt)
    p.coyote=p.grounded?COYOTE_TIME:Math.max(0,p.coyote-dt);
    p.jumpBuffer=Math.max(0,p.jumpBuffer-dt);p.chargeBuffer=!p.wallDir&&!p.roofGrip&&!p.dismountInputLock&&(down('KeyW')&&down('ShiftLeft','ShiftRight')||down('TouchCharge'))?JUMP_BUFFER:Math.max(0,p.chargeBuffer-dt);p.chargeReleaseBuffer=Math.max(0,p.chargeReleaseBuffer-dt);
    if(p.jumpBuffer>0)tryWallJump();
    if(!p.grounded&&p.jumpBuffer>0&&p.coyote>0)tryNormalJump();
    updateAirDash(dt);const left=down('KeyA'),right=down('KeyD'),axis=(right?1:0)-(left?1:0);if(axis&&!p.airDash&&!p.grapple&&!p.flipTimer&&!p.wallJumpTime)p.face=axis;
    if(p.charging&&(down('KeyW')&&down('ShiftLeft','ShiftRight')||down('TouchCharge')))p.charge=Math.min(1.25,p.charge+dt);
    const spikeStartX=p.x,spikeStartY=p.y;
    if(!p.grapple||!updateSwing(dt,axis)){let speed=185;if(p.airDash?.phase==='dash')p.vx=p.airDash.dir*Math.min(AIR_DASH_SPEED,p.airDash.remaining/Math.max(dt,.001));else if(p.stun<=0&&!p.wallJumpTime)p.vx=axis*(p.roofGrip?105:speed);if(p.wallDir&&!p.grounded){p.vx=0;p.face=p.wallDir}
    if(p.roofGrip)p.vy=0;else if(!p.grounded)p.vy=p.airDash?.phase==='dash'?0:Math.min(760,p.vy+1450*dt);else if(p.vy>0)p.vy=0;
    const prevX=p.x,desiredX=clamp(prevX+p.vx*dt,p.w/2,worldW-p.w/2),verticalOverlap=a=>p.y<a.y+a.h&&p.y+p.h>a.y;
    let nextX=desiredX;if(p.vx>0){for(const a of platforms)if(playerSolidTerrain(a)&&!groundIsPit(a,desiredX-p.w/2,desiredX+p.w/2)&&verticalOverlap(a)&&prevX+p.w/2<=a.x+1&&desiredX+p.w/2>a.x)nextX=Math.min(nextX,a.x-p.w/2)}else if(p.vx<0){for(const a of platforms)if(playerSolidTerrain(a)&&!groundIsPit(a,desiredX-p.w/2,desiredX+p.w/2)&&verticalOverlap(a)&&prevX-p.w/2>=a.x+a.w-1&&desiredX-p.w/2<a.x+a.w)nextX=Math.max(nextX,a.x+a.w+p.w/2)}p.x=nextX;if(nextX!==desiredX)p.vx=0;if(p.airDash?.phase==='dash'){const dash=p.airDash,travel=Math.abs(p.x-prevX);dash.remaining=Math.max(0,dash.remaining-travel);dash.particleClock+=dt;while(dash.particleClock>=.03){dash.particleClock-=.03;particles.push({x:p.x-dash.dir*(16+Math.random()*8),y:p.y+16+(Math.random()-.5)*17,vx:-dash.dir*(65+Math.random()*95),vy:(Math.random()-.5)*65,life:.18+Math.random()*.14,color:Math.random()>.5?'#c8ed9c':'#85ceaa',size:2+Math.floor(Math.random()*2)})}if(nextX!==desiredX||travel<.5||dash.remaining<=0)p.airDash=null}
    if(p.roofGrip&&!platforms.some(a=>solidTerrain(a)&&Math.abs(a.y+a.h-p.y)<1.5&&hasRoofMossGrip(a,p.x-p.w/2,p.x+p.w/2)))p.roofGrip=false;
    const previousWallDir=p.wallDir;p.wallDir=0;p.wallKey=null;
    if(!p.grounded&&!p.roofGrip&&!p.wallRegrabTime){
      const directions=[previousWallDir,Math.sign(desiredX-prevX),p.face,1,-1].filter((dir,i,list)=>dir&&list.indexOf(dir)===i);
      for(const dir of directions){
        const wall=platforms.find(a=>playerSolidTerrain(a)&&!(a.kind==='ground'&&groundIsPit(a,p.x-p.w/2,p.x+p.w/2))&&Math.min(p.y+p.h,a.y+a.h)-Math.max(p.y,a.y)>=8&&Math.abs((dir>0?p.x+p.w/2-a.x:p.x-p.w/2-(a.x+a.w)))<1.5&&hasMossGrip(a,dir,p.y,p.y+p.h));
        if(wall){p.wallDir=dir;p.wallKey=`${dir}:${dir>0?wall.x:wall.x+wall.w}`;p.face=dir;p.vy=0;p.tongue=0;p.airDash=null;p.spinActive=false;p.spinPending=false;p.flipTimer=0;p.charging=false;p.charge=p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=0;break}
      }
    }
    if(p.wallDir&&!p.grounded){
      const climbDir=-axis*p.wallDir;
      if(climbDir){
        const targetY=clamp(p.y+climbDir*105*dt,-worldRise,H-p.h);
        const supported=platforms.some(a=>playerSolidTerrain(a)&&Math.min(targetY+p.h,a.y+a.h)-Math.max(targetY,a.y)>=8&&Math.abs((p.wallDir>0?p.x+p.w/2-a.x:p.x-p.w/2-(a.x+a.w)))<1.5&&hasMossGrip(a,p.wallDir,targetY,targetY+p.h));
        p.vy=supported?(targetY-p.y)/dt:0;
      }
    }
    if(p.roofGrip&&p.jumpBuffer>0){p.roofGrip=false;p.y+=2;p.vy=220;p.airJumpReady=true;p.jumpBuffer=p.chargeBuffer=p.chargeReleaseBuffer=0;p.charging=false;p.charge=p.queuedCharge=0;p.coyote=0;for(let i=0;i<5;i++)particles.push({x:p.x+(Math.random()-.5)*18,y:p.y-1,vx:(Math.random()-.5)*80,vy:20+Math.random()*50,life:.23,color:'#9ecd79',size:2})}
    if(p.jumpBuffer>0)tryWallJump();
    if(p.jumpBuffer>0)tryAirJump();
    const prevTop=p.y,prevBottom=p.y+p.h,nextY=p.y+p.vy*dt; p.y=Math.max(-worldRise,nextY);if(p.y!==nextY)p.vy=Math.max(0,p.vy);p.grounded=false;
    const horizontalOverlap=a=>p.x+p.w/2>a.x&&p.x-p.w/2<a.x+a.w;
    if(p.vy>=0){const landing=platforms.filter(a=>(playerSolidTerrain(a)||a.kind==='lily')&&!(a.kind==='ground'&&groundIsPit(a,p.x-p.w/2,p.x+p.w/2))&&horizontalOverlap(a)&&prevBottom<=a.y+5&&p.y+p.h>=a.y).sort((a,b)=>a.y-b.y)[0];if(landing){p.y=landing.y-p.h;p.vy=0;p.grounded=true}}
    if(p.grounded){p.wallDir=0;p.wallKey=null;p.wallJumpTime=p.wallRegrabTime=0;p.wallLeapPose=0;p.airJumpReady=false;p.roofGrip=false;p.airDash=null;p.spinActive=false;p.spinPending=false;p.coyote=COYOTE_TIME;if(!tryNormalJump()){if(p.chargeReleaseBuffer>0)fireCharge(p.queuedCharge);else if(p.chargeBuffer>0&&(down('KeyW')&&down('ShiftLeft','ShiftRight')||down('TouchCharge')))startCharge()}}
    else{const ceiling=platforms.filter(a=>playerSolidTerrain(a)&&!(a.kind==='ground'&&groundIsPit(a,p.x-p.w/2,p.x+p.w/2))&&horizontalOverlap(a)&&prevTop>=a.y+a.h-5&&p.y<=a.y+a.h).sort((a,b)=>(b.y+b.h)-(a.y+a.h))[0];if(ceiling){p.y=ceiling.y+ceiling.h;p.vy=0;if(hasRoofMossGrip(ceiling,p.x-p.w/2,p.x+p.w/2)){p.roofGrip=true;p.coyote=0;p.wallDir=0;p.wallKey=null;p.tongue=0;p.airDash=null;p.spinActive=false;p.spinPending=false;p.flipTimer=0;p.charging=false;p.charge=p.chargeBuffer=p.chargeReleaseBuffer=p.queuedCharge=0}}}
    }
    updateTongueSwitches();
    for(const a of platforms)if(a.kind==='spikeBlock'&&spikeTouchesPlayer(a,spikeStartX,spikeStartY)){damage(1,true,'spikes',Math.sign(p.x-(a.x+a.w/2))||1);return}for(const a of platforms)if(a.kind==='waterBlock'){const surface=a.y+TILE/2,overWater=p.x+p.w/2>a.x&&p.x-p.w/2<a.x+a.w;if(overWater&&p.y+p.h>=surface-2&&p.y<H){respawn('You touched deep water.');return}}for(const z of water)if(p.x>z.x+8&&p.x<z.x+z.w-8&&p.y+p.h>z.surface+2){respawn('The deep water pulled you under.');return}if(p.y>H+200){respawn('You fell beyond the trail.');return}
    p.refillCd=Math.max(0,p.refillCd-dt);if(refillSpot&&Math.abs(p.x-refillSpot.x)<22&&p.refillCd<=0){refill(false);p.refillCd=8;say('Refill station: energy and gear restored.',1.6)}
    for(const spot of checkpoints)if(!spot.active&&Math.abs(p.x-spot.x)<24&&Math.abs(p.y+p.h/2-(spot.y-9))<36){spot.active=true;checkpoint=spot;refill(true);say('FLOWER CHECKPOINT — safe ground, for now.',3)}
    if(boss.x<worldW&&boss.x-p.x<390&&!boss.dead)boss.active=true;if(p.x+p.w/2>=goalX()&&!ended){ended=true;paused=false;editorMode=false;editorUI.classList.add('hidden');editorToggle.classList.add('hidden');gameShell.classList.remove('editing');document.getElementById('end-eyebrow').textContent='LEVEL COMPLETE';document.getElementById('end-title').textContent='YOU WIN!';document.getElementById('end-message').textContent='The frog reached the end flag and made it through the wild.';endUI.classList.remove('hidden')}
  }
  const WASP_FIRE_INTERVAL=3.6/1.3,WASP_SPREAD_COUNT=5;
  function sightBlocked(x1,y1,x2,y2){
    const dx=x2-x1,dy=y2-y1;
    return platforms.some(a=>{
      if(!solidTerrain(a)||a.kind==='netBlock')return false;
      let near=0,far=1;
      for(const [start,delta,min,max] of [[x1,dx,a.x,a.x+a.w],[y1,dy,a.y,a.y+a.h]]){
        if(Math.abs(delta)<.0001){if(start<=min||start>=max)return false;continue}
        const t1=(min-start)/delta,t2=(max-start)/delta;
        near=Math.max(near,Math.min(t1,t2));far=Math.min(far,Math.max(t1,t2));
        if(near>=far)return false;
      }
      return far>0&&near<1;
    });
  }
  function moveFoxVertical(e,dt){
    const previousBottom=e.y+e.h/2;
    e.vy=Math.min(760,(e.vy||0)+1450*dt);e.y+=e.vy*dt;
    const support=platforms.filter(a=>(solidTerrain(a)||a.kind==='lily')&&!(a.kind==='ground'&&groundIsPit(a,e.x-e.w/2+2,e.x+e.w/2-2))&&e.x+e.w/2-2>a.x&&e.x-e.w/2+2<a.x+a.w&&previousBottom<=a.y+3&&e.y+e.h/2>=a.y).sort((a,b)=>a.y-b.y)[0];
    if(support){e.y=support.y-e.h/2;e.vy=0}
    if(e.y-e.h/2>H+120){e.hp=0;e.faint=true}
  }
  const SNAKE_SIGHT_WIDTH=12*TILE,SNAKE_GRAVITY=1330;
  function snakeJumpMaxBlocks(e){return Math.max(1,Math.floor((e.surface+8+worldRise-e.h/2)/TILE))}
  function snakeJumpBlocks(e){return clamp(Math.round(Number.isFinite(e.jumpHeight)?e.jumpHeight:6),1,snakeJumpMaxBlocks(e))}
  function snakeCanSee(e){return p.x+p.w/2>e.x-SNAKE_SIGHT_WIDTH/2&&p.x-p.w/2<e.x+SNAKE_SIGHT_WIDTH/2&&p.y<e.surface+8&&p.y+p.h>-worldRise}
  function updateEnemies(dt){for(const e of enemies){if(e.hp<=0||e.faint||e.x<0||e.x>=worldW)continue;const oldX=e.x,oldY=e.y;e.flash=Math.max(0,(e.flash||0)-dt);if(e.knocked){updateKnockedEnemy(e,dt);continue}if(e.flipped){updateFlippedEnemy(e,dt);continue}if(e.stun>0){e.stun-=dt;if(e.type==='fox')moveFoxVertical(e,dt);continue}if(safe(e.x,e.y)&&e.type!=='fox'){e.swoop=0;if(e.type==='snake'){e.state='idle';e.y=e.surface+8;e.vy=0}else{e.lunge=0;e.state='patrol'}continue}
    if(e.type==='fox'){
      e.state='patrol';e.sprint=false;
      if(safe(e.x,e.y)){const flower=checkpoints.filter(spot=>spot.active).sort((a,b)=>Math.abs(e.x-a.x)-Math.abs(e.x-b.x))[0];e.dir=e.x<flower.x?-1:1;}
      const dir=e.dir||1,target=e.x+dir*58*dt;
      const blocks=platforms.filter(a=>solidTerrain(a)&&Math.min(e.y+e.h/2,a.y+a.h)-Math.max(e.y-e.h/2,a.y)>=12&&target+e.w/2>a.x&&target-e.w/2<a.x+a.w&&(dir>0?e.x<=a.x+a.w/2:e.x>=a.x+a.w/2));
      const wall=blocks.sort((a,b)=>dir>0?a.x-b.x:b.x+b.w-a.x-a.w)[0];
      const edge=target-e.w/2<0||target+e.w/2>worldW;
      const protectedRoom=checkpoint?.active&&!safe(e.x,e.y)&&safe(target,e.y);
      if(wall){e.x=dir>0?Math.min(e.x,wall.x-e.w/2):Math.max(e.x,wall.x+wall.w+e.w/2);e.dir=-dir}
      else if(edge||protectedRoom)e.dir=-dir;
      else e.x=target;
      moveFoxVertical(e,dt);
      if(box({x:p.x,y:p.y+p.h/2,w:p.w,h:p.h},e))damage(22,false,'predator',Math.sign(p.x-e.x)||1)
    }
    else if(e.type==='snake'){
      e.cool=Math.max(0,e.cool-dt);
      if(e.state==='idle'){
        e.y=e.surface+8;
        if(snakeCanSee(e)&&e.cool<=0){e.state='tell';e.tell=.48}
      }else if(e.state==='tell'){
        e.y=e.surface+8;e.tell-=dt;
        if(e.tell<=0){e.state='jump';e.vy=-Math.sqrt(2*SNAKE_GRAVITY*snakeJumpBlocks(e)*TILE);for(let i=0;i<5;i++)particles.push({x:e.x,y:e.surface,vx:(Math.random()-.5)*100,vy:-35-Math.random()*70,life:.38,color:'#8ed8c8'})}
      }else if(e.state==='jump'){
        e.y=Math.max(-worldRise+e.h/2,e.y+e.vy*dt+SNAKE_GRAVITY*dt*dt/2);e.vy+=SNAKE_GRAVITY*dt;if(e.y<=-worldRise+e.h/2&&e.vy<0)e.vy=0;
        if(e.y>e.surface+8){e.state='idle';e.y=e.surface+8;e.vy=0;e.cool=1.35;for(let i=0;i<4;i++)particles.push({x:e.x,y:e.surface,vx:(Math.random()-.5)*85,vy:-25-Math.random()*55,life:.32,color:'#8ed8c8'})}
      }
      if(e.state==='jump'&&box({x:p.x,y:p.y+p.h/2,w:p.w,h:p.h},e))damage(30,true,'predator',Math.sign(p.x-e.x)||1)
    }
    else if(e.type==='eagle'){
      e.cool=Math.max(0,e.cool-dt);e.phase+=dt;
      if(e.swoop>0){e.swoop-=dt;e.x+=(e.targetX-e.x)*Math.min(1,dt*2.15);e.y+=(e.targetY-e.y)*Math.min(1,dt*2.15);if(e.swoop<=0){e.cool=7.2;e.rise=1.45}}
      else if(e.rise>0){e.rise-=dt;e.x+=(e.home-e.x)*Math.min(1,dt*1.65);e.y+=(e.homeY-e.y)*Math.min(1,dt*1.65);if(e.rise<=0)e.cool=Math.max(e.cool,1.2)}
      else{e.x=e.home+Math.sin(e.phase*.42)*58;e.y=e.homeY+Math.sin(e.phase*.85)*14;const dx=p.x-e.x;if(e.cool<=0&&Math.abs(dx)<250&&p.y>e.y+18){e.swoop=1.05;e.targetX=clamp(p.x,e.home-125,e.home+125);e.targetY=clamp(p.y+p.h/2,320,425)}}
      if(box({x:p.x,y:p.y+p.h/2,w:p.w,h:p.h},e)){damage(25,false,'eagle',Math.sign(p.x-e.x)||1);e.swoop=0;e.rise=1.45;e.cool=7.2}
    }
    else if(e.type==='wasp'){
      if(e.recovering){e.y+=(e.homeY-e.y)*Math.min(1,dt*3.2);e.fire=Math.max(e.fire||0,1.5);if(Math.abs(e.y-e.homeY)<2){e.y=e.homeY;e.recovering=false}continue}
      e.y=e.homeY+Math.sin(time*1.5+e.home)*12;e.fire-=dt;
      const dx=p.x-e.x,dy=p.y+p.h/2-e.y,visible=Math.abs(dx)<440&&Math.abs(dy)<205&&!sightBlocked(e.x,e.y+8,p.x,p.y+p.h/2);
      if(visible&&e.fire<=0){e.fire=WASP_FIRE_INTERVAL;e.dir=Math.sign(dx)||1;const speed=195;shots.push({x:e.x,y:e.y+8,vx:e.dir*speed,vy:clamp(dy*.45,-75,75),r:6,life:3,homing:true,burst:false,owner:e.editorId})}
    }
    if(platforms.some(a=>(a.kind==='netBlock'||a.kind==='doorBlock'&&!doorOpen(a))&&e.x+e.w/2>a.x&&e.x-e.w/2<a.x+a.w&&e.y+e.h/2>a.y&&e.y-e.h/2<a.y+a.h)){e.x=oldX;e.y=oldY;if(e.type==='fox')e.dir=-(e.dir||1);if(e.type==='snake'&&e.state==='jump')e.vy=Math.min(0,e.vy)}
  }}
  function updateBoss(dt){if(boss.dead||boss.x>=worldW||(!boss.active&&p.x<Math.min(3040,boss.x-390)))return;boss.active=true;boss.flash=Math.max(0,boss.flash-dt);boss.face=p.x<boss.x?-1:1;boss.timer-=dt;
    if(boss.mode==='idle'&&boss.timer<=0){boss.mode='tell';boss.timer=.72;boss.cycle=(boss.cycle+1)%3;boss.attack=['charge','swipe','spores'][boss.cycle];say(boss.attack==='charge'?'The bear lowers its shoulder!':boss.attack==='swipe'?'The bear winds up a claw!':'The bear shakes loose a shower of stones!',.8)}
    else if(boss.mode==='tell'&&boss.timer<=0){if(boss.attack==='charge'){boss.mode='charge';boss.timer=.72;boss.vx=boss.face*410}else if(boss.attack==='swipe'){boss.mode='swipe';boss.timer=.42;if(Math.abs(p.x-boss.x)<128&&Math.abs(p.y+p.h/2-bearCenter())<90)damage(30,false,'boss',-boss.face)}else{boss.mode='recover';boss.timer=1.05;for(let i=-1;i<=1;i++)shots.push({x:boss.x-14,y:boss.y+boss.h*.45,vx:(p.x<boss.x?-1:1)*(230+i*55),vy:-120+Math.abs(i)*40,r:9,life:3,heavy:true})}}
    else if(boss.mode==='charge'){const oldX=boss.x;boss.x=clamp(boss.x+boss.vx*dt,3270,3780);const barrier=platforms.find(a=>(a.kind==='netBlock'||a.kind==='doorBlock'&&!doorOpen(a))&&boss.x+boss.w/2>a.x&&boss.x-boss.w/2<a.x+a.w&&boss.y+boss.h>a.y&&boss.y<a.y+a.h);if(barrier){boss.x=boss.vx>0?Math.min(oldX,barrier.x-boss.w/2):Math.max(oldX,barrier.x+barrier.w+boss.w/2);boss.mode='recover';boss.timer=1;boss.vx=0}if(box({x:p.x,y:p.y+p.h/2,w:p.w,h:p.h},{x:boss.x,y:bearCenter(),w:boss.w,h:boss.h}))damage(34,false,'boss',Math.sign(p.x-boss.x)||1);if(boss.timer<=0){boss.mode='recover';boss.timer=1;boss.vx=0}}
    else if((boss.mode==='recover'||boss.mode==='swipe')&&boss.timer<=0){boss.mode='idle';boss.timer=1}
    if(boss.mode!=='charge'&&boss.mode!=='tell'&&box({x:p.x,y:p.y+p.h/2,w:p.w,h:p.h},{x:boss.x,y:bearCenter(),w:boss.w,h:boss.h}))damage(18,false,'boss',Math.sign(p.x-boss.x)||1)
  }
  function shotHitsGround(x,y,r){return platforms.some(a=>a.kind==='ground'&&x+r>a.x&&x-r<a.x+a.w&&y+r>a.y&&y-r<a.y+a.h)}
  function shotHitsBlock(x,y,r){return platforms.some(a=>a.kind!=='netBlock'&&(solidTerrain(a)||a.kind==='lily')&&x+r>a.x&&x-r<a.x+a.w&&y+r>a.y&&y-r<a.y+a.h)}
  function updateShots(dt){for(let i=shots.length-1;i>=0;i--){let s=shots[i];s.life-=dt;
      if(s.burst){
        // Burst darts travel in straight radial paths and dissolve after a short distance.
        const step=Math.hypot(s.vx,s.vy)*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.distance=(s.distance||0)+step;
        if(s.distance>=s.maxDistance||s.life<=0){shots.splice(i,1);continue}
      }else{
        if(s.homing){let dx=p.x-s.x,dy=p.y+p.h/2-s.y,len=Math.max(1,Math.hypot(dx,dy));s.vx+=(dx/len*250-s.vx)*dt*1.05;s.vy+=(dy/len*250-s.vy)*dt*1.05}
        const oldX=s.x,oldY=s.y,nextX=oldX+s.vx*dt,nextY=oldY+s.vy*dt;
        if(s.homing&&shotHitsGround(nextX,nextY,s.r)){burst(s.x,s.y,WASP_SPREAD_COUNT,s.owner);shots.splice(i,1);continue}
        if(s.homing){
          if(shotHitsBlock(nextX,oldY,s.r)||shotHitsBlock(oldX,nextY,s.r)){burst(s.x,s.y,WASP_SPREAD_COUNT,s.owner);shots.splice(i,1);continue}
          s.x=nextX;s.y=nextY;
        }
        else{s.x=nextX;s.y=nextY}
        if(safe(s.x,s.y)){shots.splice(i,1);continue}
        if(s.y>470||(s.life<=0&&!s.homing)||s.x<0||s.x>worldW){if(s.homing)burst(s.x,s.y,WASP_SPREAD_COUNT,s.owner);shots.splice(i,1);continue}
        if(Math.abs(p.x-s.x)<p.w/2+s.r&&Math.abs(p.y+p.h/2-s.y)<p.h/2+s.r){damage(s.heavy?24:17,false,'wasp',Math.sign(p.x-s.x)||1);if(s.homing)burst(s.x,s.y,WASP_SPREAD_COUNT,s.owner);shots.splice(i,1);continue}
      }
      if(Math.abs(p.x-s.x)<p.w/2+s.r&&Math.abs(p.y+p.h/2-s.y)<p.h/2+s.r){damage(s.heavy?24:17,false,'wasp',Math.sign(p.x-s.x)||1);shots.splice(i,1)}
    }
    for(let i=friendly.length-1;i>=0;i--){const s=friendly[i];s.life-=dt;const fromX=s.x,fromY=s.y,steps=Math.max(1,Math.ceil(Math.hypot(s.vx*dt,s.vy*dt)/4));let hit=s.life<=0;
      for(let step=1;step<=steps&&!hit;step++){
        s.x=fromX+s.vx*dt*step/steps;s.y=fromY+s.vy*dt*step/steps;
        if(s.x<0||s.x>worldW||s.y>H+40||s.y<-worldRise-40){hit=true;break}
        const sw=platforms.find(a=>a.kind==='switchBlock'&&s.x+s.r>a.x&&s.x-s.r<a.x+a.w&&s.y+s.r>a.y&&s.y-s.r<a.y+a.h);
        if(sw){if(!s.switchHits?.has(sw)){toggleCircuit(sw);s.switchHits?.add(sw)}hit=true;break}
        for(const e of enemies)if(e.hp>0&&!e.faint&&!e.knocked&&Math.abs(e.x-s.x)<e.w/2+s.r&&Math.abs(e.y-s.y)<e.h/2+s.r){flipEnemy(e);hit=true;break}
        if(hit)break;
        if(!boss.dead&&boss.active&&Math.abs(boss.x-s.x)<boss.w/2+s.r&&Math.abs(bearCenter()-s.y)<boss.h/2+s.r){hurtBoss(s.damage);hit=true;break}
        if(platforms.some(a=>a.kind!=='netBlock'&&(solidTerrain(a)||a.kind==='lily')&&!(a.kind==='ground'&&groundIsPit(a,s.x-s.r,s.x+s.r))&&s.x+s.r>a.x&&s.x-s.r<a.x+a.w&&s.y+s.r>a.y&&s.y-s.r<a.y+a.h))hit=true;
      }
      if(hit)friendly.splice(i,1)
    }
  }
  function burst(x,y,n,owner){for(let a=0;a<n;a++){let q=a*Math.PI*2/n;shots.push({x,y,vx:Math.cos(q)*128.7,vy:Math.sin(q)*128.7,r:5,life:2,distance:0,maxDistance:195,fadeStart:140,burst:true,owner})}}
  function updateRest(dt){for(const f of flies){f.t+=dt;f.y=f.b+Math.sin(f.t*2)*6}for(const door of platforms)if(door.kind==='doorBlock'){const target=doorOpen(door)?1:0,slide=doorSlides.has(door)?doorSlides.get(door):target;doorSlides.set(door,clamp(slide+Math.sign(target-slide)*dt*4,0,1))}for(let i=particles.length-1;i>=0;i--){let a=particles[i];a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=90*dt;if(a.life<=0)particles.splice(i,1)}}
  function update(dt){time+=dt;if(msgTime>0)msgTime-=dt;if(p.deathTimer>0){p.deathTimer-=dt;updateRest(dt);if(p.deathTimer<=0)finishRespawn();return}abilities();updatePlayer(dt);if(p.deathTimer>0){updateRest(dt);return}if(ended)return;updateEnemies(dt);if(p.deathTimer>0){updateRest(dt);return}updateBoss(dt);if(p.deathTimer>0){updateRest(dt);return}updateShots(dt);updateRest(dt);cam=clamp(p.x-W*.38,0,maxCameraX());camY=clamp(p.y-H*.45,-worldRise,0)}
  const forestRect=(x,y,w,h)=>ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  function drawPine(x,top,shade){
    ctx.fillStyle=shade[0];forestRect(x-4,top+35,8,H-top-35);
    ctx.fillStyle=shade[1];forestRect(x-9,top+6,18,25);forestRect(x-17,top+25,34,24);forestRect(x-25,top+48,50,28);forestRect(x-31,top+72,62,25);
    ctx.fillStyle=shade[2];forestRect(x-6,top+12,10,13);forestRect(x-14,top+33,13,12);forestRect(x+3,top+55,15,11);
  }
  function drawBroadleaf(x,top,seed,depth){
    const size=depth===2?1.25:1,wide=Math.round((92+(seed%3)*14)*size),trunk=depth===2?24:17;
    const bark=depth===2?['#4e3b2d','#75513a','#312d29']:['#665442','#897052','#4a4538'];
    ctx.fillStyle=bark[0];forestRect(x-trunk/2,top+37,trunk,H-top-37);
    ctx.fillStyle=bark[1];forestRect(x-trunk/2+4,top+47,4,H-top-47);
    ctx.fillStyle=bark[2];forestRect(x+trunk/2-4,top+50,3,H-top-50);
    ctx.fillStyle=bark[0];forestRect(x-wide*.36,top+56,wide*.42,9);forestRect(x+4,top+70,wide*.36,8);
    const season={autumn:depth===2?['#6c3b31','#a65337','#cc793d','#e5a451']:['#8b5034','#bc6838','#de9248','#f2bf64'],snow:depth===2?['#456a70','#688d89','#bad5c5','#e6f4da']:['#537e81','#8db5ae','#d5e6d3','#f5f6e4'],desert:depth===2?['#5d6650','#7f8152','#a9a46a','#c7b981']:['#78805c','#969565','#b8ac72','#d2bf87']}[backgroundTheme];const [dark,leaf,light,glow]=season||[depth===2?'#254a39':'#3c6d59',depth===2?'#326949':'#568b6a',depth===2?'#52925c':'#78aa76',depth===2?'#7aaa65':'#9cbb82'];
    const offset=(seed%3-1)*8;
    ctx.fillStyle=dark;
    forestRect(x-wide/2-14,top+37,wide+28,42);forestRect(x-wide/2-3,top+12,wide+6,58);forestRect(x-wide/2+24,top-10,wide-48,37);
    forestRect(x-wide/2-23,top+52,43,19);forestRect(x+wide/2-20,top+49,39,22);
    ctx.fillStyle=leaf;
    forestRect(x-wide/2-9,top+32,wide+13,33);forestRect(x-wide/2+2,top+9,wide-3,43);forestRect(x-wide/2+26,top-8,wide-52,23);
    forestRect(x-wide/2-17,top+48,31,14);forestRect(x+wide/2-16,top+44,29,17);
    ctx.fillStyle=light;
    forestRect(x-wide/2+10+offset,top+14,34,11);forestRect(x+wide/2-44,top+28,33,12);forestRect(x-wide/2-8,top+44,23,8);
    ctx.fillStyle=glow;
    forestRect(x-wide/2+23+offset,top+8,19,4);forestRect(x+wide/2-35,top+35,21,5);
    ctx.fillStyle=dark;forestRect(x-wide/2+30,top+61,27,7);forestRect(x+wide/2-31,top+63,20,7);
  }
  function nestTree(n){const x=Math.round(n.x-cam),y=Math.round(n.y);if(x<-120||x>W+120)return;drawBroadleaf(x,y-116,7,2);ctx.fillStyle='#68472f';forestRect(x-8,y-2,56,10);forestRect(x+31,y-17,9,17);ctx.fillStyle='#a57745';forestRect(x-19,y-5,40,5);ctx.fillStyle='#3d3029';forestRect(x-15,y+1,30,6);ctx.fillStyle='#d6b879';forestRect(x-4,y-13,9,8)}

  function drawCactus(x,top){ctx.fillStyle='#446a54';forestRect(x-7,top,14,H-top);forestRect(x-24,top+47,17,12);forestRect(x-24,top+24,9,34);forestRect(x+7,top+69,21,11);forestRect(x+18,top+39,10,36);ctx.fillStyle='#78a174';forestRect(x-4,top+6,3,H-top-8);forestRect(x-21,top+28,3,25);forestRect(x+23,top+43,3,27)}
  function themedBackground(){
    const theme=backgroundTheme,desert=theme==='desert',snow=theme==='snow',autumn=theme==='autumn';
    const sky=ctx.createLinearGradient(0,0,0,H),colors=desert?['#735369','#d9916b','#f4c991']:snow?['#526b86','#9dbcc8','#dbe8df']:['#475d6d','#9b8c78','#e8bd83'];
    sky.addColorStop(0,colors[0]);sky.addColorStop(.55,colors[1]);sky.addColorStop(1,colors[2]);ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const sunX=desert?740-cam*.025:autumn?755-cam*.028:760-cam*.025;
    ctx.fillStyle=desert?'#ffdf9c':snow?'#f0f7e8':'#f5d18e';forestRect(sunX,65,68,68);
    ctx.fillStyle=desert?'rgba(255,231,163,.17)':snow?'rgba(231,249,240,.13)':'rgba(255,211,137,.13)';forestRect(sunX-14,51,96,96);
    const ridgeOffset=cam*.07;ctx.fillStyle=desert?'#bd8264':snow?'#90abb4':'#a77966';
    for(let i=Math.floor(ridgeOffset/190)-2;i<Math.ceil((ridgeOffset+W)/190)+2;i++){const x=i*190-ridgeOffset,peak=(desert?260:240)+(i%3+3)%3*22;forestRect(x-34,peak+28,231,H-peak-28);forestRect(x-16,peak+9,170,28);forestRect(x+22,peak,117,14)}
    if(desert){
      const far=cam*.14;ctx.fillStyle='#db9e6d';for(let i=Math.floor(far/280)-2;i<Math.ceil((far+W)/280)+2;i++){const x=i*280-far,top=226+(i%4+4)%4*15;forestRect(x+14,top,135,H-top);forestRect(x+2,top+19,162,H-top-19);ctx.fillStyle='#a9705d';forestRect(x+33,top+17,66,7);ctx.fillStyle='#db9e6d'}
      ctx.fillStyle='#e7b47d';forestRect(0,366,W,48);ctx.fillStyle='#f1c68c';for(let i=0;i<Math.ceil(W/72)+2;i++){const x=i*72-(cam*.19%72);forestRect(x,354+(i%3)*6,90,15)}
      const near=cam*.37;for(let i=Math.floor(near/215)-2;i<Math.ceil((near+W)/215)+2;i++){const x=i*215-near+40,top=193+(i%3+3)%3*27;drawCactus(Math.round(x),top)}
    }else{
      const far=cam*.17,back=snow?['#64848d','#8cb2b4','#d8ebe2']:['#776a5b','#9a815f','#c4a878'];
      for(let i=Math.floor(far/116)-2;i<Math.ceil((far+W)/116)+2;i++){const x=i*116-far,top=205-(i%4+4)%4*14;drawPine(Math.round(x),top,back)}
      ctx.fillStyle=snow?'rgba(237,250,243,.38)':'rgba(246,206,142,.12)';forestRect(0,363,W,30);
      const near=cam*.43,front=snow?['#385d67','#628c8d','#f0f7e9']:['#67533e','#986a3d','#d38b47'];
      for(let i=Math.floor(near/175)-2;i<Math.ceil((near+W)/175)+2;i++){const x=i*175-near+24,top=139+(i%3+3)%3*24;drawPine(Math.round(x),top,front);if(autumn&&i%2===0)drawBroadleaf(Math.round(x+83),top+22,(i*7+19)%11,1)}
      if(snow){ctx.fillStyle='rgba(250,255,250,.62)';for(let i=0;i<24;i++){const x=(i*163-cam*.08)%W,y=55+(i*71)%300;forestRect(x,y,3,3)}}
    }
    for(const n of nests)nestTree(n);
  }
  function background(){if(backgroundTheme!=='forest'){themedBackground();return}
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#233f48');sky.addColorStop(.55,'#5f8c87');sky.addColorStop(1,'#a9bd98');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(236,222,163,.14)';forestRect(730-cam*.035,70,82,82);ctx.fillStyle='rgba(251,236,190,.12)';forestRect(747-cam*.035,87,48,48);
    // Continuous misted ridges; parallax is tied to world distance, never frame count.
    const ridgeOffset=cam*.055,step=220;ctx.fillStyle='#71978d';for(let i=Math.floor(ridgeOffset/step)-2;i<Math.ceil((ridgeOffset+W)/step)+2;i++){const x=i*step-ridgeOffset,peak=250+(((i*13)%4+4)%4)*14;forestRect(x-55,peak+30,step+65,H-peak-30);forestRect(x-30,peak+14,step+14,29);forestRect(x+8,peak,step-57,23)}
    ctx.fillStyle='rgba(198,220,197,.11)';forestRect(0,330,W,44);
    for(const layer of [{par:.12,step:116,base:208,colors:['#527568','#638e7b','#84a998']},{par:.2,step:134,base:178,colors:['#416859','#527f65','#76a580']}]){const offset=cam*layer.par;for(let i=Math.floor(offset/layer.step)-2;i<=Math.ceil((offset+W)/layer.step)+2;i++){const x=i*layer.step-offset,top=layer.base-(((i*17)%5+5)%5)*17;drawPine(Math.round(x),top,layer.colors)}}
    ctx.fillStyle='rgba(174,207,183,.09)';forestRect(0,365,W,30);
    for(const layer of [{par:.28,step:238,top:156,depth:1},{par:.48,step:300,top:106,depth:2}]){const offset=cam*layer.par;for(let i=Math.floor(offset/layer.step)-2;i<=Math.ceil((offset+W)/layer.step)+2;i++){const seed=((i*29+layer.depth*13)%11+11)%11,x=i*layer.step-offset+((seed%3)-1)*23;drawBroadleaf(Math.round(x),layer.top+(seed%4)*23,seed,layer.depth)}}
    for(const n of nests)nestTree(n);
  }
  function flower(x,y,active){ctx.fillStyle='#41723e';ctx.fillRect(x-2,y-17,4,19);ctx.fillStyle=active?'#d88cb3':'#debd6d';for(let i=0;i<6;i++){let a=i*Math.PI/3;ctx.fillRect(x+Math.round(Math.cos(a)*7)-3,y-21+Math.round(Math.sin(a)*6)-3,6,6)}ctx.fillStyle='#f7e6b0';ctx.fillRect(x-3,y-24,6,6);if(active){ctx.globalAlpha=.09+Math.sin(time*4)*.02;ctx.fillStyle='#bbd57a';ctx.beginPath();ctx.arc(x,y-12,FLOWER_SAFE_RADIUS,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#fff2bf';ctx.font='10px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='center';ctx.fillText('SAFE FLOWER',x,y-39)}}
  function station(x){ctx.fillStyle='#775b3b';ctx.fillRect(x-11,408,22,32);ctx.fillStyle='#99bd65';ctx.fillRect(x-17,402,34,7);ctx.fillStyle='#d9d978';ctx.fillRect(x-5,391,10,11);ctx.fillStyle='#213530';ctx.fillRect(x-5,414,10,8);ctx.fillStyle='#d7e2bc';ctx.font='9px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='center';ctx.fillText('REFILL',x,386)}
  function goal(x){ctx.fillStyle='#d8d591';ctx.fillRect(x,318,3,122);ctx.fillStyle='#d46a52';ctx.fillRect(x+3,320,62,29);ctx.fillStyle='#f1d68b';ctx.fillRect(x+3,320,7,29);ctx.fillStyle='#f4e6bc';ctx.font='9px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='center';ctx.fillText('FREEDOM',x+33,338)}
  function worldDecor(){for(const f of flies){let x=f.x-cam;if(x>-20&&x<W+20){ctx.fillStyle='#202c2a';ctx.fillRect(x-5,f.y,10,5);ctx.fillStyle='#e2dfaa';ctx.fillRect(x-2,f.y-4,4,4);ctx.fillStyle='#c5d8cf';ctx.fillRect(x-8,f.y-3,4,3);ctx.fillRect(x+4,f.y-3,4,3)}}}

  const MATERIAL_COLORS={
    grayBlocks:['#6b7679','#899396','#b5bfbd','#46565a','#d7d9ca'],
    woodBlocks:['#74482d','#966137','#c28a54','#4c3428','#d3a16a'],
    mossStone:['#52675b','#688476','#9db497','#354e45','#a4c875'],
    copperStone:['#895746','#b87453','#e1a073','#5d3b37','#d58458'],
    sandStone:['#b89762','#d4b276','#f2d69a','#806947','#f6e7b3'],
    iceStone:['#78a9b6','#a6d3da','#e5f4e9','#527b91','#f6ffff'],
    basaltBlock:['#383f48','#56606a','#889398','#242d35','#b0ac9b'],
    darkWood:['#493c34','#654d3c','#91694a','#302d2b','#b58c5d'],
    brickBlock:['#8b4d42','#b96a50','#d48d68','#593931','#e1b28b'],
    logBlock:['#63432f','#94673d','#c4935b','#3f332b','#e3b77c'],
    leafBlock:['#356b42','#5f9850','#91c66c','#28563a','#badb89']
  };
  function drawMaterialTile(kind,x,y){
    if(kind==='netBlock'){ctx.fillStyle='#34474a';ctx.fillRect(x,y,18,2);ctx.fillRect(x,y+16,18,2);ctx.fillRect(x,y,2,18);ctx.fillRect(x+16,y,2,18);ctx.fillStyle='#9db2aa';for(let k=4;k<16;k+=4){ctx.fillRect(x+k,y+2,1,14);ctx.fillRect(x+2,y+k,14,1)}ctx.fillStyle='#d8e4ce';ctx.fillRect(x+4,y+4,2,2);ctx.fillRect(x+12,y+12,2,2);return}
    const c=MATERIAL_COLORS[kind]||MATERIAL_COLORS.grayBlocks;
    ctx.fillStyle=c[3];ctx.fillRect(x,y,TILE,TILE);
    ctx.fillStyle=c[0];ctx.fillRect(x+1,y+1,16,16);
    ctx.fillStyle=c[1];ctx.fillRect(x+2,y+2,13,12);
    ctx.fillStyle=c[2];ctx.fillRect(x+2,y+2,12,2);ctx.fillRect(x+2,y+2,2,11);
    ctx.fillStyle=c[3];ctx.fillRect(x+15,y+4,2,13);ctx.fillRect(x+4,y+15,13,2);
    if(kind==='woodBlocks'||kind==='darkWood'||kind==='logBlock'){
      ctx.fillStyle=c[3];ctx.fillRect(x+3,y+8,12,2);ctx.fillRect(x+9,y+2,2,7);
      ctx.fillStyle=c[4];ctx.fillRect(x+4,y+5,4,2);ctx.fillRect(x+11,y+11,3,2);
    }else if(kind==='brickBlock'){
      ctx.fillStyle=c[3];ctx.fillRect(x+2,y+9,14,2);ctx.fillRect(x+8,y+2,2,7);ctx.fillRect(x+5,y+11,2,5);
      ctx.fillStyle=c[4];ctx.fillRect(x+3,y+5,3,2);ctx.fillRect(x+11,y+12,3,2);
    }else if(kind==='sandStone'){
      ctx.fillStyle=c[0];ctx.fillRect(x+3,y+7,12,2);ctx.fillRect(x+5,y+12,8,1);
      ctx.fillStyle=c[4];ctx.fillRect(x+7,y+4,5,1);
    }else if(kind==='iceStone'){
      ctx.fillStyle=c[4];ctx.fillRect(x+4,y+4,3,7);ctx.fillRect(x+7,y+4,4,2);ctx.fillRect(x+10,y+8,4,2);
      ctx.fillStyle=c[3];ctx.fillRect(x+8,y+11,3,3);
    }else if(kind==='mossStone'||kind==='leafBlock'){
      ctx.fillStyle=c[4];ctx.fillRect(x+3,y+4,5,3);ctx.fillRect(x+10,y+6,4,4);ctx.fillRect(x+6,y+12,6,2);
      ctx.fillStyle=c[3];ctx.fillRect(x+5,y+9,3,2);
    }else if(kind==='copperStone'){
      ctx.fillStyle=c[4];ctx.fillRect(x+4,y+5,8,2);ctx.fillRect(x+9,y+7,2,6);ctx.fillRect(x+11,y+11,4,2);
    }else if(kind==='basaltBlock'){
      ctx.fillStyle=c[4];ctx.fillRect(x+4,y+5,2,2);ctx.fillRect(x+11,y+8,2,2);
      ctx.fillStyle=c[3];ctx.fillRect(x+7,y+7,5,1);ctx.fillRect(x+7,y+8,1,4);
    }else{
      ctx.fillStyle=c[4];ctx.fillRect(x+4,y+6,3,2);ctx.fillRect(x+10,y+11,4,2);
    }
  }
  function drawStyledGround(a,x){
    ctx.save();ctx.beginPath();ctx.rect(x,a.y,a.w,a.h);ctx.clip();
    const first=Math.max(0,Math.floor((cam-a.x)/TILE)),last=Math.min(Math.ceil(a.w/TILE),Math.ceil((cam+W-a.x)/TILE)+1);
    const firstRow=Math.max(0,Math.floor((camY-a.y)/TILE)),lastRow=Math.min(Math.ceil(a.h/TILE),Math.ceil((camY+H-a.y)/TILE)+1);
    for(let col=first;col<last;col++)for(let row=firstRow;row<lastRow;row++)drawMaterialTile(groundMaterial,x+col*TILE,a.y+row*TILE);
    ctx.restore();
  }
  function drawMossGrip(g){
    const x=Math.round(g.x-cam),y=g.y,seed=(Math.floor(g.x/TILE)*7+Math.floor(g.y/TILE)*3)&3;
    const mark=(px,py,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(px,py,w,h)};
    for(const side of [0,1]){
      const outside=side?g.x+g.w+1:g.x-1,mid=g.y+g.h/2;
      if(platforms.some(a=>solidTerrain(a)&&outside>=a.x&&outside<a.x+a.w&&mid>=a.y&&mid<a.y+a.h))continue;
      const leaf=(dx,dy,w,h,color)=>mark(side?x+g.w-dx-w:x+dx,y+dy,w,h,color),shift=(seed+side*2)%3;
      leaf(0,1,2,7,'#254b35');leaf(0,9,2,8,'#254b35');
      leaf(1,2+shift,3,3,'#4f9650');leaf(1,6+shift,4,3,'#427f43');
      leaf(1,10+shift,4,3,'#63aa58');leaf(2,14,2,3,'#386e3d');
      leaf(3,4+shift,2,2,'#91cd70');leaf(4,8+shift,2,2,'#76bd64');
      leaf(3,12+shift,2,1,'#c3e68f');leaf(0,16,3,1,'#315f39');
    }
    if(mossEdgeExposed(g,0)){mark(x+1,y,16,2,'#254b35');mark(x+2,y+2,5,2,'#4e9750');mark(x+9,y+2,6,3,'#63aa58');mark(x+5,y,3,2,'#a6d77b');mark(x+13,y+1,3,2,'#84c56a')}
    if(mossEdgeExposed(g,1)){mark(x+1,y+g.h-2,16,2,'#254b35');mark(x+3,y+g.h-5,5,3,'#4e9750');mark(x+10,y+g.h-6,5,4,'#63aa58');mark(x+6,y+g.h-2,3,2,'#a6d77b')}
  }
  function orderedTerrain(){if(editorMode||!terrainDrawOrder||terrainDrawOrder.length!==platforms.length)terrainDrawOrder=[...platforms].sort((a,b)=>(a.kind==='ground'?0:a.kind==='waterBlock'?1:2)-(b.kind==='ground'?0:b.kind==='waterBlock'?1:2));return terrainDrawOrder}
  function drawLogicBlocks(){for(const a of platforms){if(a.kind!=='switchBlock'&&a.kind!=='doorBlock'||a.x+a.w<cam-20||a.x>cam+W+20)continue;const x=Math.round(a.x-cam),y=a.y,on=circuitOn(a);
      if(a.kind==='switchBlock'){ctx.fillStyle='#26383b';ctx.fillRect(x,y,18,18);ctx.fillStyle='#71806c';ctx.fillRect(x+2,y+2,14,14);ctx.fillStyle='#344b47';ctx.fillRect(x+4,y+4,10,10);ctx.fillStyle=on?'#77cf67':'#c85e53';ctx.fillRect(x+6,y+6,6,6);ctx.fillStyle=on?'#c7f2a7':'#f2b39a';ctx.fillRect(x+7,y+6,3,2);ctx.fillStyle='#dce8c5';ctx.fillRect(x+3,y+15,3,1)}
      else{ctx.fillStyle='#273a3b';ctx.fillRect(x,y,3,36);ctx.fillRect(x+15,y,3,36);ctx.fillStyle='#9ba89a';ctx.fillRect(x+2,y,2,36);ctx.fillRect(x+14,y,2,36);const slide=doorSlides.has(a)?doorSlides.get(a):(on?1:0),slabY=y+2-Math.round(slide*30);ctx.save();ctx.beginPath();ctx.rect(x+4,y+1,10,34);ctx.clip();ctx.fillStyle='#586b69';ctx.fillRect(x+4,slabY,10,32);ctx.fillStyle='#82938b';for(let i=2;i<32;i+=12)ctx.fillRect(x+5,slabY+i,8,3);ctx.fillStyle='#354a48';ctx.fillRect(x+7,slabY+3,2,27);ctx.restore();ctx.fillStyle=on?'#7bd36b':'#ca6658';ctx.fillRect(x+7,y+7,4,4)}
    }}
  function terrain(){for(const z of water){if(z.x+z.w<cam-40||z.x>cam+W+40||z.surface>camY+H)continue;let x=z.x-cam;ctx.fillStyle='#1d6470';ctx.fillRect(x,z.surface,z.w,H-z.surface);ctx.fillStyle='#3298a0';ctx.fillRect(x,z.surface,z.w,8);for(let n=Math.max(0,Math.floor((cam-z.x-40)/34));n<Math.min(Math.ceil(z.w/34),Math.ceil((cam+W-z.x+40)/34));n++){let q=x+n*34+Math.sin(time*2+n)*6;ctx.fillStyle='rgba(203,243,201,.45)';ctx.fillRect(q,z.surface+2,13,2)}ctx.fillStyle='rgba(8,31,39,.34)';ctx.fillRect(x,z.surface+28,z.w,H-z.surface-28)}
    for(const a of orderedTerrain()){if(a.kind==='mossGrip'||a.kind==='switchBlock'||a.kind==='doorBlock'||a.x+a.w<cam-40||a.x>cam+W+40||a.y+a.h<camY-40||a.y>camY+H+40)continue;let x=Math.round(a.x-cam);const rowStart=Math.max(0,Math.floor((camY-a.y)/TILE)*TILE),rowEnd=Math.min(a.h,Math.ceil((camY+H-a.y)/TILE)*TILE),colStart=Math.max(0,Math.floor((cam-a.x)/TILE)*TILE),colEnd=Math.min(a.w,Math.ceil((cam+W-a.x)/TILE)*TILE);if(a.kind==='ground'){if(groundMaterial!=='grass')drawStyledGround(a,x);else{ctx.fillStyle='#674b38';ctx.fillRect(x,a.y,a.w,a.h);ctx.fillStyle='#78aa56';ctx.fillRect(x,a.y,a.w,9);ctx.fillStyle='#517b46';ctx.fillRect(x,a.y+6,a.w,5);for(let t=Math.max(0,Math.floor((cam-a.x-30)/28)*28);t<a.w&&t<cam+W-a.x+30;t+=28){let seed=(Math.floor((a.x+t)*.37)%7+7)%7;ctx.fillStyle=seed%2?'#8c6440':'#4f453a';ctx.fillRect(x+t+seed,a.y+19+(seed%3)*12,4,3);ctx.fillRect(x+t+9,a.y+39+(seed%2)*12,3,2)}if(a.custom){ctx.fillStyle='#65964d';ctx.fillRect(x,a.y+6,a.w,4);ctx.fillStyle='#91d06b';ctx.fillRect(x,a.y,a.w,6);ctx.fillStyle='#b2de77';for(let t=Math.max(5,Math.floor((cam-a.x-35)/30)*30+5);t<a.w&&t<cam+W-a.x+35;t+=30){let notch=(Math.floor((a.x+t)*.23)%4+4)%4;ctx.fillRect(x+t,a.y+1,6+notch,2)}}}}else if(a.kind==='waterBlock'){const surface=a.y+TILE/2,depth=H-surface;ctx.fillStyle='#82a76d';ctx.fillRect(x,a.y,a.w,surface-a.y);ctx.fillStyle='#104953';ctx.fillRect(x,surface,a.w,depth);ctx.fillStyle='#176b78';ctx.fillRect(x+2,surface+3,Math.max(0,a.w-4),Math.max(0,depth-6));ctx.fillStyle='#56bdc0';ctx.fillRect(x,surface,a.w,4);ctx.fillStyle='rgba(155,226,209,.45)';for(let wave=Math.max(4,Math.floor((cam-a.x-4)/54)*54+4);wave<a.w&&wave<cam+W-a.x+54;wave+=54)ctx.fillRect(x+wave,surface+9,Math.min(23,a.w-wave),2);ctx.fillStyle='#104953';ctx.fillRect(x,surface+depth-4,a.w,4)}else if(a.kind==='spikeBlock'){for(let row=rowStart;row<rowEnd;row+=TILE)for(let col=colStart;col<colEnd;col+=TILE){ctx.save();ctx.translate(x+col+TILE/2,a.y+row+TILE/2);ctx.rotate(((a.rotation||0)%4)*Math.PI/2);for(let i=0;i<8;i++){ctx.fillStyle='#304047';ctx.fillRect(-i-1,-8+i*2,2*i+2,2);if(i>=2){ctx.fillStyle=i<5?'#f1e7c5':'#c4b79c';ctx.fillRect(-i+1,-8+i*2,2*i-2,2)}}ctx.fillStyle='#6d7976';ctx.fillRect(-8,7,16,2);ctx.restore()}}else if(a.kind==='logBlock'){ctx.fillStyle='#674128';ctx.fillRect(x,a.y,TILE,TILE);ctx.fillStyle='#a87443';ctx.fillRect(x+2,a.y+2,TILE-4,TILE-4);ctx.fillStyle='#80502e';ctx.fillRect(x+5,a.y+5,TILE-10,TILE-10);ctx.fillStyle='#d1a269';ctx.fillRect(x+6,a.y+6,6,2);ctx.fillRect(x+6,a.y+6,2,6);ctx.fillStyle='#543522';ctx.fillRect(x+12,a.y+11,3,2)}else if(a.kind==='leafBlock'){ctx.fillStyle='#356b42';ctx.fillRect(x,a.y,TILE,TILE);ctx.fillStyle='#69a84e';ctx.fillRect(x+2,a.y+2,14,14);ctx.fillStyle='#8ac65d';ctx.fillRect(x+4,a.y+3,7,4);ctx.fillStyle='#4e8a47';ctx.fillRect(x+3,a.y+12,12,3);ctx.fillStyle='#a9d36d';ctx.fillRect(x+6,a.y+7,3,2)}else if(a.kind==='swingPole'){ctx.fillStyle='#263e3e';ctx.fillRect(x+3,a.y+1,12,16);ctx.fillStyle='#899a87';ctx.fillRect(x+5,a.y+3,8,11);ctx.fillStyle='#dfc179';ctx.fillRect(x+7,a.y+5,4,5);ctx.fillStyle='#493d32';ctx.fillRect(x+5,a.y+13,8,3);ctx.fillStyle='#b89459';ctx.fillRect(x+7,a.y+15,4,3)}else if(a.kind==='nestBlock'){ctx.fillStyle='#68462f';ctx.fillRect(x,a.y,TILE,TILE);ctx.fillStyle='#9b6e43';ctx.fillRect(x+2,a.y+2,14,14);ctx.fillStyle='#403126';ctx.fillRect(x+3,a.y+11,12,4);ctx.fillStyle='#b7834c';ctx.fillRect(x+2,a.y+10,14,3);ctx.fillStyle='#f0d78b';ctx.fillRect(x+7,a.y+5,5,4);ctx.fillStyle='#49392c';ctx.fillRect(x+6,a.y+4,7,3);ctx.fillStyle='#d9bc78';ctx.fillRect(x+8,a.y+8,2,3)}else if(SOLID_BLOCK_KINDS.has(a.kind)&&a.kind!=='grayBlocks'&&a.kind!=='woodBlocks'){for(let row=rowStart;row<rowEnd;row+=TILE)for(let col=colStart;col<colEnd;col+=TILE)drawMaterialTile(a.kind,x+col,a.y+row)}else if(a.kind==='grayBlocks'||a.kind==='woodBlocks'){const block=18,wood=a.kind==='woodBlocks';for(let row=rowStart;row<rowEnd;row+=block){for(let col=colStart;col<colEnd;col+=block){const alternate=(Math.floor(a.x/block)+Math.floor(row/block)+Math.floor(col/block))%2===0;ctx.fillStyle=wood?(alternate?'#86532f':'#70452c'):(alternate?'#747e82':'#626c71');ctx.fillRect(x+col,a.y+row,block,block);ctx.fillStyle=wood?'#b47a49':'#aeb8b8';ctx.fillRect(x+col,a.y+row,block,2);ctx.fillRect(x+col,a.y+row,2,block);ctx.fillStyle=wood?'#513727':'#465157';ctx.fillRect(x+col+block-2,a.y+row+2,2,block-2);ctx.fillRect(x+col+2,a.y+row+block-2,block-2,2);if(wood){ctx.fillStyle='#d09a5d';ctx.fillRect(x+col+5,a.y+row+7,4,2)}}}}else{ctx.fillStyle='#397f5b';ctx.fillRect(x+7,a.y+9,a.w-14,5);ctx.fillStyle='#91d06b';ctx.fillRect(x,a.y,a.w,7);ctx.fillStyle='#d2ed88';ctx.fillRect(x+8,a.y,a.w-20,3);for(let t=12;t<a.w-12;t+=24){ctx.fillStyle='#5c9952';ctx.fillRect(x+t,a.y+2,3,2)}}}
    drawLogicBlocks();
    for(const g of platforms)if(g.kind==='mossGrip'&&g.x+g.w>=cam-20&&g.x<=cam+W+20)drawMossGrip(g);
    for(let i=0;i<checkpointSpots.length;i++){const spot=checkpointSpots[i];flower(spot.x-cam,spot.y+3,!!checkpoints[i]?.active)}if(refillSpot)station(refillSpot.x-cam);goal(goalX()-cam)}
  function actor(e){if(e.faint||e.hp<=0||e.x<0||e.x>=worldW)return;let x=Math.round(e.x-cam),y=Math.round(e.y-e.h/2);if(x<-100||x>W+100)return;const flicker=e.flash>0&&Math.floor(time*40)%2===0;
    if(e.type==='snake'&&e.state!=='jump'&&!e.flipped&&!e.knocked){
      const sy=e.surface;
      ctx.fillStyle='rgba(171,226,196,.45)';ctx.fillRect(x-15,sy+3,30,2);ctx.fillRect(x-9,sy+7,18,2);
      ctx.fillStyle=e.state==='tell'?'#e4d589':'#183a38';ctx.fillRect(x-6,sy-2,4,3);ctx.fillRect(x+3,sy-2,4,3);
      if(e.state==='tell'){ctx.fillStyle='rgba(240,205,108,.75)';ctx.fillRect(x-2,sy-12,4,3)}
      return;
    }
    let bob=0;
    if(!e.flipped&&!e.knocked){if(e.type==='fox')bob=Math.sin(time*7+e.x*.025)*.35;
      if(e.type==='snake')bob=Math.sin(time*15)*1.25;
      if(e.type==='eagle')bob=Math.sin(time*4+e.home)*1.5;
      if(e.type==='wasp')bob=Math.sin(time*8+e.homeY)*3;
      if(e.type==='eagle'&&e.swoop>0){ctx.fillStyle='rgba(241,217,150,.35)';ctx.fillRect(x-23,y-4,46,3)}
      if(e.type==='wasp'&&e.fire<.22){ctx.fillStyle='rgba(247,205,87,.45)';ctx.fillRect(x-20,y-16,40,2)}}
    bob=Math.round(bob);const sy=y+bob;
    const pose=e.type==='fox'?(e.stun>0||e.faint?'idle':Math.floor(time*10+e.x*.025)%2?'walkA':'walkB'):
      e.type==='snake'?(e.vy<0?'rise':'fall'):
      e.type==='eagle'?(['wingUp','idle','wingDown'][Math.floor(time*(e.swoop>0?13:7)+(e.phase||0))%3]):'idle';
    if(e.flipped||e.knocked){ctx.save();ctx.translate(x,sy+16);ctx.rotate(Math.PI+(e.knocked?e.knockSpin:0));sprite(e.type,-(e.type==='eagle'?20:16),-16,2,e.dir<0,1,'idle',false);ctx.restore();if(e.flipped&&e.flipLanded){ctx.fillStyle='#f4de91';ctx.fillRect(x-4,sy-8,4,4);ctx.fillRect(x+6,sy-11,3,3)}return}
    sprite(e.type,x-(e.type==='eagle'?20:16),sy,2,e.dir<0,flicker?.58:e.stun>0?.55:1,pose);
  }
  function drawGrappleLock(){
    const target=grappleTarget();if(!target)return;
    const cx=Math.round(target.pole.x+TILE/2-cam),cy=Math.round(target.pole.y+TILE/2);
    const pulse=Math.floor(time*7)%2,edge=pulse?15:13;
    ctx.fillStyle=pulse?'#f3e49a':'#c4dc83';
    for(const side of [-1,1])for(const top of [-1,1]){
      const x=cx+side*edge,y=cy+top*edge;
      ctx.fillRect(x-(side<0?0:5),y,6,2);
      ctx.fillRect(x,y-(top<0?0:5),2,6);
    }
    const bodyX=p.x-cam,bodyY=p.y+18,aimX=cx-bodyX,aimY=cy-bodyY,aimLength=Math.max(1,Math.hypot(aimX,aimY));
    const startX=Math.round(bodyX+aimX/aimLength*12),startY=Math.round(bodyY+aimY/aimLength*12),dx=cx-startX,dy=cy-startY,steps=Math.floor(Math.hypot(dx,dy)/12);
    ctx.fillStyle='rgba(244,225,151,.55)';
    for(let i=1;i<steps;i+=2){const t=i/steps;ctx.fillRect(Math.round(startX+dx*t),Math.round(startY+dy*t),3,3)}
    ctx.font='bold 8px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='center';ctx.fillStyle='#f6edb7';ctx.fillText('SPACE',cx,cy-edge-8);ctx.textAlign='left';
  }
  const spinBallFrames=Array.from({length:12},(_,frame)=>{
    const pixels=new Uint8Array(16*16),phase=frame*Math.PI/6;
    for(let row=0;row<16;row++)for(let col=0;col<16;col++){
      const dx=col-7.5,dy=row-7.5,r2=dx*dx+dy*dy,index=row*16+col;
      if(r2>7.8*7.8)continue;
      if(r2>6.65*6.65){pixels[index]=1;continue}
      const swirl=Math.sin(Math.atan2(dy,dx)*2+Math.sqrt(r2)*.74-phase);
      pixels[index]=r2<2?4:swirl>.42?5:swirl<-.42?6:dx+dy>5?2:dx+dy<-5?4:3;
    }
    return pixels;
  });
  function drawSpinBall(cx,cy,opacity){
    const frame=spinBallFrames[Math.floor(p.spinTime*24)%spinBallFrames.length],left=Math.round(cx)-16,top=Math.round(cy)-16;
    const skin=frogSkins[frogLook.skin],colors=frogColorPalettes[frogLook.skin],spinPalette=[null,skin.outline,colors.G,colors.g,colors.l,colors.h,colors.G];
    ctx.save();ctx.globalAlpha=opacity;
    for(let row=0;row<16;row++)for(let col=0;col<16;col++){
      const color=frame[row*16+col];if(!color)continue;
      ctx.fillStyle=spinPalette[color];ctx.fillRect(left+col*2,top+row*2,2,2);
    }
    ctx.restore();
  }
  function drawAirDashTrail(){
    if(p.airDash?.phase!=='dash')return;
    const dir=p.airDash.dir,colors=frogColorPalettes[frogLook.skin],outline=frogSkins[frogLook.skin].outline;ctx.save();
    for(let i=0;i<3;i++){
      const cx=Math.round(p.x-cam-dir*(25+i*14)),cy=Math.round(p.y+16+Math.sin(time*26+i)*2),tip=cx+dir*4;
      ctx.globalAlpha=.84-i*.18;ctx.fillStyle=outline;ctx.fillRect(cx-7,cy-2,12,5);
      ctx.fillStyle=i===0?colors.h:colors.l;ctx.fillRect(dir>0?cx-6:cx-2,cy-1,8,2);
      ctx.fillRect(dir>0?tip:tip-3,cy-4,3,3);ctx.fillRect(dir>0?tip:tip-3,cy+2,3,3);
    }
    ctx.restore();
  }
  function playerDraw(){
    if(p.deathTimer>0)return;
    // Anchor art to its fixed 32px sprite canvas, separate from the collision box.
    let x=Math.round(p.x-cam-16),y=Math.round(p.y),blink=p.inv>0&&Math.floor(time*16)%2===0;
    let alpha=blink?.42:1,moving=p.grounded&&Math.abs(p.vx)>35;
    let bob=moving?Math.sin(time*15)*1.15:p.grounded?Math.sin(time*3)*.45:p.vy<0?-1:1;
    bob=Math.round(bob);
    const pose=p.grapple?'tongue':p.roofGrip?(Math.floor(time*10)%2?'wallSlideA':'wallSlideB'):p.wallDir&&!p.grounded?(Math.floor(time*11)%2?'wallSlideA':'wallSlideB'):p.tongue>0?'tongue':p.charging?'charge':p.wallLeapPose>0?(p.wallLeapPose>.14?'wallHopA':'wallHopB'):!p.grounded?'leap':moving?(Math.floor(time*9)%2?'walkA':'walkB'):'idle';
    if(p.grapple){const pole=p.grapple.pole,aim=p.grappleAngle+(p.face<0?Math.PI:0),fromX=Math.round(p.x-cam+Math.cos(aim)*13),fromY=Math.round(p.y+16+Math.sin(aim)*13),anchorX=Math.round(pole.x+TILE/2-cam),anchorY=Math.round(pole.y+TILE/2),reach=latchEase(p.grapple),toX=fromX+(anchorX-fromX)*reach,toY=fromY+(anchorY-fromY)*reach,count=Math.max(1,Math.ceil(Math.hypot(toX-fromX,toY-fromY)/3));for(let i=0;i<=count;i++){const t=i/count,px=Math.round(fromX+(toX-fromX)*t),py=Math.round(fromY+(toY-fromY)*t);ctx.fillStyle='#793f5d';ctx.fillRect(px-2,py-2,5,5);ctx.fillStyle='#f1a1b0';ctx.fillRect(px-1,py-1,3,2)}if(reach<1){ctx.fillStyle='#ffe2b8';ctx.fillRect(Math.round(toX)-3,Math.round(toY)-3,6,6)}}
    const flipping=p.flipTimer>0;
    const rotation=p.grapple?p.grappleAngle*latchEase(p.grapple):flipping?flipRotation():0;
    if(p.roofGrip){ctx.save();ctx.translate(x+16,y+16+(Math.floor(time*10)%2));ctx.rotate(Math.PI);sprite('frog',-16,-16,2,p.face>0,alpha,pose);ctx.restore();
    }else if(p.wallDir&&!p.grounded&&!p.grapple){ctx.save();ctx.translate(x+16,y+16+(Math.floor(time*13)%2?1:-1));ctx.rotate(-p.wallDir*Math.PI/2);sprite('frog',-16,-16,2,p.face<0,alpha,pose);ctx.restore();
    }else if(p.spinActive){
      if(Math.abs(p.vx)>80){ctx.fillStyle=frogColorPalettes[frogLook.skin].l+'59';const behind=p.vx>0?-1:1;ctx.fillRect(Math.round(p.x-cam+behind*21),Math.round(p.y+11),5,3);ctx.fillRect(Math.round(p.x-cam+behind*25),Math.round(p.y+21),4,2)}
      drawAirDashTrail();
      drawSpinBall(p.x-cam,p.y+16+bob,alpha);
    }else if(p.grapple||flipping){
      const drawTurned=(shiftX,shiftY,opacity)=>{ctx.save();ctx.translate(x+16+shiftX,y+16+bob+shiftY);ctx.rotate(rotation);sprite('frog',-16,-16,2,p.face<0,opacity,pose);ctx.restore()};
      if(flipping)drawTurned(-p.vx*.028,-p.vy*.028,alpha*.22);
      drawTurned(0,0,alpha);
    }else if(p.wallLeapPose>0&&!p.grapple){ctx.save();ctx.translate(x+16,y+16+bob);ctx.rotate(-p.face*.22*(p.wallLeapPose/.3));sprite('frog',-16,-16,2,p.face<0,alpha,pose);ctx.restore();
    }else sprite('frog',x,y+bob,2,p.face<0,alpha,pose);
    if(p.wallDir&&!p.grounded){const edge=Math.round(p.x-cam+p.wallDir*(p.w/2+1));ctx.fillStyle='rgba(189,220,159,.5)';ctx.fillRect(edge,Math.round(p.y+17+(Math.floor(time*11)%2)*2),2,3)}
    if(p.charging){ctx.fillStyle='#e5f197';let sparks=Math.ceil(p.charge/1.25*3);for(let i=0;i<sparks;i++)ctx.fillRect(x+5+i*7,y-4-(i%2)*3,3,3)}
    if(p.tongue>0){const reach=tongueReach(),mouth=p.face>0?x+29:x+3,baseY=y+bob+18,depth=10-7*reach/50;for(let i=0;i<reach;i++){const t=i/reach,droop=Math.round(depth*4*t*(1-t));ctx.fillStyle='#ab526f';ctx.fillRect(mouth+p.face*i,baseY+droop,p.face*2,4);ctx.fillStyle='#f0a3ae';ctx.fillRect(mouth+p.face*i,baseY+droop, p.face*2,2)}ctx.fillStyle='#f2b1b7';ctx.fillRect(mouth+p.face*(reach-2),baseY-1,p.face*5,5)}
  }
  function bossDraw(){
    if(boss.dead||boss.x>=worldW)return;let x=boss.x-cam,y=boss.y;if(x<-120||x>W+120)return;
    let breath=Math.sin(time*3)*1.2,bx=x-boss.w/2,by=y+4+breath,face=boss.face;
    by=Math.round(by);const pose=boss.mode==='tell'?(boss.attack==='spores'?'roar':'windup'):boss.mode==='swipe'?'swipe':boss.mode==='charge'?'charge':'idle';sprite('bear',bx,by,5,face<0,boss.flash>0?.55:1,pose);
    if(boss.mode==='tell'){ctx.fillStyle='#ffd166';ctx.font='bold 11px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='center';ctx.fillText(boss.attack==='charge'?'CHARGE!':boss.attack==='swipe'?'CLAW!':'ROCKFALL!',x,y-19)}
    if(boss.mode==='swipe'){ctx.fillStyle='rgba(255,230,166,.75)';for(let i=0;i<3;i++)ctx.fillRect(x+boss.face*48-9,y+31+i*7,18,3)}
  }
  function projectilesDraw(){for(const s of shots){ctx.globalAlpha=s.burst&&s.distance>s.fadeStart?Math.max(0,1-(s.distance-s.fadeStart)/(s.maxDistance-s.fadeStart)):1;ctx.fillStyle=s.homing?'#e1a341':s.heavy?'#7b6852':'#e0cf92';ctx.fillRect(Math.round(s.x-cam-s.r),Math.round(s.y-s.r),s.r*2,s.r*2);if(s.homing){ctx.fillStyle='#f8e29c';ctx.fillRect(Math.round(s.x-cam-2),Math.round(s.y-2),4,4)}}ctx.globalAlpha=1;for(const s of friendly){ctx.fillStyle='#25312c';ctx.fillRect(Math.round(s.x-cam-s.r),Math.round(s.y-s.r),s.r*2,s.r*2);ctx.fillStyle='#f6e9b1';ctx.fillRect(Math.round(s.x-cam-s.r+2),Math.round(s.y-s.r+2),3,3)}}
  function particlesDraw(){for(const a of particles){ctx.globalAlpha=clamp(a.maxLife?a.life/a.maxLife:a.life,0,1);ctx.fillStyle=a.color;ctx.fillRect(a.x-cam,a.y,a.size||5,a.size||5)}ctx.globalAlpha=1}
  function bar(x,y,w,h,v,max,color){ctx.fillStyle='rgba(5,17,19,.78)';ctx.fillRect(x,y,w,h);ctx.fillStyle='#344947';ctx.fillRect(x+2,y+2,w-4,h-4);ctx.fillStyle=color;ctx.fillRect(x+2,y+2,(w-4)*clamp(v/max,0,1),h-4)}
  function hudPanel(x,y,w,h,accent){ctx.fillStyle='rgba(5,20,21,.5)';ctx.fillRect(x+3,y+4,w,h);ctx.fillStyle='rgba(13,37,37,.91)';ctx.fillRect(x,y,w,h);ctx.fillStyle='#527360';ctx.fillRect(x,y,w,2);ctx.fillRect(x,y,2,h);ctx.fillStyle=accent;ctx.fillRect(x+2,y+2,w-4,4);ctx.fillStyle='#294847';ctx.fillRect(x+2,y+h-2,w-4,2)}
  const heartPixels=['0110011000','1111111100','1111111110','1111111110','0111111100','0011111000','0001110000','0000100000'];
  function pixelHeart(x,y,full){for(let row=0;row<heartPixels.length;row++)for(let col=0;col<10;col++)if(heartPixels[row][col]==='1'){const edge=row===0||row===heartPixels.length-1||col===0||col===9||heartPixels[row-1]?.[col]!=='1'||heartPixels[row+1]?.[col]!=='1'||heartPixels[row][col-1]!=='1'||heartPixels[row][col+1]!=='1';ctx.fillStyle=edge?'#24383a':full?(row<3&&col<4?'#ffb6a1':'#e96865'):'#536561';ctx.fillRect(x+col*3,y+row*3,3,3)}}
  function goalX(){return worldW-110}function levelProgress(){const start=90+p.w/2;return clamp((p.x+p.w/2-start)/(goalX()-start),0,1)}
  function syncPauseUI(){document.getElementById('pause-level-name').textContent=customEditorTestActive&&editorAccess==='custom'?(activeDevLevelId&&devLevels[activeDevLevelId]?.name||'CUSTOM LEVEL TEST'):selectedGameLevelId==='forest'?'THE WILD FOREST':selectedGameLevelId?.startsWith('custom:')?(customLevels[selectedGameLevelId.slice(7)]?.name||'CUSTOM LEVEL'):(playableLevels[selectedGameLevelId]?.name||'LEVEL');document.getElementById('pause-hearts').textContent='♥'.repeat(p.health)+'♡'.repeat(p.maxHealth-p.health);document.getElementById('pause-energy').textContent=Math.round(p.energy)+'%';document.getElementById('pause-progress').textContent=Math.round(100*levelProgress())+'%';document.getElementById('pause-edit-custom-button').classList.toggle('hidden',!(customEditorTestActive&&editorAccess==='custom'||selectedPersonalLevel()))}
  function hud(){
    hudPanel(14,14,100,31,'#7fa889');ctx.fillStyle='#eaf1d7';ctx.fillRect(27,25,4,12);ctx.fillRect(35,25,4,12);ctx.font='bold 10px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='left';ctx.fillText('P PAUSE',49,35);
    hudPanel(325,14,324,48,'#b1c477');ctx.fillStyle='#e5efd3';ctx.font='bold 9px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText('WILDERNESS TRAIL',340,31);ctx.fillStyle='#e8d186';ctx.textAlign='right';ctx.fillText(`${Math.round(100*levelProgress())}%`,634,31);ctx.textAlign='left';ctx.fillStyle='#3c5a50';ctx.fillRect(340,39,294,12);ctx.fillStyle='#78946a';ctx.fillRect(343,42,288,6);ctx.fillStyle='#d0d879';ctx.fillRect(343,42,288*levelProgress(),6);ctx.fillStyle='#f4e0a0';ctx.fillRect(343+288*levelProgress()-2,38,4,14);ctx.fillStyle='#d29b70';if(!boss.dead&&boss.x<worldW)ctx.fillRect(343+288*clamp((boss.x-90)/(goalX()-90),0,1)-2,40,4,10);
    hudPanel(704,14,242,89,'#86b85f');
    ctx.fillStyle='#233d3a';ctx.fillRect(716,26,29,29);ctx.fillStyle='#78ba56';ctx.fillRect(719,31,23,21);ctx.fillStyle='#a8d879';ctx.fillRect(721,31,19,4);ctx.fillStyle='#ecf1c8';ctx.fillRect(720,27,6,7);ctx.fillRect(735,27,6,7);ctx.fillStyle='#253b38';ctx.fillRect(723,30,3,3);ctx.fillRect(738,30,3,3);ctx.fillRect(729,45,5,2);
    ctx.fillStyle='#e5f1d6';ctx.font='bold 10px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText('FOREST FROG',754,34);for(let i=0;i<p.maxHealth;i++)pixelHeart(754+i*35,43,i<p.health);
    ctx.fillStyle='#f2d67c';ctx.font='bold 8px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText('STAMINA',716,89);bar(781,77,113,15,p.energy,100,'#94ce68');ctx.fillStyle='#203e39';for(let i=1;i<8;i++)ctx.fillRect(783+i*13.6,80,1,9);ctx.fillStyle='#e1eed0';ctx.font='bold 8px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText(`${Math.round(p.energy)}%`,901,89);
    hudPanel(704,109,242,27,p.fly?'#e3c668':'#63876c');ctx.fillStyle=p.fly?'#e9d078':'#779081';ctx.fillRect(717,119,7,7);ctx.fillRect(727,119,7,7);ctx.fillStyle='#253e3c';ctx.fillRect(724,122,4,7);ctx.fillStyle='#dcebd2';ctx.font='bold 8px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText(p.fly?'FLY READY — SPACE TO SPIT':'TONGUE — CATCH A FLY',744,127);
    if(boss.active&&!boss.dead){hudPanel(348,77,272,62,'#c37b5c');ctx.fillStyle='#f5e5cc';ctx.font='bold 9px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText('ULTIMATE PREDATOR',362,96);bar(362,105,244,15,boss.hp,boss.max,'#d07855');ctx.fillStyle='#e9d4b4';ctx.font='8px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText('THE BEAR',362,132)}
    else if(p.roofGrip||p.wallDir&&!p.grounded||p.airJumpReady){hudPanel(348,77,177,26,'#a9d490');ctx.fillStyle='#e7f3ce';ctx.font='bold 8px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText(p.roofGrip?'A/D CRAWL  W DROP':p.wallDir&&!p.grounded?'A/D CLIMB  W HOP':'W  AIR JUMP READY',359,94)}
    if(!window.matchMedia('(pointer: coarse)').matches){hudPanel(14,H-31,480,19,'#668a6e');ctx.fillStyle='#dce8d4';ctx.font='8px "Comic Sans MS", "Trebuchet MS", cursive';ctx.fillText('A/D MOVE  W JUMP  SHIFT+W CHARGE  A/D MOSS  SPACE TONGUE  P PAUSE',24,H-18)}
    if(msgTime>0){hudPanel(258,H-91,444,37,'#d6b56b');ctx.fillStyle='#f5eac9';ctx.font='11px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='center';ctx.fillText(msg,480,H-68);ctx.textAlign='left'}
  }
  function attract(){background();for(const a of platforms.slice(0,7)){let x=a.x-cam;if(x>-100&&x<W+100){ctx.fillStyle='#577b4c';ctx.fillRect(x,a.y,a.w,20);ctx.fillStyle='#a4bf6d';ctx.fillRect(x,a.y,a.w,7)}}sprite('frog',410,372,3,false,1,Math.floor(time*8)%2?'walkA':'walkB');sprite('fox',680,378,3,true,1,Math.floor(time*8)%2?'walkA':'walkB');sprite('eagle',780,180,3,false,1,['wingUp','idle','wingDown'][Math.floor(time*7)%3]);flower(250,424,false);station(830)}
  function drawLevelBoundary(){const edge=worldW-cam;if(edge>W||edge<0)return;ctx.fillStyle='rgba(8,25,27,.9)';ctx.fillRect(edge,camY,Math.max(0,W-edge),H);ctx.fillStyle='#785b3b';ctx.fillRect(edge-10,camY,10,H);ctx.fillStyle='#e9d78a';ctx.fillRect(edge-10,camY,3,H);if(editorMode){ctx.font='bold 10px "Comic Sans MS", "Trebuchet MS", cursive';ctx.textAlign='right';ctx.fillText('LEVEL END',edge-16,camY+H/2);ctx.textAlign='left'}}
  function render(){ctx.imageSmoothingEnabled=false;if(!started){cam=Math.sin(performance.now()/6000)*25+20;attract();return}background();ctx.save();ctx.translate(0,-camY);ctx.save();ctx.beginPath();ctx.rect(-cam,-worldRise,worldW,H+worldRise);ctx.clip();worldDecor();terrain();drawGrappleLock();for(const e of enemies)actor(e);bossDraw();projectilesDraw();playerDraw();particlesDraw();ctx.restore();drawSwingRadiusGuides();drawEditorOverlay();drawCircuitLinks();drawLevelBoundary();ctx.restore();hud()}
  let last=performance.now();function frame(now){let remaining=Math.max(0,Math.min(.08,(now-last)/1000));last=now;if(started&&!paused&&!ended&&!editorMode){while(remaining>0){const dt=Math.min(.025,remaining);update(dt);remaining-=dt;pressed.clear();released.clear();if(ended)break}}else if(!started)time+=remaining;render();drawWardrobePreview();pressed.clear();released.clear();requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
})();
