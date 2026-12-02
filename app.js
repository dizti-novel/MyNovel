const $ = id => document.getElementById(id);
const DBKEY = "mynovel.projects.v1";
let projects = [], currentId = null, engine = null, busy = false, deferredInstall = null;
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open("MY_NOVEL_DB",1);req.onupgradeneeded=()=>req.result.createObjectStore("data");req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function loadProjects(){try{const db=await openDB();const value=await new Promise((resolve,reject)=>{const tx=db.transaction("data","readonly"),req=tx.objectStore("data").get(DBKEY);req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error)});db.close();return value}catch{try{return JSON.parse(localStorage.getItem(DBKEY)||"[]")}catch{return []}}}
async function persist(){try{const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction("data","readwrite");tx.objectStore("data").put(projects,DBKEY);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close()}catch(e){console.warn("IndexedDB save failed",e);try{localStorage.setItem(DBKEY,JSON.stringify(projects))}catch{alert("저장 공간이 부족합니다. 작품을 JSON으로 백업해 주세요.")}}renderProjects()}
function current(){return projects.find(p=>p.id===currentId)}
function uid(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()}
function blankProject(){return {id:uid(),title:"새 소설",premise:"",world:"",genre:"",style:"",rules:"",length:1800,choiceCount:4,characters:[],relations:[],chapters:[],branches:[],created:Date.now(),updated:Date.now()}}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function view(name){document.querySelectorAll("main section").forEach(s=>s.classList.add("hidden"));$("view-"+name).classList.remove("hidden");document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("active",b.dataset.view===name)); if(name==="library")renderProjects();if(name==="branches")renderBranches()}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{if(b.dataset.view==="setup"&&!current())newProject();else if(b.dataset.view==="write"&&!current())alert("서재에서 작품을 먼저 선택하거나 새 작품을 만들어 주세요.");else view(b.dataset.view)});
function renderProjects(){let host=$("projectList");if(!projects.length){host.innerHTML='<div class="empty">아직 작품이 없습니다.<br>새 소설을 만들어 시작해 보세요.</div>';return}
host.innerHTML=projects.slice().sort((a,b)=>b.updated-a.updated).map(p=>`<div class="card project"><div><strong>${esc(p.title||"제목 없음")}</strong><small>${p.chapters.length}화 · ${new Date(p.updated).toLocaleDateString("ko-KR")}</small></div><div class="row" style="flex:0 0 auto"><button data-open="${p.id}">열기</button><button class="secondary" data-setup="${p.id}">설정</button><button class="danger" data-delete="${p.id}">삭제</button></div></div>`).join("");
host.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openProject(b.dataset.open));
host.querySelectorAll("[data-setup]").forEach(b=>b.onclick=()=>{currentId=b.dataset.setup;fillSetup();view("setup")});
host.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{if(confirm("이 작품을 삭제할까요? 백업하지 않았다면 복구할 수 없습니다.")){projects=projects.filter(p=>p.id!==b.dataset.delete);persist()}});
}
function newProject(){let p=blankProject();projects.push(p);currentId=p.id;persist();fillSetup();view("setup")}
$("newProject").onclick=newProject;
function openProject(id){currentId=id;renderWriting();view("write")}
function fillSetup(){let p=current();if(!p)return;$("setupTitle").textContent=p.title||"새 소설";$("pTitle").value=p.title;$("pPremise").value=p.premise;$("pWorld").value=p.world;$("pGenre").value=p.genre;$("pStyle").value=p.style;$("pRules").value=p.rules;$("pLength").value=p.length;$("pChoiceCount").value=String(p.choiceCount);renderCharacters();renderRelations()}
function saveSetup(){let p=current();if(!p)return;p.title=$("pTitle").value.trim()||"제목 없음";p.premise=$("pPremise").value;p.world=$("pWorld").value;p.genre=$("pGenre").value;p.style=$("pStyle").value;p.rules=$("pRules").value;p.length=Math.max(300,Math.min(10000,Number($("pLength").value)||1800));p.choiceCount=Number($("pChoiceCount").value);p.updated=Date.now();persist();$("setupTitle").textContent=p.title;$("writeProjectName").textContent=p.title;return p}
$("saveSetup").onclick=()=>{saveSetup();alert("작품 설정을 저장했어요.")};
$("backLibrary").onclick=()=>{saveSetup();view("library")};
$("writeBack").onclick=()=>view("library");$("branchBack").onclick=()=>view("library");
$("editSettings").onclick=()=>{fillSetup();view("setup")};
$("writeBack").onclick=()=>view("library");
function renderCharacters(){let p=current();$("characters").innerHTML=p.characters.map((c,i)=>`<div class="card"><div class="row"><strong>${esc(c.name||"이름 없는 인물")}</strong><button class="danger fit" data-del-char="${i}">삭제</button></div><div class="field"><label>이름</label><input data-char="${i}" data-key="name" value="${esc(c.name)}"></div><div class="field"><label>외형 / 나이 / 성별</label><textarea data-char="${i}" data-key="appearance">${esc(c.appearance)}</textarea></div><div class="field"><label>성격 / 가치관</label><textarea data-char="${i}" data-key="personality">${esc(c.personality)}</textarea></div><div class="field"><label>말투 / 배경 / 비밀</label><textarea data-char="${i}" data-key="voice">${esc(c.voice)}</textarea></div></div>`).join("")||'<p class="muted">등록된 캐릭터가 없습니다.</p>';
$("characters").querySelectorAll("[data-char]").forEach(el=>el.onchange=()=>{p.characters[Number(el.dataset.char)][el.dataset.key]=el.value;persist()});
$("characters").querySelectorAll("[data-del-char]").forEach(b=>b.onclick=()=>{p.characters.splice(Number(b.dataset.delChar),1);persist();renderCharacters()})}
$("addCharacter").onclick=()=>{let p=current();p.characters.push({name:"",appearance:"",personality:"",voice:""});persist();renderCharacters()};
function renderRelations(){let p=current();$("relations").innerHTML=p.relations.map((r,i)=>`<div class="card"><div class="row"><input data-rel="${i}" data-key="a" placeholder="인물 A" value="${esc(r.a)}"><input data-rel="${i}" data-key="b" placeholder="인물 B" value="${esc(r.b)}"><button class="danger fit" data-del-rel="${i}">삭제</button></div><div class="field"><label>관계와 감정의 비대칭성 / 과거 사건 / 변화 방향</label><textarea data-rel="${i}" data-key="detail">${esc(r.detail)}</textarea></div></div>`).join("")||'<p class="muted">등록된 관계가 없습니다.</p>';
$("relations").querySelectorAll("[data-rel]").forEach(el=>el.onchange=()=>{p.relations[Number(el.dataset.rel)][el.dataset.key]=el.value;persist()});
$("relations").querySelectorAll("[data-del-rel]").forEach(b=>b.onclick=()=>{p.relations.splice(Number(b.dataset.delRel),1);persist();renderRelations()})}
$("addRelation").onclick=()=>{let p=current();p.relations.push({a:"",b:"",detail:""});persist();renderRelations()};
function projectContext(p){return `작품: ${p.title}\n기본 상황: ${p.premise}\n세계관: ${p.world}\n장르/분위기: ${p.genre}\n문체/시점: ${p.style}\n집필 지침: ${p.rules}\n캐릭터:\n${p.characters.map(c=>`- ${c.name}: ${c.appearance}; 성격: ${c.personality}; 말투/배경: ${c.voice}`).join("\n")}\n관계성:\n${p.relations.map(r=>`- ${r.a} ↔ ${r.b}: ${r.detail}`).join("\n")}`}
function recentContext(p){return p.chapters.slice(-3).map(ch=>`[${ch.title}]\n${ch.text.slice(-3500)}\n선택한 전개: ${ch.choice||"첫 화"}`).join("\n\n")}
function setStatus(msg,kind=""){let el=$("writingStatus");el.className="status "+kind;el.classList.remove("hidden");$("writingStatusText").textContent=msg;el.scrollIntoView({behavior:"smooth",block:"nearest"})}
function updateGeneration(textOut,maxChars,startedAt,phase="본문 생성 중"){let chars=textOut.length,elapsed=(Date.now()-startedAt)/1000,rate=elapsed>0?chars/elapsed:0,pct=Math.min(95,Math.round(chars/Math.max(1,maxChars)*100)),remaining=rate>0?Math.max(0,(maxChars-chars)/rate):null;$("generationBar").style.width=pct+"%";$("generationStats").textContent=chars.toLocaleString("ko-KR")+"자 생성 · "+(rate?Math.round(rate):"—")+"자/초 · 경과 "+formatTime(elapsed)+(remaining!==null?" · 예상 약 "+formatTime(remaining)+" 남음":" · 속도 측정 중");$("generationPreview").textContent=textOut.slice(-1800);$("generationPhase").textContent=phase}
function formatTime(seconds){seconds=Math.max(0,Math.round(seconds));let m=Math.floor(seconds/60),s=seconds%60;return m?m+"분 "+s+"초":s+"초"}
function renderWriting(){let p=current();if(!p)return;$("writeProjectName").textContent=p.title;$("chapters").innerHTML=p.chapters.map((ch,i)=>`<article class="card"><div class="chapter-head"><h2>${esc(ch.title||`${i+1}화`)}</h2><span class="pill">${i+1}화</span></div><div class="chapter">${esc(ch.text)}</div><hr class="divider"><div class="row"><button class="secondary" data-rewrite="${i}">이 화 다시 쓰기</button><button class="secondary" data-copy="${i}">복사</button></div></article>`).join("")||'<div class="empty">아직 작성된 화가 없습니다. 첫 화를 생성해 보세요.</div>';
$("chapters").querySelectorAll("[data-rewrite]").forEach(b=>b.onclick=()=>{let n=Number(b.dataset.rewrite);if(confirm("이 화를 새로 생성할까요? 기존 화와 그 이후의 화는 새 결과로 교체됩니다."))generateChapter(p.chapters[n].choice||"",n)});
$("chapters").querySelectorAll("[data-copy]").forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(p.chapters[Number(b.dataset.copy)].text);alert("복사했어요.")});
let last=p.chapters[p.chapters.length-1];$("nextChoices").classList.toggle("hidden",!last||!last.choices?.length);if(last?.choices?.length)renderChoices(last.choices)}
function renderChoices(choices){$("choiceList").innerHTML=choices.map((c,i)=>`<button class="choice" data-choice="${i}">${String.fromCharCode(65+i)}. ${esc(c)}</button>`).join("");$("choiceList").querySelectorAll("[data-choice]").forEach(b=>b.onclick=()=>generateChapter(choices[Number(b.dataset.choice)]))}
async function ask(messages,maxTokens=1200,onChunk=null,onPhase=null){if(!engine)throw Error("먼저 서재 화면에서 로컬 모델을 불러와 주세요.");let output="";if(onPhase)onPhase("모델 추론 중 · 첫 토큰 대기");await engine.createChatCompletion({messages,temperature:0.85,top_p:0.92,top_k:40,max_tokens:maxTokens,stream:true,return_progress:true,onData:chunk=>{if(chunk.prompt_progress){const pg=chunk.prompt_progress;if(onPhase)onPhase("문맥 처리 중 · "+(pg.processed||0)+"/"+(pg.total||0)+" 토큰");return}let part=chunk.choices?.[0]?.delta?.content||"";if(part){output+=part;if(onChunk)onChunk(part,output)}}});return output.trim()}
async function generateChapter(choice="",replaceIndex=null){if(busy)return;let p=current();if(!p)return;if(!engine){alert("먼저 서재 화면에서 로컬 AI 모델을 불러와 주세요.");view("library");return}
busy=true;$("startStory").disabled=true;$("submitCustom").disabled=true;$("nextChoices").classList.add("hidden");$("generationBar").style.width="0%";$("generationPreview").textContent="";$("generationStats").textContent="생성 속도를 측정하고 있어요…";$("generationPhase").textContent="준비 중";setStatus("AI가 이야기를 작성하고 있어요. 생성 중에는 본문이 아래에 실시간으로 표시됩니다.");
try{
let nextNo=replaceIndex===null?p.chapters.length+1:replaceIndex+1;
const clip=(value,max)=>String(value||"").trim().slice(0,max);
const chars=p.characters.slice(0,4).map(c=>[
 "이름: "+clip(c.name,40),
 "외형: "+clip(c.appearance,55),
 "성격: "+clip(c.personality,75),
 "말투/배경: "+clip(c.voice,55)
].filter(x=>!x.endsWith(": ")).join(" / ")).filter(Boolean);
const rels=p.relations.slice(0,4).map(r=>clip((r.a||"")+" ↔ "+(r.b||"")+": "+(r.detail||""),90)).filter(Boolean);
const setting=[
 "작품: "+clip(p.title,70),
 "기본 상황/갈등: "+clip(p.premise,220),
 "세계관: "+clip(p.world,250),
 "장르/분위기: "+clip(p.genre,100),
 "문체/시점: "+clip(p.style,80),
 "집필 지침: "+clip(p.rules,100),
 chars.length?"인물:\n"+chars.join("\n"):"",
 rels.length?"관계:\n"+rels.join("\n"):""
].filter(Boolean).join("\n").slice(0,900);
const previous=replaceIndex===null&&p.chapters.length?clip(p.chapters[p.chapters.length-1].text,250):"";
const prompt=`반드시 한국어로만 작성한다. 영어 문장, 영어 제목, 번역투를 쓰지 않는다.
너는 한국어 장편소설 작가다. 아래 설정을 지키며 독자가 장면을 직접 보는 듯한 소설을 쓴다.
설정:
${setting}
${previous?"직전 화의 마지막 내용(연속성 유지):\n"+previous:""}
이번 화의 전개: ${clip(choice,220)||"첫 장면에서 인물과 핵심 갈등을 행동과 대화로 자연스럽게 드러낸다."}
규칙:
- 제목, 화수, 설명, 요약, 머리말을 쓰지 말고 본문부터 시작한다.
- 절대로 줄거리 요약이나 인물 소개문을 쓰지 않는다. 실제 소설의 한 장면을 지금 눈앞에서 벌어지는 것처럼 서술한다.
- “A는 ~한 상황에서”, “두 사람은 서로 ~한 마음으로”, “~에 대해 걱정하며” 같은 사건 요약·심리 분석 문장을 쓰지 않는다.
- 인물의 감정은 표정, 시선, 손짓, 침묵, 행동과 실제 대사로 드러낸다. 인물의 말은 각자의 말투와 성격에 맞게 쓴다.
- 한 문단 안에서 행동, 감각적 묘사, 대사를 자연스럽게 연결한다. 독자가 장면을 상상할 수 있도록 구체적으로 쓴다.
- 설정된 인물의 성격과 관계를 행동과 대사에 반영하고, 세계관에 없는 설정은 임의로 추가하지 않는다.
- 본문은 최소 5개 문단의 완결된 장면으로 쓴다. 짧은 설명문 몇 줄로 끝내지 않는다.
출력 형식은 반드시 아래처럼 한다.
[본문]
소설 본문
[선택지]
1. 현재 사건에 맞는 구체적인 행동
2. 서로 다른 방향의 구체적인 행동
3. 또 다른 구체적인 행동
선택지는 ${p.choiceCount}개 작성한다.`;
let startedAt=Date.now(),output="",firstToken=false,stage="3B 모델로 장면 집필 중";
$("generationPhase").textContent=stage;
$("generationBar").parentElement.classList.add("waiting");
$("generationStats").textContent="첫 토큰 대기 중 · 경과 0초";
const waitTimer=setInterval(()=>{
 if(!firstToken){
  const elapsed=(Date.now()-startedAt)/1000;
  $("generationPhase").textContent=stage;
  $("generationStats").textContent="입력 "+prompt.length.toLocaleString("ko-KR")+"자 · "+stage+" · 경과 "+formatTime(elapsed)+" · 본문 출력 전";
 }
},1000);
try{
 await engine.createChatCompletion({
  messages:[
   {role:"system",content:"당신은 한국어 소설만 쓰는 작가다. 출력은 반드시 자연스러운 한국어여야 한다. 영어로 답하지 않는다. 제목이나 메타 설명을 출력하지 않는다."},
   {role:"user",content:prompt}
  ],
  temperature:0.82,top_p:0.9,top_k:40,max_tokens:512,stream:true,return_progress:true,
  onData:chunk=>{
   if(chunk.prompt_progress){
    const pg=chunk.prompt_progress;
    $("generationPhase").textContent="문맥 처리 중 · "+(pg.processed||0)+"/"+(pg.total||0)+" 토큰";
    return;
   }
   const part=chunk.choices?.[0]?.delta?.content||"";
   if(part){
    output+=part;firstToken=true;
    updateGeneration(output,500,startedAt,"한국어 본문과 다음 선택지 생성 중");
   }
  }
 });
}finally{clearInterval(waitTimer);$("generationBar").parentElement.classList.remove("waiting")}
const bodyMatch=output.match(/\[본문\]([\s\S]*?)(?=\[선택지\]|$)/i);
let body=(bodyMatch?bodyMatch[1]:output).trim();
body=body.replace(/^\s*(?:제목\s*:\s*.*|#{1,3}\s*chapter\s*\d+.*)\s*$/gim,"").trim();
const hangul=(body.match(/[가-힣]/g)||[]).length;
const letters=(body.match(/[A-Za-z가-힣]/g)||[]).length;
if(body.length<100||hangul<Math.max(35,letters*0.25)){
 throw new Error("모델이 한국어 소설 본문을 제대로 생성하지 못했어요. 이번 결과는 저장하지 않았어요. 문맥을 더 줄이거나 모델을 바꿔야 해요.");
}
const title=`${nextNo}화`;
const choiceMatch=output.match(/\[선택지\]([\s\S]*)$/i);
let choices=choiceMatch?choiceMatch[1].split("\n").map(x=>x.replace(/^\s*[-*•\d.)]+\s*/,"").trim()).filter(x=>x.length>5).slice(0,p.choiceCount):[];
if(replaceIndex!==null)p.chapters.splice(replaceIndex);
p.chapters.push({id:uid(),title,text:body,choice,choices});
p.updated=Date.now();persist();renderWriting();
$("generationBar").style.width="100%";
$("generationStats").textContent=body.length.toLocaleString("ko-KR")+"자 본문 생성 완료 · "+formatTime((Date.now()-startedAt)/1000)+" 소요";
$("generationPhase").textContent="본문과 선택지 저장 완료";
setStatus(choices.length?"완료! 다음 전개를 선택해 주세요.":"본문은 저장했어요. 다음 전개는 직접 입력해 이어갈 수 있어요.", "good");
}catch(e){setStatus("생성 오류: "+e.message,"bad")}finally{busy=false;$("startStory").disabled=false;$("submitCustom").disabled=false}}
$("startStory").onclick=()=>generateChapter("");
$("submitCustom").onclick=()=>{let val=$("customChoice").value.trim();if(!val){alert("원하는 전개를 먼저 입력해 주세요.");return}$("customChoice").value="";generateChapter(val)};
function renderBranches(){let p=current();if(!p){$("branchList").innerHTML='<div class="empty">먼저 서재에서 작품을 선택하세요.</div>';return}
$("branchList").innerHTML=p.chapters.map((ch,i)=>`<div class="card"><strong>${i+1}화 · ${esc(ch.title)}</strong><p class="muted">선택한 전개: ${esc(ch.choice||"첫 화")}</p><p class="small">${esc(ch.text.slice(0,180))}…</p><button class="secondary" data-goto="${i}">이 화부터 보기</button></div>`).join("")||'<div class="empty">아직 분기가 없습니다.</div>';
$("branchList").querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>{let n=Number(b.dataset.goto);p.chapters=p.chapters.slice(0,n+1);persist();renderWriting();view("write")})}
function download(data,name){let blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
$("exportProject").onclick=()=>{let p=current();if(p)download(p,`${(p.title||"novel").replace(/[\\/:*?"<>|]/g,"_")}.json`)};
$("exportAllBtn").onclick=()=>download({format:"mynovel-backup-v1",projects},`mynovel-backup-${new Date().toISOString().slice(0,10)}.json`);
$("importBtn").onclick=()=>$("importFile").click();
$("importFile").onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let d=JSON.parse(await f.text());let arr=Array.isArray(d.projects)?d.projects:[d];arr.forEach(p=>{if(p&&p.id&&Array.isArray(p.chapters)){p.id=uid();projects.push(p)}});persist();alert("가져오기를 완료했어요.")}catch{alert("올바른 MY NOVEL 백업 파일이 아닙니다.")}e.target.value=""};
$("loadModel").onclick=async()=>{
 if(engine)return alert("모델이 이미 메모리에 올라와 있어요.");
 const btn=$("loadModel");let stage="엔진 모듈 가져오기";
 $("modelStatus").textContent="1/3 · Wllama 엔진 파일을 불러오는 중…";
 $("modelStatus").className="status";$("progressBar").style.width="0%";btn.disabled=true;
 try{
  const {Wllama}=await import("https://cdn.jsdelivr.net/npm/@wllama/wllama@3.7.0/esm/index.js");
  stage="WASM 엔진 초기화";
  $("modelStatus").textContent="2/3 · WASM 엔진 초기화 중…";
  const WASM_PATHS={default:"https://cdn.jsdelivr.net/npm/@wllama/wllama@3.7.0/esm/wasm/wllama.wasm"};
  engine=new Wllama(WASM_PATHS,{allowOffline:true,parallelDownloads:3});
  stage="Hugging Face 모델 다운로드 및 로딩";
  $("modelStatus").textContent="3/3 · Hugging Face 모델 다운로드/로딩 중…";
  await engine.loadModelFromHF(
   {repo:"Qwen/Qwen2.5-3B-Instruct-GGUF",file:"qwen2.5-3b-instruct-q4_k_m.gguf"},
   {n_gpu_layers:0,n_ctx:4096,n_parallel:1,n_batch:128,
    progressCallback:p=>{
     const pct=p.total?Math.round(p.loaded/p.total*100):0;
     $("modelStatus").textContent="3/3 · 모델 다운로드 중… "+pct+"% ("+(p.loaded||0)+" / "+(p.total||0)+" bytes)";
     $("progressBar").style.width=pct+"%";
    }
   }
  );
  $("modelStatus").textContent="모델 준비 완료. CPU 기반 로컬 AI를 사용할 수 있어요.";
  $("modelStatus").className="status good";$("modelBadge").textContent="로컬 AI 준비됨";$("progressBar").style.width="100%";
 }catch(e){
  const details=[
   "실패 단계: "+stage,
   "오류 종류: "+(e?.name||"Error"),
   "오류 내용: "+(e?.message||String(e)),
   "브라우저 온라인: "+(navigator.onLine?"예":"아니오"),
   "격리 상태: "+(window.crossOriginIsolated?"활성":"비활성"),
   "페이지 주소: "+location.origin,
   e?.stack?"진단 정보: "+String(e.stack).slice(0,900):""
  ].filter(Boolean).join("\n");
  if(engine){try{await engine.exit()}catch{}engine=null}
  $("modelStatus").textContent="모델 로딩 실패\n"+details;
  $("modelStatus").className="status bad";
  console.error("MY NOVEL model load diagnostic",e,{stage,crossOriginIsolated:window.crossOriginIsolated,origin:location.origin});
 }finally{btn.disabled=false}
};
$("unloadModel").onclick=async()=>{if(engine){try{await engine.exit()}catch{}engine=null}$("modelBadge").textContent="AI 미연결";$("modelStatus").textContent="모델을 메모리에서 해제했어요.";$("progressBar").style.width="0%"};
$("testModel").onclick=async()=>{
 if(!engine){$("modelStatus").textContent="먼저 모델을 불러와 주세요.";return}
 if(busy){$("modelStatus").textContent="다른 AI 작업이 진행 중입니다. 작업을 마친 뒤 테스트해 주세요.";return}
 const btn=$("testModel");btn.disabled=true;busy=true;
 $("startStory").disabled=true;$("submitCustom").disabled=true;$("unloadModel").disabled=true;
 let started=Date.now(),first=false,output="";
 $("modelStatus").className="status";
 $("modelStatus").textContent="짧은 응답 테스트 시작 · 첫 토큰 대기 중";
 const timer=setInterval(()=>{
  if(!first)$("modelStatus").textContent="짧은 응답 테스트 · 첫 토큰 대기 "+formatTime((Date.now()-started)/1000);
 },1000);
 try{
  output=await ask([{role:"system",content:"간결하게 답한다."},{role:"user",content:"다음 문장만 출력해: 테스트 성공"}],48,(part,all)=>{
   if(!first){first=true;clearInterval(timer)}
   $("modelStatus").textContent="응답 수신 중 · "+all.length+"자\n"+all;
  },phase=>{$("modelStatus").textContent=phase+" · "+formatTime((Date.now()-started)/1000)});
  $("modelStatus").className="status good";
  $("modelStatus").textContent=output?"짧은 응답 테스트 성공 · "+output:"응답은 완료됐지만 내용이 비어 있습니다.";
 }catch(e){
  $("modelStatus").className="status bad";
  $("modelStatus").textContent="짧은 응답 테스트 오류: "+(e?.message||e);
 }finally{
  clearInterval(timer);busy=false;btn.disabled=false;
  $("startStory").disabled=false;$("submitCustom").disabled=false;$("unloadModel").disabled=false;
 }
};

$("testLongPlain").onclick=async()=>{
 if(!engine){$("modelStatus").textContent="먼저 모델을 불러와 주세요.";return}
 if(busy){$("modelStatus").textContent="다른 AI 작업이 진행 중입니다.";return}
 const btn=$("testLongPlain");btn.disabled=true;busy=true;
 $("startStory").disabled=true;$("submitCustom").disabled=true;$("unloadModel").disabled=true;
 const started=Date.now();
 const longInput=("한국어 소설의 설정과 문맥을 정확히 읽고, 핵심 사건과 인물의 행동을 이해한 뒤 간결하게 응답한다. ").repeat(2)+"마지막 지시: 다른 설명 없이 테스트 성공이라고 출력해.";
 $("modelStatus").className="status";
 $("modelStatus").textContent="200자 문맥 테스트 시작 · "+longInput.length+"자 · 경과 0초";
 const timer=setInterval(()=>$("modelStatus").textContent="200자 문맥 테스트 · "+longInput.length+"자 · 경과 "+formatTime((Date.now()-started)/1000),1000);
 try{
  const result=await engine.createChatCompletion({messages:[{role:"system",content:"간결하게 답한다."},{role:"user",content:longInput}],max_tokens:48,temperature:0.2,top_p:0.9,top_k:40,stream:false});
  clearInterval(timer);
  const answer=result?.choices?.[0]?.message?.content||"";
  $("modelStatus").className="status "+(answer?"good":"bad");
  $("modelStatus").textContent=answer?"긴 입력 일반 테스트 성공 · "+answer+" · "+formatTime((Date.now()-started)/1000):"요청은 끝났지만 응답이 비어 있습니다.";
 }catch(e){$("modelStatus").className="status bad";$("modelStatus").textContent="200자 문맥 테스트 오류: "+(e?.message||e)}
 finally{clearInterval(timer);busy=false;btn.disabled=false;$("startStory").disabled=false;$("submitCustom").disabled=false;$("unloadModel").disabled=false}
};

$("testLongModel").onclick=async()=>{
 if(!engine){$("modelStatus").textContent="먼저 모델을 불러와 주세요.";return}
 if(busy){$("modelStatus").textContent="다른 AI 작업이 진행 중입니다.";return}
 const btn=$("testLongModel");btn.disabled=true;busy=true;
 $("startStory").disabled=true;$("submitCustom").disabled=true;$("unloadModel").disabled=true;
 const started=Date.now();let first=false,output="";
 const longInput=("한국어 소설의 설정과 문맥을 정확히 읽고, 핵심 사건과 인물의 행동을 이해한 뒤 간결하게 응답한다. ").repeat(12)+"마지막 지시: 다른 설명 없이 테스트 성공이라고 출력해.";
 $("modelStatus").className="status";
 $("modelStatus").textContent="긴 입력 테스트 시작 · 입력 "+longInput.length+"자 · 첫 토큰 대기 중";
 const timer=setInterval(()=>{if(!first)$("modelStatus").textContent="긴 입력 테스트 · "+longInput.length+"자 입력 · 경과 "+formatTime((Date.now()-started)/1000)+" · 첫 토큰 대기";},1000);
 try{
  output=await ask([{role:"system",content:"간결하게 답한다."},{role:"user",content:longInput}],48,(part,all)=>{
   if(!first){first=true;clearInterval(timer)}
   $("modelStatus").textContent="긴 입력 응답 수신 중 · "+all.length+"자 · "+formatTime((Date.now()-started)/1000);
  });
  $("modelStatus").className="status good";
  $("modelStatus").textContent=output?"긴 입력 테스트 성공 · "+output+" · "+formatTime((Date.now()-started)/1000):"긴 입력 요청은 끝났지만 응답이 비어 있습니다.";
 }catch(e){$("modelStatus").className="status bad";$("modelStatus").textContent="긴 입력 테스트 오류: "+(e?.message||e)}
 finally{clearInterval(timer);busy=false;btn.disabled=false;$("startStory").disabled=false;$("submitCustom").disabled=false;$("unloadModel").disabled=false}
};

$("modelSelect").onchange=()=>{if(engine)alert("모델을 바꾸려면 먼저 '메모리에서 해제'를 누르세요.")};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(deferredInstall){deferredInstall.prompt();deferredInstall=null}else alert("Chrome 메뉴(⋮)에서 '앱 설치' 또는 '홈 화면에 추가'를 선택하세요.")};
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
loadProjects().then(data=>{projects=data;renderProjects()}).catch(()=>renderProjects());
window.__mynovelAppReady=true;
