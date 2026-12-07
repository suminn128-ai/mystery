
const DATA={"steps":[["01","사건 브리핑","briefing"],["02","용의자 소개","alibi"],["03","알리바이 대조","logs"],["04","현장 조사","investigate"],["05","1차 단서 제시 및 토론","round1"],["06","1차 투표","vote1"],["07","소지품 공개","belongings"],["08","2차 단서 제시","round2"],["09","최후의 변론 및 최종 토론","defense"],["10","최종 투표 및 비밀 추리","vote2"],["11","진상 공개","reveal"],["12","비밀 공개","secretReveal"],["13","최종 결과","finalResult"]],"people":{"player1":{"name":"둠피스트","role":"47세 · 사업가 / 프리즘 소유주","image":"assets/led/1829a459042207db2a62.webp"},"player2":{"name":"시메트라","role":"30세 · 프리즘 공인 감정사","image":"assets/led/41af7445c960cffa9dd4.webp"},"player3":{"name":"위도우메이커","role":"35세 · 프리즘 경호 책임자","image":"assets/led/7da448a6ea6fe3443352.webp"},"player4":{"name":"루시우","role":"28세 · DJ / 음악 쉼터 운영자","image":"assets/led/89793c6b8bdd25012799.webp"}},"clues":{},"bags":{},"locations":{"A":{"name":"사무실","zones":{"A1":{"label":"1","x":74,"y":69},"A2":{"label":"2","x":63,"y":54},"A3":{"label":"3","x":37,"y":48},"A4":{"label":"4","x":25,"y":65},"A5":{"label":"5","x":35.5,"y":92.5}},"image":"assets/led/ead6019cb62917048139.jpg"},"B":{"name":"경매장 입구","zones":{"B1":{"label":"1","x":27,"y":79},"B2":{"label":"2","x":36,"y":90}},"image":"assets/led/b0b6dfd7bd95d3eb3e2c.webp"},"C":{"name":"테라스","zones":{"C1":{"label":"1","x":35,"y":79},"C2":{"label":"2","x":10,"y":58}},"image":"assets/led/2cbb503ec55711173b45.webp"},"D":{"name":"무대·DJ 부스","zones":{"D1":{"label":"1","x":47,"y":22},"D2":{"label":"2","x":79,"y":70},"D3":{"label":"3","x":91,"y":79}},"image":"assets/led/5d5924e29edd216745fe.webp"}},"records":[],"briefing":"","desk":"assets/led/14581dde900fb5579f61.webp","paper":"assets/led/e06eba074a42934ba19d.jpg","briefAssets":{"victim":"assets/led/e95d6e5c53c07d4d1e61.png","scene":"assets/led/ead6019cb62917048139.jpg","invitation":"assets/led/8ed7f185e82da1e09a05.webp"}};
const $=id=>document.getElementById(id), E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* v38 asset overrides */
















const keys=Object.keys(DATA.people), names=DATA.people; const modes={briefing:['briefing','guide'],alibi:['profile','guide'],logs:['records','guide'],investigate:['locationSelect','location','guide'],round1:['clue','timer','guide'],vote1:['timer','vote','guide'],belongings:['belonging','clue','guide'],round2:['clue','timer','guide'],defense:['guide'],vote2:['timer','guide'],reveal:['vote','truth','guide'],secretReveal:['retention'],finalResult:['scoreResult']};const labels={briefing:'사건 정보',guide:'진행 안내',profile:'인물 소개',records:'출입 기록',locationSelect:'장소 선택',location:'현장 조사',clue:'공개 단서',timer:'제한 시간',vote:'투표 결과',belonging:'소지품 공개',truth:'진상 공개',retention:'비밀 유지율',scoreResult:'개인별 최종 점수',blank:'별도 결과 화면 없음'};const stageLabel=Object.fromEntries(DATA.steps.map(s=>[s[2],s[1]]));let stage='briefing',view='briefing',state={},activeExampleStage='briefing';
function img(src,alt=''){return src&&/^(data:image\/(png|jpeg|webp|gif);base64,|assets\/led\/|https?:\/\/)/i.test(src)?`<img src="${E(src)}" alt="${E(alt)}">`:'<div class="missing">이미지 미첨부</div>'}function title(t){return `<h1>${E(t)}</h1>`}function example(){let p={};switch(view){case'briefing':p={body:DATA.briefing};break;case'profile':p={person:'player1'};break;case'records':p={records:DATA.records};break;case'locationSelect':p={selected:[],investigator:'player3'};break;case'location':p={location:'A',selected:[],investigator:'player3'};break;case'clue':p={clueId:'A1',title:DATA.clues.A1.title,body:DATA.clues.A1.body,assetId:'A1'};break;case'belonging':p={person:'player1',title:DATA.bags.player1.title,body:DATA.bags.player1.body,assetId:'player1'};break;case'vote':p={round:stage==='vote1'?1:2,counts:{player1:1,player2:2,player3:1,player4:0}};break;case'timer':p={seconds:stage==='vote1'?30:stage==='round2'?300:180};break;case'truth':p={person:'player2'};break;case'retention':p={name:'시메트라',retentionPercent:67};break;case'guide':p={title:stageLabel[stage]};break}return {schemaVersion:1,stage,view,payload:p}}
const TRUTH44={};
const PROFILE16={"desk":"assets/led/e7e22d55c2f114b7676b.webp","people":{"player1":{"name":"둠피스트","age":"47세","job":"사업가 · 프리즘 소유주","quote":"“오브리와는 오래 거래했지.\n말을 잘 듣는 파트너는 아니었지만.”","tags":["강압적","완고함","자존심"],"image":"assets/led/f6197d65fb608bc13f92.webp"},"player2":{"name":"시메트라","age":"30세","job":"프리즘 공인 감정사","quote":"“감정에는 한 치의 오차도 없어야 해요.\n오브리 씨가 절 신뢰하는 이유죠.”","tags":["완벽주의","강박증","우월감"],"image":"assets/led/57b0da317c10fe8a31cb.webp"},"player3":{"name":"위도우메이커","age":"35세","job":"프리즘 경호 책임자","quote":"“이번 경매 경호 책임자야.\n경매사와는 초면이라 딱히 할 말이 없군.”","tags":["냉정함","치밀함","무표정"],"image":"assets/led/4ba9c278c26a63d81782.webp"},"player4":{"name":"루시우","age":"28세","job":"DJ · 음악 쉼터 운영자","quote":"“마르셀은 유일하게 쉼터를 도와준 사람이었어요.\n정말 안타깝네요.”","tags":["친화적","성급함","헌신적"],"image":"assets/led/e9072864090069f76de8.webp"}}};
function profileLetters(text,start){return Array.from(text||'').map((ch,i)=>ch==='\n'?'<br>':`<span class="suspect-letter" style="--t:${(start+i*.032).toFixed(3)}s">${E(ch)}</span>`).join('')}
let voteClockInterval=null; function voteTime(n){n=Math.max(0,Math.ceil(n));return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")} function stopVoteClock(){clearInterval(voteClockInterval);voteClockInterval=null;}function startVoteClock(){if(state.view!=="timer")return;stopVoteClock();const end=Date.now()+Math.max(0,state.payload.seconds||0)*1000;const tick=()=>{let n=Math.max(0,Math.ceil((end-Date.now())/1000));let e=document.querySelector(".vote-clock-number");if(!e){stopVoteClock();return}e.textContent=voteTime(n);e.classList.toggle("urgent",n<=5);if(!n)stopVoteClock()};tick();voteClockInterval=setInterval(tick,100);} function render(s){stopVoteClock();const p=s.payload||{}, el=$('screen');el.className='screen';let h='';switch(s.view){case'briefing':{el.classList.add('brief-screen');el.style.setProperty('--brief-paper',`url("${DATA.paper}")`);el.style.setProperty('--brief-desk',`url("${DATA.desk}")`);const blocks=(p.body||DATA.briefing).split(/\n\n/);const markerDelay=.65+(blocks.length-1)*.16+.35+.18;const paragraphs=blocks.map((line,i)=>`<p class="brief-par ${line.startsWith('“')?'brief-quote':''}" style="--delay:${.65+i*.16}s">${(line.startsWith('“')?`<span class="brief-marker" style="--marker-delay:${markerDelay}s">${E(line)}</span>`:E(line)).replace(/숨진 채 발견된 오브리와\s+흔적도 없이 사라진 프리즘\./g,m=>'<strong>'+m+'</strong>')}</p>`).join('');h=`<article class="brief-sheet"><h1>사건 브리핑</h1><div class="brief-grid"><aside class="brief-left"><div class="brief-victim">${img(p.victimImage||DATA.briefAssets.victim,'마르셀 오브리')}<div class="brief-caption"><b>마르셀 오브리</b><span>피해자 · 경매사</span></div></div></aside><div class="brief-copy">${paragraphs}</div><aside class="brief-right"><div class="brief-invitation">${img(p.invitationImage||DATA.briefAssets.invitation,'자선 경매 초대장')}</div><figure class="brief-scene">${img(p.sceneImage||DATA.briefAssets.scene,'사건 현장')}</figure></aside></div></article>`;break}case'profile':{const a=PROFILE16.people[p.person]||PROFILE16.people.player1;el.classList.add('profile-screen');el.style.setProperty('--profile-desk',`url("${PROFILE16.desk}")`);el.style.setProperty('--profile-paper',`url("${DATA.paper}")`);h=`<article class="suspect-dossier"><div class="suspect-header"><span>용의자 기록</span><span>SUSPECT PROFILE</span></div><div class="suspect-portrait">${img(a.image,a.name)}<svg class="suspect-clip" viewBox="0 0 62 132" aria-hidden="true"><defs><linearGradient id="clipMetal" x1="0" x2="1"><stop stop-color="#443a2a"/><stop offset=".28" stop-color="#e1d4b7"/><stop offset=".5" stop-color="#81745e"/><stop offset=".75" stop-color="#f4e7cb"/><stop offset="1" stop-color="#534736"/></linearGradient></defs><path d="M39 102 V26 Q39 9 24 9 Q9 9 9 26 V107 Q9 125 27 125 Q53 125 53 105 V35 Q53 20 40 20 Q25 20 25 36 V97" fill="none" stroke="#493c2b" stroke-width="8" stroke-linecap="round"/><path d="M39 102 V26 Q39 9 24 9 Q9 9 9 26 V107 Q9 125 27 125 Q53 125 53 105 V35 Q53 20 40 20 Q25 20 25 36 V97" fill="none" stroke="url(#clipMetal)" stroke-width="5" stroke-linecap="round"/></svg></div><div class="suspect-info"><div class="suspect-name">${profileLetters(a.name,1)}</div><div class="suspect-facts"><div><b>나이</b><span>${profileLetters(a.age,1.28)}</span></div><div><b>직업</b><span>${profileLetters(a.job,1.55)}</span></div></div><div class="suspect-quote">${profileLetters(a.quote,2.25)}</div><div class="suspect-tags">${a.tags.map((tag,i)=>`<span>${profileLetters('#'+tag,4.15+i*.23)}</span>`).join('')}</div></div></article>`;break}case'records':{el.classList.add('log-screen');el.style.setProperty('--log-desk',`url("${PROFILE16.desk}")`);el.style.setProperty('--log-paper',`url("${DATA.paper}")`);const rows=[...(p.records||[])].sort((a,b)=>String(a.time).localeCompare(String(b.time)));h=`<article class="log-sheet"><h1 class="log-title">사무실 출입 기록</h1><div class="log-rule"></div><div class="log-body"><table class="log-table"><colgroup><col style="width:25%"><col style="width:29%"><col style="width:46%"></colgroup><thead><tr><th>시각</th><th>구분</th><th class="log-head-record">출입 기록</th></tr></thead><tbody>${rows.map((r,i)=>{const dir=String(r.io).toUpperCase(),inside=dir==='IN',outside=dir==='OUT';return `<tr style="--log-delay:${(.38+i*.13).toFixed(2)}s"><td>${E(r.time)}</td><td>${inside||outside?`<span class="log-dir ${inside?'in':'out'}"><b>${dir}</b></span>`:E(r.io)}</td><td>${E(r.record)}</td></tr>`}).join('')}</tbody></table><div class="log-notes"><aside class="log-note"><strong>출입 방식 확인</strong><p><b>IN</b> : 카드 또는 내부 버튼
<b>OUT</b> : 반드시 내부 버튼</p></aside><aside class="log-note"><strong>현장 확인</strong><p>사무실 출입문은 단 하나.
다른 출입구는 없음.</p></aside></div></div></article>`;break}case'locationSelect':{el.classList.add('invest-board');el.style.setProperty('--invest-desk',`url("${PROFILE16.desk}")`);el.style.setProperty('--invest-paper',`url("${DATA.paper}")`);h=`<div class="invest-header"><h1>현장 조사</h1><p class="invest-sub">조사할 장소를 선택하세요.</p></div><div class="invest-case-board"><svg class="invest-strings" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true"><path d="M65 100 L180 25"/><path d="M935 110 L820 25"/><path d="M55 420 L180 290"/><path d="M945 450 L820 290"/><path d="M214 110 C 510 78, 703 78, 803 104" opacity=".45"/><path d="M205 430 C 505 468, 698 462, 790 432" opacity=".45"/></svg><div class="board-scrap finger"></div><div class="board-scrap map"></div><div class="board-scrap paper-c"></div><div class="board-scrap plan"></div><div class="invest-cards">${Object.entries(DATA.locations).map(([k,v],i)=>`<button type="button" class="invest-card" data-room="${k}" style="--i:${i}" aria-label="${E(v.name)} 조사">${img(v.image,v.name)}<span>${E(v.name)}</span></button>`).join('')}</div></div>`;break}case'location':{let a=DATA.locations[p.location]||{};el.classList.add('invest-detail');el.style.setProperty('--invest-desk',`url("${PROFILE16.desk}")`);h=`<div class="invest-head"><h1>${E(a.name||'현장 조사')}</h1></div><div class="invest-photo">${img(a.image,a.name)}${Object.entries(a.zones||{}).map(([k,z])=>`<button type="button" class="invest-pin ${(p.selected||[]).includes(k)?'used':''}" data-zone="${E(k)}" style="left:${z.x}%;top:${z.y}%" aria-label="조사 지점 ${E(z.label)}" ${(p.selected||[]).includes(k)?'disabled':''}>${E(z.label)}</button>`).join('')}</div>`;break}case'clue':case'belonging':{let a=(s.view==='clue'?DATA.clues[p.assetId]:DATA.bags[p.assetId||p.person])||{};el.classList.add('clue31');if(s.view==='belonging')el.classList.add('belonging33');el.style.setProperty('--clue-paper',`url("${DATA.paper}")`);h=`<svg class="clue31-frame" viewBox="0 0 950 520" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor"><rect x="12" y="12" width="926" height="496" stroke-width="1.2"/><rect x="18" y="18" width="914" height="484" stroke-width=".65"/><g stroke-width="1.15"><g transform="translate(12 12) scale(1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 12) scale(-1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(12 508) scale(1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 508) scale(-1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g></g></svg><article class="clue31-content"><div class="clue31-art">${img(p.image||a.image,p.title)}</div>${s.view==='belonging'?'<div class="belonging-copy">':''}<h1>${E(p.title||a.title||'')}</h1><div class="clue31-rule"></div><p>${E(p.body||a.body||'')}</p>${s.view==='belonging'?'</div>':''}</article>`;break}case'vote':h=title(p.round===1?'1차 투표 결과':'최종 투표 결과')+`<div class="votes">${keys.map(k=>`<div class="person">${img(names[k].image,names[k].name)}<strong>${E(names[k].name)}</strong><b>${E(p.counts?.[k]??0)}표</b></div>`).join('')}</div>`;break;case'timer':{el.classList.add('vote-clock');el.style.setProperty('--clue-paper',`url("${DATA.paper}")`);h=`<svg class="clue31-frame" viewBox="0 0 950 520" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor"><rect x="12" y="12" width="926" height="496" stroke-width="1.2"/><rect x="18" y="18" width="914" height="484" stroke-width=".65"/><g stroke-width="1.15"><g transform="translate(12 12) scale(1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 12) scale(-1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(12 508) scale(1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 508) scale(-1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g></g></svg><div class="vote39-title">${E(({round1:'1차 단서 토론',round2:'2차 단서 토론',defense:'마지막 변론',secretWriting:'비밀 추리',vote1:'투표',vote2:'최종 투표 & 비밀 추리'})[s.stage]||stageLabel[s.stage]||'제한 시간')}</div><div class="vote39-rule"></div><div class="vote39-sub">${s.stage==='vote2'?'가장 의심스러운 인물에게 투표하고 다른 용의자의 비밀을 작성하세요.':s.stage==='vote1'?'가장 의심스러운 인물에게 투표하세요.':s.stage==='secretWriting'?'다른 용의자의 비밀을 작성하세요.':s.stage==='defense'?'':'공개된 단서를 바탕으로 토론하세요.'}</div><div class="vote40-group"><img class="vote39-watch" src="assets/led/d104c8db1061388fb039.png" alt=""><div class="vote-clock-number">${voteTime(p.seconds||0)}</div></div><div class="vote39-caption">${s.stage==='vote2'?'제한 시간 안에 투표와 비밀 추리를 완료하세요.':s.stage==='vote1'?'제한 시간 안에 한 명을 선택하세요.':'제한 시간'}</div>`;break;}case'truth':{const a=PROFILE16.people[p.person]||PROFILE16.people.player1;el.classList.add('profile-screen','truth44');el.style.setProperty('--profile-desk',`url("${PROFILE16.desk}")`);el.style.setProperty('--profile-paper',`url("${DATA.paper}")`);h=`<article class="suspect-dossier"><div class="suspect-header"><span>진상 공개</span><span>CASE REVELATION</span></div><div class="suspect-portrait">${img(a.image,a.name)}<svg class="suspect-clip" viewBox="0 0 62 132" aria-hidden="true"><defs><linearGradient id="clipMetal" x1="0" x2="1"><stop stop-color="#443a2a"/><stop offset=".28" stop-color="#e1d4b7"/><stop offset=".5" stop-color="#81745e"/><stop offset=".75" stop-color="#f4e7cb"/><stop offset="1" stop-color="#534736"/></linearGradient></defs><path d="M39 102 V26 Q39 9 24 9 Q9 9 9 26 V107 Q9 125 27 125 Q53 125 53 105 V35 Q53 20 40 20 Q25 20 25 36 V97" fill="none" stroke="#493c2b" stroke-width="8" stroke-linecap="round"/><path d="M39 102 V26 Q39 9 24 9 Q9 9 9 26 V107 Q9 125 27 125 Q53 125 53 105 V35 Q53 20 40 20 Q25 20 25 36 V97" fill="none" stroke="url(#clipMetal)" stroke-width="5" stroke-linecap="round"/></svg></div><div class="suspect-info"><div class="suspect-name">${profileLetters(a.name,1)}</div><div class="truth44-label">${p.isCulprit===true?'진범 · 사건의 전말':'과거 및 범행동기'}</div><div class="truth44-story">${E(p.body ?? TRUTH44[p.person] ?? '')}</div></div></article>`;break}case'retention':el.classList.add('center');h=`<h1>${E(p.name)}</h1><div class="retention">${E(p.retentionPercent)}%</div>`;break;case'guide':el.classList.add('center');h=title(p.title);break;case'blank':el.style.background='#100e0c';break;default:throw Error('지원하지 않는 화면')}if(s.view!=='blank')el.style.background='';el.innerHTML=h;}
function update(s){if(s.stage==='defense'&&s.view==='timer')s={...s,view:'guide',payload:{title:'마지막 변론'}};if(s.stage==='secretWriting')s={...s,stage:'vote2',view:'timer',payload:{seconds:180}};state=s;render(s);$('payload').value=JSON.stringify(s,null,2)}function options(){let o=$('options');o.innerHTML='';let make=(label,items,val,fn)=>{let l=document.createElement('label');l.textContent=label;let q=document.createElement('select');items.forEach(([k,v])=>q.add(new Option(v,k)));q.value=val;q.onchange=()=>fn(q.value);l.append(q);o.append(l)};let change=p=>update({...state,payload:{...state.payload,...p}});if(view==='briefing'){let replay=document.createElement('button');replay.textContent='모션 다시 재생';replay.onclick=()=>render(state);o.append(replay);}if(view==='briefing'||view==='records'||view==='profile'||view==='truth'){for(const [family,label] of [['MaruLight','본문 마루부리 Light'],['MaruSemi','타이틀 마루부리 SemiBold']]){let btn=document.createElement('button');btn.textContent=label+' 폰트 불러오기';let file=document.createElement('input');file.type='file';file.accept='.ttf,.otf,.woff,.woff2';file.hidden=true;btn.onclick=()=>file.click();file.onchange=async()=>{if(!file.files[0])return;try{let font=new FontFace(family,await file.files[0].arrayBuffer(),{weight:family==='MaruLight'?'300':'600'});await font.load();document.fonts.add(font);$('status').textContent=label+' 적용 완료';}catch(e){$('status').textContent=e.message}};o.append(btn,file)}}if(view==='briefing'){for(const [key,label] of [['victimImage','피해자 사진'],['sceneImage','현장 사진'],['invitationImage','초대장']]){let btn=document.createElement('button');btn.textContent=label+' 교체';let file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.hidden=true;btn.onclick=()=>file.click();file.onchange=()=>{if(!file.files[0])return;let r=new FileReader();r.onload=()=>change({[key]:r.result});r.readAsDataURL(file.files[0])};o.append(btn,file)}}if(view==='profile'||view==='records'||view==='clue'||view==='truth'){let replay=document.createElement('button');replay.textContent='모션 다시 재생';replay.onclick=()=>render(state);o.append(replay)}if(view==='profile'||view==='belonging'||view==='truth')make('인물',keys.map(k=>[k,names[k].name]),state.payload.person,k=>{change(view==='belonging'?{person:k,...{title:DATA.bags[k].title,body:DATA.bags[k].body,assetId:k}}:view==='truth'?{person:k,body:TRUTH44[k]}:{person:k});if(view==='truth')options()});if(view==='locationSelect'||view==='location'){let b=document.createElement('button');b.textContent='모션 다시 재생';b.onclick=()=>render(state);o.append(b);if(view==='location'){let back=document.createElement('button');back.textContent='장소 선택으로';back.onclick=()=>investSwitch('locationSelect');o.append(back);}}if(view==='location')make('장소',Object.entries(DATA.locations).map(([k,v])=>[k,v.name]),state.payload.location,k=>change({location:k}));if(view==='clue')make('단서',Object.entries(DATA.clues).map(([k,v])=>[k,k+' · '+v.title]),state.payload.clueId,k=>change({clueId:k,assetId:k,title:DATA.clues[k].title,body:DATA.clues[k].body}));if(view==='retention'){make('인물',keys.map(k=>[k,names[k].name]),keys.find(k=>names[k].name===state.payload.name),k=>change({name:names[k].name}));make('유지율',[100,67,33,0].map(x=>[x,x+'%']),state.payload.retentionPercent,k=>change({retentionPercent:+k}))}if(view==='timer')make('시간',[30,180,300].map(x=>[x,x+'초']),state.payload.seconds,k=>change({seconds:+k}));if(view==='timer'){for(const [label,fn] of [['시작',startVoteClock],['정지',stopVoteClock],['초기화',()=>render(state)]]){const b=document.createElement('button');b.textContent=label;b.onclick=fn;o.append(b)}}if(view==='vote')keys.forEach(k=>{let l=document.createElement('label');l.textContent=names[k].name;let i=document.createElement('input');i.type='number';i.min=0;i.max=3;i.value=state.payload.counts[k];i.onchange=()=>change({counts:{...state.payload.counts,[k]:Math.max(0,Math.min(3,+i.value||0))}});l.append(i);o.append(l)})}
function selectStage(k){stage=k;activeExampleStage=k;view=modes[k][0];$('heading').textContent=DATA.steps.find(s=>s[2]===k).slice(0,2).join(' · ');$('view').replaceChildren(...modes[k].map(v=>new Option(labels[v],v)));$('nav').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.stage===k));update(example());options();$('note').textContent=k==='finalResult'?'점수를 입력한 뒤 항목별로 순차 공개합니다.':k==='secretReveal'?'LED에는 이름과 유지율만 표시합니다.':k==='logs'?'원본 출입 기록만 표시하며 비교 타임라인이나 특정 행 강조는 없습니다.':'검수 예시 · 실제 공개 데이터는 중앙 제어에서 전달받도록 연결 예정.'}
DATA.steps.forEach(([n,t,k])=>{let b=document.createElement('button');b.dataset.stage=k;b.innerHTML=`<span>${n}</span>${E(t)}`;b.onclick=()=>selectStage(k);$('nav').append(b)});$('view').onchange=()=>{view=$('view').value;activeExampleStage=stage;update(example());options()};$('full').onclick=()=> $('viewport').requestFullscreen?.();$('apply').onclick=()=>{try{let s=JSON.parse($('payload').value);if(!s||s.schemaVersion!==1||!Object.hasOwn(labels,s.view)||!s.payload||typeof s.payload!=='object')throw Error('연결 형식 오류');update(s);$('status').textContent='적용 완료'}catch(e){$('status').textContent=e.message}};$('reset').onclick=()=>{update(example());options()};$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='hudson-led-preview.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};function investSwitch(next,location){const p=state.payload||{};view=next; $('view').value=next;update({schemaVersion:1,stage:'investigate',view:next,payload:{investigator:p.investigator||'player3',selected:p.selected||[],...(next==='location'?{location:location||p.location||'A'}:{})}});options()}

window.renderHudsonLED=render;stage='waiting';view='blank';state={schemaVersion:1,stage,view,payload:{}};render(state);

;

(function(){
  const bubbleSrc = 'assets/led/df635dbb2bbe67dd4e92.png';
  const renameMap = { defense:'마지막 변론', vote2:'최종 투표 & 비밀 추리' };
  let revealStickyShown = 0;
  let lastSignature = '';

  function applyStepNames(){
    if(typeof DATA==='undefined') return;
    DATA.steps.forEach(step => {
      if(renameMap[step[2]]) step[1] = renameMap[step[2]];
    });
    if(typeof stageLabel!=='undefined'){
      Object.keys(renameMap).forEach(k => stageLabel[k] = renameMap[k]);
    }
  }

  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  function refreshLabels(){
    if(typeof DATA==='undefined') return;
    const currentStep = DATA.steps.find(s => s[2] === stage);
    if(currentStep) $('heading').textContent = currentStep.slice(0,2).join(' · ');
    document.querySelectorAll('#nav button').forEach(btn => {
      const step = DATA.steps.find(s => s[2] === btn.dataset.stage);
      if(step) btn.innerHTML = `<span>${step[0]}</span>${escapeHtml(step[1])}`;
    });
  }

  function applyDefenseGuide(){
    if(!(stage==='defense' && view==='guide')) return;
    const screen = $('screen');
    screen.classList.add('defense-guide-custom');
    screen.innerHTML = `<div class="defense-guide-shell"><h1>마지막 변론</h1></div>`;
  }

  function applyVoteTimer(){
    if(state.view!=='timer'||!['vote1','vote2'].includes(state.stage)) return;
    const screen = $('screen');
    screen.classList.add('vote-watch-mono');
    const title = screen.querySelector('.vote39-title');
    if(title) title.textContent = state.stage === 'vote2' ? '최종 투표 & 비밀 추리' : '투표';
  }

  function applyBelongingMono(){
    if(!(stage==='belongings' && view==='belonging')) return;
    const screen = $('screen');
    const combined = `${state?.payload?.title || ''} ${screen.textContent || ''}`;
    if(/회중|시계|watch/i.test(combined)) screen.classList.add('belonging-watch-mono');
  }

  function revealCards(){
    return [...$('screen').querySelectorAll('.votes .person')];
  }

  function rebuildRevealNotes(){
    if(!(stage==='reveal' && view==='vote')) return;
    const screen = $('screen');
    screen.classList.add('reveal-vote-sticky');
    const tilts = ['-2deg','1.2deg','-.8deg','1.8deg'];
    revealCards().forEach((card, i) => {
      const countEl = card.querySelector('b');
      if(!countEl) return;
      let note = card.querySelector('.vote-sticky-note');
      if(!note) {
        note = document.createElement('div');
        note.className = 'vote-sticky-note';
        note.style.setProperty('--sticky-tilt', tilts[i % tilts.length]);
        card.appendChild(note);
      }
      note.textContent = (countEl.textContent || '0표').trim();
      note.classList.toggle('visible', i < revealStickyShown);
    });
  }

  function maybeResetReveal(){
    const sig = `${stage}|${view}`;
    if(sig !== lastSignature) {
      if(sig === 'reveal|vote') revealStickyShown = 0;
      lastSignature = sig;
    }
  }

  window.v41NextRevealSticky = function(){
    const count = revealCards().length;
    revealStickyShown = Math.min(count, revealStickyShown + 1);
    rebuildRevealNotes();
  };

  window.v41ResetRevealSticky = function(){
    revealStickyShown = 0;
    rebuildRevealNotes();
  };

  function applyAll(){
    applyStepNames();
    refreshLabels();
    maybeResetReveal();
    applyDefenseGuide();
    applyVoteTimer();
    applyBelongingMono();
    rebuildRevealNotes();
  }

  const originalRender = render;
  render = function(s){
    applyStepNames();
    originalRender(s);
    applyAll();
  };

  const originalOptions = options;
  options = function(){
    originalOptions();
    if(stage==='reveal' && view==='vote'){
      const holder = $('options');
      const nextBtn = document.createElement('button');
      nextBtn.textContent = '다음 표 공개';
      nextBtn.onclick = window.v41NextRevealSticky;
      const resetBtn = document.createElement('button');
      resetBtn.textContent = '표수 초기화';
      resetBtn.onclick = window.v41ResetRevealSticky;
      holder.append(nextBtn, resetBtn);
    }
  };

  applyStepNames();
  refreshLabels();
  applyAll();
  options();
})();

;

(function(){
  const bubbleSrc='assets/led/df635dbb2bbe67dd4e92.png';
  let v42RevealShown=0;
  let v42LastSig='';
  const tilts=['-1.8deg','1.4deg','-.9deg','1.7deg'];
  const stickyTilts=['-2.5deg','1.8deg','-1.2deg','2.2deg'];

  function fmt(sec){sec=+sec||0;const m=String(Math.floor(sec/60)).padStart(2,'0');const s=String(sec%60).padStart(2,'0');return `${m}:${s}`;}
  function q(id){return document.getElementById(id);}
  function maybeReset(){const sig=`${stage}|${view}`; if(sig!==v42LastSig){ if(sig==='reveal|vote'||sig==='vote1|vote') v42RevealShown=0; v42LastSig=sig; }}

  function renderDefenseTimer(){
    if(!(stage==='defense' && view==='timer')) return;
    const scr=q('screen');
    const sec=(state && state.payload && state.payload.seconds) || 300;
    if(state.view!=='timer'||state.stage!=='defense')return;
    
  }

  function personKeys(){ return Object.keys(DATA.people); }

  function renderRevealVote(){
    if(!((stage==='reveal'||stage==='vote1') && view==='vote')) return;
    const scr=q('screen');
    const counts=(state && state.payload && state.payload.counts) || {player1:0,player2:0,player3:0,player4:0};
    const cards = personKeys().map((k,i)=>{
      const person=DATA.people[k]||{};
      const name=person.name||k;
      const img=person.image||'';
      return `<div class="v42-person-card" style="--i:${i};--tilt:${tilts[i%tilts.length]};--sticky-tilt:${stickyTilts[i%stickyTilts.length]}"><div class="v42-polaroid"><img class="v42-portrait" src="${img}" alt="${name}"><div class="v42-name">${name}</div></div><div class="v42-sticky${i < v42RevealShown ? ' visible' : ''}">${counts[k] ?? 0}표</div></div>`;
    }).join('');
    scr.className='v42-reveal-vote';
    scr.style.setProperty('--clue-paper',`url("${DATA.paper}")`);
    scr.innerHTML=`<svg class="clue31-frame" viewBox="0 0 950 520" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor"><rect x="12" y="12" width="926" height="496" stroke-width="1.2"/><rect x="18" y="18" width="914" height="484" stroke-width=".65"/><g stroke-width="1.15"><g transform="translate(12 12) scale(1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 12) scale(-1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(12 508) scale(1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 508) scale(-1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g></g></svg><div class="v42-reveal-shell"><div class="v42-reveal-head"><h1 class="v42-reveal-title">${stage==='vote1'?'1차 투표 결과':'최종 투표 결과'}</h1><div class="v42-reveal-rule"></div><p class="v42-reveal-sub">현재 가장 의심스러운 사람</p></div><div class="v42-reveal-grid">${cards}</div></div>`;
  }

  function applyBelongingMono(){
    if(!(stage==='belongings' && view==='belonging')) return;
    const scr=q('screen'); if(!scr) return;
    const txt=((state&&state.payload&&state.payload.title)||'') + ' ' + scr.textContent;
    if(/회중|시계|watch/i.test(txt)){
      scr.querySelectorAll('img').forEach(img=>img.style.filter='grayscale(1) sepia(.12) brightness(1.02) contrast(1.02)');
    }
  }

  function applyVote2Mono(){
    if(!(view==='timer' && stage==='vote2')) return;
    const scr=q('screen'); if(!scr) return;
    scr.querySelectorAll('.vote39-watch').forEach(img=>img.style.filter='grayscale(1) sepia(.12) brightness(1.02) contrast(1.02)');
  }

  window.v42NextRevealSticky = function(){
    const total=personKeys().length;
    v42RevealShown=Math.min(total, v42RevealShown+1);
    q('screen').querySelectorAll('.v42-sticky').forEach((note,i)=>note.classList.toggle('visible',i<v42RevealShown));
  };
  window.v42SetRevealSticky = function(n){v42RevealShown=Math.max(0,Math.min(personKeys().length,Number(n)||0));q('screen').querySelectorAll('.v42-sticky').forEach((note,i)=>note.classList.toggle('visible',i<v42RevealShown));};
  window.v42ResetRevealSticky = function(){
    v42RevealShown=0; q('screen').querySelectorAll('.v42-sticky').forEach(note=>note.classList.remove('visible'));
  };

  function applyAll(){
    maybeReset();
    renderDefenseTimer();
    renderRevealVote();
    applyBelongingMono();
    applyVote2Mono();
  }

  const prevRender = render;
  render = function(s){ prevRender(s); applyAll(); };

  const prevOptions = options;
  options = function(){
    prevOptions();
    if((stage==='reveal'||stage==='vote1') && view==='vote'){
      const holder=q('options');
      holder.querySelectorAll('button').forEach(btn=>{if(btn.onclick===window.v41NextRevealSticky||btn.onclick===window.v41ResetRevealSticky)btn.remove()});
      const next=document.createElement('button'); next.textContent='다음 표수 공개'; next.onclick=window.v42NextRevealSticky;
      const reset=document.createElement('button'); reset.textContent='표수 초기화'; reset.onclick=window.v42ResetRevealSticky;
      holder.append(next, reset);
    }
  };

  applyAll();
})();

;

(function(){
const frame44=`<svg class="clue31-frame" viewBox="0 0 950 520" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor"><rect x="12" y="12" width="926" height="496" stroke-width="1.2"/><rect x="18" y="18" width="914" height="484" stroke-width=".65"/><g stroke-width="1.15"><g transform="translate(12 12) scale(1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 12) scale(-1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(12 508) scale(1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 508) scale(-1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g></g></svg>`;
const previous=render;
render=function(s){previous(s);const scr=$('screen');if(s.view==='guide'){scr.className='screen guide44';scr.style.background='';scr.style.setProperty('--clue-paper',`url("${DATA.paper}")`);const label=s.stage==='defense'?'마지막 변론':(s.payload?.title||stageLabel[s.stage]||'');scr.innerHTML=frame44+`<h1 class="guide44-title">${E(label)}</h1>`;}if(s.view==='truth'){const story=scr.querySelector('.truth44-story');if(story)story.classList.toggle('long',story.textContent.length>300);}};
const previousOptions=options;
options=function(){previousOptions();if(view==='truth'){const box=document.createElement('textarea');box.setAttribute('aria-label','사연 편집');box.value=state.payload.body??TRUTH44[state.payload.person]??'';const btn=document.createElement('button');btn.textContent='사연 반영';btn.onclick=()=>update({...state,payload:{...state.payload,body:box.value}});$('options').append(box,btn);}};
})();

;

(function(){const frame=`<svg class="clue31-frame" viewBox="0 0 950 520" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor"><rect x="12" y="12" width="926" height="496" stroke-width="1.2"/><rect x="18" y="18" width="914" height="484" stroke-width=".65"/><g stroke-width="1.15"><g transform="translate(12 12) scale(1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 12) scale(-1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(12 508) scale(1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 508) scale(-1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g></g></svg>`;const previous=render;render=function(s){previous(s);if(s.view==='location'||s.view==='locationSelect'){const scr=$('screen');scr.style.setProperty('--clue-paper',`url("${DATA.paper}")`);scr.insertAdjacentHTML('afterbegin',frame);}};})();

;

(function(){
const frame=`<svg class="clue31-frame" viewBox="0 0 950 520" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor"><rect x="12" y="12" width="926" height="496" stroke-width="1.2"/><rect x="18" y="18" width="914" height="484" stroke-width=".65"/><g stroke-width="1.15"><g transform="translate(12 12) scale(1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 12) scale(-1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(12 508) scale(1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 508) scale(-1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g></g></svg>`;
const previous=render;
let retentionTicker=null;
const gaugeAsset='assets/led/9b9c667e5afb009b9ec2.png';
function gaugeMarkup(pct){
  const segments=Array.from({length:100},(_,i)=>{const angle=i*3.6;return `<path class="meter-segment" d="M628 294 L635 294 L637 311 L626 311 Z" transform="rotate(${angle} 631.5 623)"/>`;}).join('');
  return `<div class="retention-gauge"><img class="gauge-art" src="${gaugeAsset}" alt=""><svg class="gauge-overlay" viewBox="0 0 1263 1246" aria-hidden="true">${segments}</svg><div class="meter-number"><strong class="meter-percent"><span class="meter-value">100</span><em>%</em></strong><span class="meter-label">비밀 유지율</span></div></div>`;
}
function animateRetention(scr,target,elapsed=0){
  if(retentionTicker!==null)cancelAnimationFrame(retentionTicker);
  retentionTicker=null;
  const gauge=scr.querySelector('.retention-gauge'); if(!gauge)return;
  const segments=[...gauge.querySelectorAll('.meter-segment')],value=gauge.querySelector('.meter-value');
  const end=Math.max(0,Math.min(100,Number(target)||0));
  function draw(n){value.textContent=String(n);segments.forEach((el,i)=>el.classList.toggle('off',i>=n));gauge.classList.toggle('low',n<=33);}
  draw(100);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){draw(end);return;}
  const start=performance.now()-Math.max(0,Number(elapsed)||0);
  function step(now){if(!gauge.isConnected){retentionTicker=null;return;}const t=Math.min(1,Math.max(0,(now-start-350)/1500));draw(Math.round(100+(end-100)*(1-Math.pow(1-t,3))));if(t<1)retentionTicker=requestAnimationFrame(step);else retentionTicker=null;}
  retentionTicker=requestAnimationFrame(step);
}
render=function(s){
  previous(s);
  if(s.view==='retention'){
    const scr=$('screen');
    const pct=Math.max(0,Math.min(100,Number(s.payload?.retentionPercent)||0));
    const name=E(s.payload?.name||'');
    scr.className='screen secret-retention';
    scr.style.background='';
    scr.style.setProperty('--clue-paper',`url("${DATA.paper}")`);
    scr.innerHTML=frame+`<div class="retention-shell"><div class="retention-name"><svg class="name-flourish left" viewBox="0 0 160 42" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7 C9 35 31 39 57 30 C85 21 111 8 137 8 C151 8 157 17 153 25 C149 34 136 30 137 22" stroke-width="2.5"/><path d="M15 9 C18 28 34 33 59 27 C89 19 116 5 137 5" stroke-width="1.8"/><path d="M24 12 C29 27 43 28 61 24 C83 19 104 10 119 8" stroke-width="1.25"/><path d="M34 15 C41 25 55 25 75 19" stroke-width=".8"/></g></svg><span>${name}</span><svg class="name-flourish right" viewBox="0 0 160 42" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7 C9 35 31 39 57 30 C85 21 111 8 137 8 C151 8 157 17 153 25 C149 34 136 30 137 22" stroke-width="2.5"/><path d="M15 9 C18 28 34 33 59 27 C89 19 116 5 137 5" stroke-width="1.8"/><path d="M24 12 C29 27 43 28 61 24 C83 19 104 10 119 8" stroke-width="1.25"/><path d="M34 15 C41 25 55 25 75 19" stroke-width=".8"/></g></svg></div><div class="retention-gauge-wrap">${gaugeMarkup(pct)}</div></div>`;
    animateRetention(scr,pct,s.payload?.elapsed);
  }
};
})();

;

(function(){
const frame=`<svg class="clue31-frame" viewBox="0 0 950 520" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor"><rect x="12" y="12" width="926" height="496" stroke-width="1.2"/><rect x="18" y="18" width="914" height="484" stroke-width=".65"/><g stroke-width="1.15"><g transform="translate(12 12) scale(1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 12) scale(-1 1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(12 508) scale(1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g><g transform="translate(938 508) scale(-1 -1)"><path d="M0 45V12Q0 0 12 0H45 M0 29Q13 29 13 16Q13 4 24 4Q36 4 36 16Q36 26 25 26Q14 26 14 14Q14 8 20 8 M0 38Q23 38 23 18 M38 0Q38 23 18 23"/><path d="M5 47Q5 32 19 32Q32 32 32 19Q32 5 47 5"/><path d="M26 0L30 4L26 8L22 4Z"/></g></g></svg>`;
const prevRender=render, prevExample=example, prevOptions=options;
let phase=0, sig='', run=0;

const normalize=p=>Object.fromEntries(keys.map(k=>{const v=p?.scores?.[k]||{};return [k,{main:v.main===true,secret:Object.fromEntries(keys.filter(j=>j!==k).map(j=>[j,v.secret?.[j]===true]))}]}));
function calculate(p){if(p?.results)return keys.map(k=>{const r=p.results[k]||{};return {k,main:+r.vote||0,secret:+r.other||0,keep:+r.own||0,total:+r.total||0}});const data=normalize(p);return keys.map(k=>{const main=data[k].main?5:0;const secret=Object.values(data[k].secret).filter(Boolean).length;const keep=keys.every(j=>j===k||!data[j].secret[k])?2:0;return {k,main,secret,keep,total:main+secret+keep}})}
function winners(rows){const rank=r=>r.total*100+r.main*10+r.keep;const best=Math.max(...rows.map(rank));return rows.filter(r=>rank(r)===best).map(r=>r.k)}
example=function(){const s=prevExample();if(s.view==='scoreResult'){s.payload={scores:Object.fromEntries(keys.map(k=>[k,{main:false,secret:Object.fromEntries(keys.filter(j=>j!==k).map(j=>[j,false]))}]))};}return s};
function draw(s){const scr=$('screen'),rows=calculate(s.payload);scr.className='screen score52';scr.style.background='';scr.style.setProperty('--clue-paper',`url("${DATA.paper}")`);scr.innerHTML=frame+`<div class="score-shell"><h1>최종 결과</h1><div class="score-rule"></div><div class="score-grid">${rows.map((r,i)=>`<article class="score-card" data-score-key="${r.k}" style="--i:${i}"><div class="score-photo">${img(names[r.k].image,names[r.k].name)}<div class="score-name">${E(names[r.k].name)}</div></div><div class="score-lines">${[[r.k===s.payload.culprit?'검거 회피':'범인 추리',r.main],['비밀 추리',r.secret],['비밀 유지',r.keep]].map(([label,n],j)=>`<div class="score-line"><span>${label}</span><b data-phase="${j+1}" class="score-hidden">+${n}점</b></div>`).join('')}</div><div class="score-total score-hidden"><span class="score-num">0</span><small> / 10점</small></div><div class="score-stamp" hidden>최종 우승</div></article>`).join('')}</div></div>`;}
function paint(animate=false){const scr=$('screen');if(!scr.classList.contains('score52'))return;const rows=calculate(state.payload),win=winners(rows),token=++run;for(const r of rows){const card=scr.querySelector(`[data-score-key="${r.k}"]`);if(!card)continue;card.querySelectorAll('[data-phase]').forEach(el=>{const n=+el.dataset.phase,show=phase>=n;el.classList.toggle('score-hidden',!show);if(show&&animate&&phase===n)el.classList.add('score-show')});const total=card.querySelector('.score-total'),num=card.querySelector('.score-num');total.classList.toggle('score-hidden',phase<4);if(phase===4&&animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){let start=performance.now();function step(t){if(token!==run||!num.isConnected)return;let f=Math.min(1,(t-start)/850);num.textContent=Math.round(r.total*(1-(1-f)**3));if(f<1)requestAnimationFrame(step)}requestAnimationFrame(step)}else num.textContent=r.total;const stamp=card.querySelector('.score-stamp');stamp.hidden=phase<5||!win.includes(r.k);stamp.textContent=win.length>1?'공동 우승':'최종 우승';}}
render=function(s){if(s.view!=='scoreResult'){phase=0;sig='';run++;return prevRender(s)}stopVoteClock();phase=0;sig=JSON.stringify(s.payload.results||normalize(s.payload));draw(s);paint();};
options=function(){prevOptions();if(view!=='scoreResult')return;const holder=$('options'),editor=document.createElement('div');editor.className='score-editor';const info=document.createElement('div');info.textContent='검수용 점수 입력 · 비밀 유지 점수는 상대방 정답 여부에서 자동 산출됩니다.';editor.append(info);const data=normalize(state.payload);function commit(){phase=0;update({...state,payload:{...state.payload,scores:data}});options()}
for(const k of keys){const row=document.createElement('div');row.className='score-editor-row';const name=document.createElement('strong');name.textContent=names[k].name;row.append(name);function check(label,value,fn){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=value;i.onchange=()=>{fn(i.checked);commit()};l.append(i,document.createTextNode(label));row.append(l)}check(k===state.payload?.culprit?'검거 회피 성공':'범인 지목 성공',data[k].main,v=>data[k].main=v);for(const j of keys.filter(j=>j!==k))check(names[j].name+' 비밀 정답',data[k].secret[j],v=>data[k].secret[j]=v);const result=calculate({scores:data}).find(r=>r.k===k),sum=document.createElement('output');sum.textContent=`유지 +${result.keep} / 총 ${result.total}점`;row.append(sum);editor.append(row)}holder.append(editor);const next=document.createElement('button'),reset=document.createElement('button');const steps=['범인 추리·검거 회피 공개','비밀 추리 공개','비밀 유지 공개','총점 공개','우승자 공개','공개 완료'];function label(){next.textContent=steps[phase];next.disabled=phase>=5}next.onclick=()=>{if(phase<5){phase++;paint(true);label()}};reset.textContent='공개 초기화';reset.onclick=()=>{phase=0;draw(state);paint();label()};label();holder.append(next,reset);};
window.applyScorePhase=(n,animate=true)=>{phase=Math.max(0,Math.min(5,Number(n)||0));paint(animate)};
window.renderHudsonLED=render;
})();

;

(function(){
const HIGHLIGHT_MAP={};
const previousRender=render;
const previousOptions=options;
function targetFor(mode){return document.querySelector(mode==='belonging'?'#screen.belonging33 .clue31-content p':'#screen.truth44 .truth44-story');}
function prepare(mode,payload){
  const target=targetFor(mode); if(!target)return [];
  if(target.dataset.hlReady==='1')return [...target.querySelectorAll('.hl-phrase')];
  const original=target.textContent||'';
  const phrases=Array.isArray(payload.highlights)?payload.highlights:[];
  const ranges=[];
  for(const phrase of phrases){
    const pattern=phrase.split(/\s+/).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+');
    const m=new RegExp(pattern).exec(original);
    if(m)ranges.push({start:m.index,end:m.index+m[0].length});
  }
  ranges.sort((a,b)=>a.start-b.start);let pos=0;
  const fragment=document.createDocumentFragment();
  for(const r of ranges){if(r.start<pos)continue;fragment.append(document.createTextNode(original.slice(pos,r.start)));const span=document.createElement('span');span.className='hl-phrase';span.textContent=original.slice(r.start,r.end);fragment.append(span);pos=r.end;}
  fragment.append(document.createTextNode(original.slice(pos)));target.replaceChildren(fragment);target.dataset.hlReady='1';
  return [...target.querySelectorAll('.hl-phrase')];
}
function paint(mode,payload,step){const spans=prepare(mode,payload);step=Math.max(0,Math.min(spans.length,Number(step)||0));spans.forEach((el,i)=>el.classList.toggle('active',i<step));return step;}
render=function(s){previousRender(s);if(s.view==='belonging'||s.view==='truth'){
  const payload=s.payload||{};prepare(s.view,payload);paint(s.view,payload,payload.highlightStep);
  refreshControls();
}};
function refreshControls(){const box=$('options').querySelector('[data-highlight-controls]');if(!box)return;const spans=targetFor(state.view)?.querySelectorAll('.hl-phrase')||[];const count=[...spans].filter(x=>x.classList.contains('active')).length;box.querySelector('[data-hl-count]').textContent=`형광펜 ${count}/${spans.length}`;box.querySelector('[data-hl-next]').disabled=count>=spans.length;box.querySelector('[data-hl-all]').disabled=count>=spans.length;box.querySelector('[data-hl-reset]').disabled=count===0;}
function changeStep(action){if(!['belonging','truth'].includes(state.view))return;const payload=state.payload||{};const spans=prepare(state.view,payload);const count=spans.filter(el=>el.classList.contains('active')).length;const step=action==='next'?count+1:action==='all'?spans.length:0;state.payload={...payload,highlightStep:paint(state.view,payload,step)};$('payload').value=JSON.stringify(state,null,2);refreshControls();}
options=function(){previousOptions();if(!['belonging','truth'].includes(view))return;
  const box=document.createElement('div');box.dataset.highlightControls='1';box.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap';
  for(const [action,label] of [['next','형광펜 다음'],['reset','형광펜 초기화'],['all','형광펜 전체 표시']]){const b=document.createElement('button');b.type='button';b.setAttribute('data-hl-'+action,'');b.textContent=label;b.onclick=()=>changeStep(action);box.append(b);}
  const note=document.createElement('small');note.dataset.hlCount='1';box.append(note);$('options').append(box);refreshControls();
  const select=$('options').querySelector('select');if(select){const original=select.onchange;select.onchange=function(){if(state.payload)state.payload.highlightStep=0;original?.call(this);refreshControls();};}
};
window.renderHudsonLED=render;
})();

// Persistent LED renderer bridge. Stage changes draw once; steps, claims and timer never rebuild the art.
(function(){
  let identity='', lastStep=-1, clockState={}, serverOffset=0;
  let currView='blank';
  const screen=$('screen');
  function syncClock(){if(currView!=='timer')return;const t=clockState||{}, sec=Math.max(0,t.running?Math.ceil(((Number(t.end)||0)-Date.now()-serverOffset)/1000):Math.ceil(Number(t.remaining)||0));const node=screen.querySelector('.vote-clock-number');if(node){node.textContent=voteTime(sec);node.classList.toggle('urgent',sec<=5&&!!t.running);}}
  setInterval(syncClock,100);
  function setStep(s,n,animate){const v=s.view;n=Math.max(0,Number(n)||0);
    if(v==='belonging'||v==='truth')screen.querySelectorAll('.hl-phrase').forEach((node,i)=>node.classList.toggle('active',i<n));
    if(v==='vote')window.v42SetRevealSticky?.(n);
    if(v==='scoreResult')window.applyScorePhase?.(n,animate);
  }
  function syncInvest(p){if(!['locationSelect','location'].includes(currView))return;let label=screen.querySelector('.live-investigator');if(!label){label=document.createElement('div');label.className='live-investigator';screen.append(label)}label.textContent=p.investigatorName?'조사자 · '+p.investigatorName:'조사 완료';const used=new Set(p.selected||[]);screen.querySelectorAll('[data-zone]').forEach(n=>{const taken=used.has(n.dataset.zone);n.classList.toggle('used',taken);n.disabled=taken;});}
  function receive(message){const s=message.state;if(!s||s.schemaVersion!==1||!Object.hasOwn(labels,s.view))return;
    const key=String(s.id||'')+'|'+s.stage+'|'+s.view;const p=s.payload||{};const n=Number(s.step)||0;
    clockState=message.timer||{};serverOffset=Number(message.offset)||0;
    if(key!==identity){identity=key;currView=s.view;stage=s.stage;view=s.view;
      // Mutate only the live payload, leaving the local CG source untouched.
      state={schemaVersion:1,stage,view,payload:{...p,highlightStep:0,seconds:clockState.running?Math.max(0,Math.ceil((Number(clockState.end)-Date.now()-serverOffset)/1000)):Number(clockState.remaining)||0}};
      if(view==='retention')state.payload.elapsed=Math.max(0,Date.now()+serverOffset-(Number(p.start)||Date.now()+serverOffset));
      window.v42ResetRevealSticky?.();render(state);stopVoteClock();lastStep=-1;setStep(state,n,false);lastStep=n;
    }else if(n!==lastStep){setStep(state,n,true);lastStep=n;}
    syncInvest(p);syncClock();
  }
  window.addEventListener('message',ev=>{if(ev.source!==parent||ev.origin!==location.origin||ev.data?.type!=='hudson-led-state')return;receive(ev.data);});
  parent.postMessage({type:'hudson-led-ready'},location.origin);
})();
