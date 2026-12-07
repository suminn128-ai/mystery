
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, setPersistence, browserSessionPersistence, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getDatabase, ref, onValue, get, set, update } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js';

const config = {
  apiKey: 'AIzaSyAiZEPW1r-bcTGLV5NfQl9xdLU25E0TEMU',
  authDomain: 'mystery-56ddb.firebaseapp.com',
  projectId: 'mystery-56ddb',
  databaseURL: 'https://mystery-56ddb-default-rtdb.asia-southeast1.firebasedatabase.app',
  appId: '1:350224868193:web:f7466b754d6cd7a51b1b20'
};

const people = {
  player1: { uid: 'wbhdArORioW3fDgUx4WEkfiz10V2', name: '둠피스트' },
  player2: { uid: 'Wt2QIyy77fUDOfKj0pt3RIVi76w1', name: '시메트라' },
  player3: { uid: 'bJApSER0buXSdDWfDsBvj8I4kNJ2', name: '위도우메이커' },
  player4: { uid: 'OgLcjKcYYvhnEZ9aIkXuKQVZ7U92', name: '루시우' },
  host: { uid: 'vbX5iYCcJLYoKwC9WgvSmHBWHjD3', name: '진행자' },
  led: { name: 'LED 출력' },
  admin: { uid: '5vePfwQprueB7ZNZVFlbpFgQAs82', name: '제작진' }
};

const players = Object.keys(people).filter(k => k.startsWith('player'));
const phases = {
  waiting: '대기',
  briefing: '사건 브리핑',
  alibi: '용의자 소개',
  logs: '알리바이 대조',
  investigate: '현장 조사',
  round1: '1차 단서 공개·토론',
  vote1: '1차 투표',
  belongings: '소지품 공개',
  round2: '2차 단서 공개·토론',
  defense: '마지막 변론',
  vote2: '최종 투표 및 비밀 추리',
  reveal: '진상 공개',
  secretReveal: '비밀 공개',
  finalResult: '최종 결과'
};
const phaseKeys = Object.keys(phases);
const investigationOrder = ['player3', 'player4', 'player1', 'player2'];

const role = new URLSearchParams(location.search).get('role') || '';
const account = role;
const person = people[account];
const isPlayer = players.includes(role);
document.body.className = isPlayer ? 'mobile' : role === 'led' ? 'led' : 'desktop';

const app = initializeApp(config);
const auth = getAuth(app);
const db = getDatabase(app);
const el = document.querySelector('#app');
const statusEl = document.querySelector('#status');
const logoutBtn = document.querySelector('#logout');
const updateBtn = document.querySelector('#updateNotice');

let uid = '';
let online = false;
let ready = false;
let offset = 0;
let offs = [];
let pub = {};
let member = {};
let hostData = {};
let all = {};
let sub = {};
let epoch = '';
let tab = 'info';
let publicSection = 'brief';
let publicFilter = 'all';
let lastFocus = '';
let sceneKey = 'A';
let picked = [];
let voteDraft = '';
let secretDraft = {}, gradeDraft = {}, secretBusy = false;
let voteSubmitting = false;
const zoneNames = {"A1": "응접 탁자", "A2": "벽난로", "A3": "서류함", "A4": "책상 모서리", "A5": "사무실 바닥", "B1": "경호 데스크", "B2": "경호 데스크 서랍", "C1": "테이블", "C2": "화분 뒤", "D1": "샹들리에", "D2": "DJ 믹서", "D3": "장비 보관함"};
const locationDescriptions = {"A": "오브리가 경매 업무를 보는 호화로운 사무실.", "B": "유서 깊은 그랜드 갈라 홀의 입구. 경비가 삼엄하다.", "C": "그랜드 갈라 홀과 연결된 테라스. 앉아서 쉴 수 있다.", "D": "경매와 공연이 진행되는 경매장 무대. 공연 전까지 출입이 자유롭다."};
let noticeTimer = 0;
let versionTimer = 0;
let dismissedPopup = '';
let working = false;
let resetting = false;
let ledDisplay={}, ledSyncQueued=false, adminTab='game', previewOn=false, stageBusy=false;
let pendingAnchor = '';
let recordFlashAt = 0;

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const entries = o => Object.entries(o || {});
const name = k => people[k]?.name || k;
const stage = () => pub.stage || 'waiting';
const now = () => Date.now() + offset;
const mp = () => `members/${uid}`;
const sp = () => `submissions/${uid}`;
const empty = t => `<p class="empty">${esc(t || '아직 정보가 없습니다.')}</p>`;
const para = t => `<p class="copy">${esc(t || '아직 정보가 없습니다.')}</p>`;
const pill = (t, cls = '') => `<span class="pill ${cls}">${esc(t)}</span>`;
const button = (label, act, cls = '', disabled = false) => `<button class="${cls}" data-act="${esc(act)}" ${disabled ? 'disabled' : ''}>${esc(label)}</button>`;
const panel = (title, body, cls = '') => `<section class="paper panel ${cls}"><h2>${esc(title)}</h2>${body}</section>`;
const ownerKeyFromUid = targetUid => entries(people).find(([, v]) => v.uid === targetUid)?.[0] || '';
const nextPhase = key => phases[phaseKeys[phaseKeys.indexOf(key) + 1]] || '종료';
const focusFor = key => ({ waiting: 'info', briefing: 'public', alibi: 'info', logs: 'public', investigate: 'action', round1: 'clues', vote1: 'action', belongings: 'info', round2: 'clues', defense: 'public', vote2: 'action', reveal: 'info' }[key] || 'info');
const publicSectionFor = key => ({ briefing: 'brief', logs: 'logs', defense: 'released', round1: 'released', belongings: 'released', round2: 'released' }[key] || 'brief');
const activeTurnKey = () => {
  const order = pub.investigation?.order || investigationOrder;
  return order[pub.investigation?.turnIndex || 0] || '';
};

function notify(message) {
  const node = document.querySelector('#notice');
  node.textContent = message;
  node.style.display = 'block';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => node.style.display = 'none', 4500);
}

function fail(err) {
  console.error(err);
  if(role==='led'){const n=document.getElementById('ledConnection');if(n)n.textContent='연결 오류 · '+(err?.code||err?.message||'확인 필요');}
  notify('오류: ' + (err?.code || err?.message || err));
}

function watch(path, fn) {
  offs.push(onValue(ref(db, path), snap => {
    fn(snap.val() ?? {});
    render();
  }, fail));
}

function stop() {
  offs.forEach(off => off());
  offs = [];
  uid = '';
  ledDisplay={};adminTab='game';previewOn=false;document.body.classList.remove('led-live');const lt=document.getElementById('ledTools');if(lt)lt.hidden=true;const cp=document.getElementById('cgPreview');if(cp){cp.hidden=true;cp.replaceChildren();}
  online = false;
  ready = false;
  offset = 0;
  pub = {};
  member = {};
  hostData = {};
  all = {};
  sub = {};
  epoch = '';
  tab = 'info';
  publicSection = 'brief';
  publicFilter = 'all';
  sceneKey = 'A';
  picked = [];
  voteDraft = '';
  voteSubmitting = false;
  secretDraft={};gradeDraft={};secretBusy=false;
  lastFocus = '';
  dismissedPopup = '';
  pendingAnchor = '';
  recordFlashAt = 0;
}

function links() {
  return Object.keys(people).map(k => {
    const label = k === 'led' ? 'LED 출력' : name(k);
    return `<a class="access" href="?role=${k}"><span>${esc(label)}</span><span>↗</span></a>`;
  }).join('');
}

function loginView() {
  document.querySelector('#heading').textContent = person ? (role === 'led' ? 'LED 출력' : `${person.name} 전용`) : '탐정 수첩';
  logoutBtn.hidden = true;
  el.innerHTML = person
    ? `<section class="panel login"><h2>${esc(role === 'led' ? 'LED 출력' : person.name)} 입장</h2><form id="login"><label for="pw">개인 비밀번호</label><input id="pw" type="password" autocomplete="current-password" required><button class="primary" type="submit">입장하기</button></form><p id="loginerror" class="muted"></p></section>`
    : panel('접속 화면 선택', `<div class="access-grid">${links()}</div>`);

  document.querySelector('#login')?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    try {
      await signInWithEmailAndPassword(auth, account + '@mystery.example', document.querySelector('#pw').value);
    } catch (err) {
      document.querySelector('#loginerror').textContent = '로그인 실패: ' + err.code;
      btn.disabled = false;
    }
  });
}

function timeLeft() {
  const timer = pub.timer || {};
  return Math.max(0, Math.ceil(timer.running ? (timer.end - now()) / 1000 : (timer.remaining || 0)));
}

function clock() {
  const n = timeLeft();
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}

function setPopupImage(card) {
  const wrap = document.querySelector('#popupImage');
  if (!wrap) return;
  wrap.innerHTML = imageSlot(card?.image, card?.location || '정보 카드');
}

function tick() {
  const timer = pub.timer || {};
  if(role==='led')return;
  if(stage()==='vote2'&&pub.timer?.duration>0&&timeLeft()<=0){const b=document.querySelector('[data-act=secretSubmit]');if(b)b.disabled=true;if(role==='admin'&&pub.secretOpen&&!secretBusy){secretBusy=true;update(ref(db),{'public/secretOpen':false}).catch(fail).finally(()=>secretBusy=false);}}
  const retention = document.querySelector('#retentionValue'); if(retention && pub.secretDisplay){const t=Math.min(1,Math.max(0,(now()-pub.secretDisplay.start)/2500));retention.textContent=Math.round(100+(pub.secretDisplay.retentionPercent-100)*t)+'%';}
  const left = timeLeft();
  const warn = (timer.duration || 0) > 0 && (timer.running || left > 0);
  document.querySelectorAll('[data-clock]').forEach(node => {
    node.textContent = clock();
    node.classList.toggle('orange', warn && left <= 20 && left > 10);
    node.classList.toggle('red', warn && left <= 10);
  });

  const event = pub.event;
  const eventKey = event ? `${epoch}:${event.id}:${event.until}` : '';
  const show = !!(!(role==='led'&&['secretReveal','finalResult'].includes(stage())) && uid && event && dismissedPopup !== eventKey && now() < event.until && ['host', 'led', ...players].includes(role));
  const popup = document.querySelector('#popup');
  popup.hidden = !show;
  if (show) {
    if (popup.dataset.id !== eventKey) {
      popup.dataset.id = eventKey;
      popup.querySelector('.poptitle').textContent = event.card?.title || '새로운 정보 공개';
      popup.querySelector('.popbody').innerHTML = para(event.card?.body || '');
      setPopupImage(event.card || {});
    }
    popup.querySelector('.popcount').textContent = `${Math.max(1, Math.ceil((event.until - now()) / 1000))}초 후 공개 정보에 자동 등록됩니다.`;
  } else {
    popup.dataset.id = '';
  }

  if (role === 'admin' && online && ready && pub.event && now() >= pub.event.until) queue();
}
setInterval(tick, 250);

function top() { return `<div class="stage"><span>${String(phaseKeys.indexOf(stage())).padStart(2,'0')} · ${esc(phases[stage()]||stage())}</span><span class="timer" data-clock>${clock()}</span></div>`; }

function imageSlot(url, label = '이미지') {
  const safe = typeof url === 'string' && /^(https?:|data:image|\.\/assets\/|assets\/)/.test(url);
  return `<div class="image-slot">${safe ? `<img src="${esc(url)}" alt="${esc(label)}">` : `<div><div class="image-icon">✦</div><small>${esc(label)}</small></div>`}</div>`;
}

function clueCard(card, extra = '', large = false) {
  return `<article class="card ${large?'large-card':''}"><div class="evidence"><h3>${esc(card?.title || '단서')}</h3>${imageSlot(card?.image, card?.title || '단서 이미지')}${para(card?.body || '')}</div>${extra?`<div class="clue-actions">${extra}</div>`:''}${card?.owner?`<small>공개: ${esc(name(card.owner))}</small>`:''}</article>`;
}

function timeline(rows) {
  const list = Array.isArray(rows) ? rows : [];
  return list.length ? `<ol class="timeline">${list.map(r => `<li><time>${esc(r.time || '')}</time><div>${esc(r.body || '')}</div></li>`).join('')}</ol>` : empty('시간 정보가 없습니다.');
}

function logRows() {
  const rows = [...(pub.records || [])];
  rows.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  if (!rows.length) return empty('출입 기록이 아직 없습니다.');
  return `<div class="logtable"><div class="loghead"><span>시각 / 구분</span><span>기록</span></div>${rows.map(row => {
    const io = row.io || (/OUT|퇴실/.test(row.event || '') ? 'OUT' : 'IN');
    return `<div class="logrow"><div><time>${esc(row.time)}</time> <span class="io ${io === 'OUT' ? 'out' : 'in'}">${esc(io)}</span></div><span>${esc(row.record || row.event || '')}</span></div>`;
  }).join('')}</div>`;
}

function releasedCards(groupKey) {
  const source = pub.released?.[groupKey] || {};
  const list = entries(source).filter(([, card]) => publicFilter === 'all' || card.owner === publicFilter).map(([, card]) => clueCard(card));
  return list.length ? list.join('') : empty('아직 공개된 정보가 없습니다.');
}

function publicInfo() {
  const nav = `<div class="subnav publicnav ${entries(pub.revealedTruth).length?'four':''}">${[
    ['brief', '사건 브리핑'],
    ['logs', '알리바이·출입 기록'],
    ['released', '공개 단서'], ...(entries(pub.revealedTruth).length?[['truth','진상 공개']]:[])
  ].map(([k, label]) => button(label, `publicSection:${k}`, publicSection === k ? 'active' : '')).join('')}</div>`;

  if(publicSection==='truth'&&entries(pub.revealedTruth).length)return nav+entries(pub.revealedTruth).map(([k,t])=>panel(name(k)+(t.isCulprit?' · 진범':''),para(t.body))).join('');
  if (publicSection === 'brief') {
    return nav + panel('사건 브리핑', pub.briefing ? para(pub.briefing) : empty('브리핑 정보가 아직 없습니다.'));
  }

  if (publicSection === 'logs') {
    const alibis = entries(pub.logs).length
      ? `<div class="log-board">${entries(pub.logs).map(([k, data]) => `<article class="alibi"><div class="helper-line"><strong>${esc(name(k))}</strong>${pill('알리바이')}</div><p>${esc(data.alibi || '')}</p></article>`).join('')}</div>`
      : empty('알리바이가 아직 공개되지 않았습니다.');
    return nav + panel('알리바이', alibis) + panel('출입 기록', logRows());
  }

  const filter = `<div class="filterbar"><label for="ownerFilter">인물별 보기</label><select id="ownerFilter"><option value="all">전체 인물</option>${players.map(k => `<option value="${k}" ${publicFilter === k ? 'selected' : ''}>${esc(name(k))}</option>`).join('')}</select></div>`;
  return nav + panel('공개 정보', `${filter}
    <div class="release-group"><div class="group-head"><strong>1차 공개 단서</strong>${pill(String(entries(pub.released?.round1 || {}).filter(([, v]) => publicFilter === 'all' || v.owner === publicFilter).length) + '건')}</div>${releasedCards('round1')}</div>
    <div class="release-group"><div class="group-head"><strong>소지품 공개</strong>${pill(String(entries(pub.released?.belongings || {}).filter(([, v]) => publicFilter === 'all' || v.owner === publicFilter).length) + '건')}</div>${releasedCards('belongings')}</div>
    ${entries(pub.released?.supplemental).length && publicFilter === 'all' ? `<div class="release-group"><div class="group-head"><strong>보조탐정 추가 조사</strong>${pill(String(entries(pub.released.supplemental).length)+'건')}</div>${releasedCards('supplemental')}</div>` : ''}
    <div class="release-group"><div class="group-head"><strong>2차 공개 단서</strong>${pill(String(entries(pub.released?.round2 || {}).filter(([, v]) => publicFilter === 'all' || v.owner === publicFilter).length) + '건')}</div>${releasedCards('round2')}</div>`);
}

function requestState(kind, id) {
  const req = sub.requests?.[kind];
  if (!req) return '';
  if (req.id !== id && !(kind === 'belongings' && id === 'item')) return '';
  if (req.status === 'pending') return pill('제작진 승인 대기', 'wait');
  if (req.status === 'approved') return pill('팝업 진행 중', 'wait');
  if (req.status === 'done') return pill('공개 완료', 'ok');
  if (req.status === 'rejected') return pill('재요청 가능', 'bad');
  return '';
}

function requestButton(kind, id, label = '공개하기') {
  const req = sub.requests?.[kind];
  const statePill = requestState(kind, id);
  if (statePill && req?.status !== 'rejected') return statePill;
  return button(label, `request:${kind}:${id}`, 'primary', req?.status === 'pending' || req?.status === 'approved');
}

function infoView() {
 const facts=Array.isArray(member.facts)?member.facts:[];
 const actual=String(member.actual||'').split(/\n+/).map(t=>t.trim()).filter(Boolean);
 const flashElapsed=Date.now()-recordFlashAt;
 const flash=recordFlashAt && flashElapsed<1800 ? ' record-flash' : '';
 return `<section id="recordbox" class="paper panel${flash}" style="--flash-delay:-${Math.max(0,Math.min(1800,flashElapsed))}ms"><h2>인물 기록</h2><h1>${esc(person.name)}</h1><div class="leadrole">${para(member.role)}</div></section>`
 +panel('개인 타임라인',timeline(member.timeline))
 +panel('알리바이',para(member.alibi))
 +(entries(member.claimedTimeline).length?panel('주장할 알리바이',timeline(member.claimedTimeline)):'')
 +panel('실제 행적',`<details><summary>상세 행적 확인</summary>${actual.length?`<ul class="actual-list">${actual.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:empty()}</details>`)
 +panel('점수 규칙',para('범인 추리·검거 회피 성공 5점 / 타인의 핵심 비밀 정답당 1점(최대 3점) / 자신의 핵심 비밀을 아무도 맞히지 못하면 2점 / 총 10점'))
 +panel('비공개 정보',para(member.secret)+(member.goal?`<h3>역할 목표</h3>${para(member.goal)}`:''))
 +panel('내가 알고 있는 사실',facts.length?`<ul class="facts">${facts.map(([t,b])=>`<li><strong>${esc(t)}</strong>${para(b)}</li>`).join('')}</ul>`:para(member.known))
 +`<section id="belongingsbox" class="paper panel"><h2>내 소지품</h2>${member.belonging?clueCard(member.belonging,stage()==='belongings'?requestButton('belongings','item'):''):empty()}</section>`
 +`<section id="storybox" class="paper story ${stage()==='reveal'?'highlight':''}"><h2>과거 및 범행 동기</h2>${para(member.story?.past)}</section>`;
}

function cluesView() {
  const clueEntries = entries(member.clues || {});
  if (!clueEntries.length) return panel('내 단서', empty('현장 조사 이후 단서가 자동 지급됩니다.'));

  const body = clueEntries.map(([id, card]) => {
    let actions = '';
    if (stage() === 'round1') {
      if ((!sub.requests?.round1 || sub.requests.round1.id === id || sub.requests.round1.status === 'rejected') && (!sub.first || sub.first === id)) actions = requestButton('round1', id, '공개하기');
      else actions = pill('이번 차수에 사용하지 않는 단서');
    } else if (stage() === 'round2' && sub.first && sub.first !== id) {
      actions = requestButton('round2', id, '공개하기');
    } else if (stage() === 'round2' && sub.first === id) {
      actions = pill('1차 공개 완료', 'ok');
    }
    return clueCard(card, actions || requestState('round1', id) || requestState('round2', id));
  }).join('');

  return panel('내 단서', `<div class="helper-line"><strong>${clueEntries.length}/2개 확보</strong><span>현장 조사에서 자동 확보된 단서입니다.</span></div>${body}`);
}

function voteView(kind) {
  const current = sub[kind] || '';
  const locked = !!current || !pub.voteOpen || voteSubmitting;
  return `<div class="vote-grid">${players.map(k => {
    const mine = people[k].uid === uid;
    const label = `${name(k)}${mine ? ' (본인)' : ''}`;
    return button(label, `vote:${kind}:${k}`, mine ? 'self' : ((current || voteDraft) === k ? 'active primary' : ''), mine || locked);
  }).join('')}</div>${current ? `<p class="vote-status">제출 완료: ${esc(name(current))}</p>` : `<p class="vote-status">${!pub.voteOpen ? '투표가 마감되었습니다.' : voteDraft ? `선택: ${esc(name(voteDraft))}` : '용의자를 선택해 주세요.'}</p><div class="vote-actions">${button(voteSubmitting?'제출 중…':'투표하기','voteConfirm:'+kind,'primary',locked||!voteDraft)}</div><p class="muted vote-hint">제출 전에는 선택을 변경할 수 있습니다. 제출 후에는 변경할 수 없습니다.</p>`}`;
}

function investigationView() {
  const catalogue = pub.catalogue || {};
  const locEntries = entries(catalogue).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
  const location = catalogue[sceneKey] || locEntries[0]?.[1];
  const currentPlayer = activeTurnKey();
  const myDone = entries(member.clues).length === 2;
  const canAct = currentPlayer === role && !myDone && !sub.selection;

  if (!sceneKey && locEntries[0]) sceneKey = locEntries[0][0];

  const summary = picked.length ? `<div class="choice-summary">${picked.map(id => {
    const z = entries(catalogue).flatMap(([, loc]) => entries(loc.zones || {})).find(([zoneId]) => zoneId === id)?.[1];
    const room = locEntries.find(([, loc]) => loc.zones?.[id])?.[1];
    return pill(`${room?.name || ''} · ${zoneNames[id] || z?.label || id}`);
  }).join('')}</div>` : '';

  const buttons = locEntries.map(([key, loc]) => `<button data-act="scene:${key}" class="${sceneKey===key?'active':''}" aria-label="${esc(loc.name)}" title="${esc(loc.name)}"><b>${loc.order}</b></button>`).join('');
  const zoneButtons = entries(location?.zones || {}).map(([id, zone]) => {
    const taken = !!pub.claims?.[id];
    const mine = pub.claims?.[id] === uid;
    const selected = picked.includes(id);
    const disabled = (!selected && picked.length >= 2) || (taken && !mine) || !canAct;
    return `<button class="hot hotspot ${taken && !mine ? 'taken' : ''} ${selected ? 'selected' : ''}" style="left:${zone.x}%;top:${zone.y}%" data-act="pick:${id}" ${disabled ? 'disabled' : ''}>${esc(zone.label)}</button>`;
  }).join('');

  const body = `
    ${myDone ? `<div class="invest-done"><h3>조사 완료</h3>${button('내 단서 보기','tab:clues','primary')}</div>` : ''}
    ${!myDone ? `<div class="invest-wrap" id="investboard"><div class="scene-meta"><strong>${esc(location?.name || '')}</strong>${pill(canAct?`${picked.length}/2 선택`:sub.selection?'확정 완료 · 지급 대기':'대기중', canAct&&picked.length===2?'ok':'')}</div><p class="scene-description">${esc(locationDescriptions[sceneKey] || '')}</p><div class="scene-layout"><div class="scene scene-stage"><img src="${esc(location?.image || '')}" alt="${esc(location?.name || '조사 장소')}" width="836" height="470">${zoneButtons}</div><aside class="scene-sidebar"><div class="roomnav scene-nav">${buttons}</div></aside></div><div class="invest-footer">${summary}${button('두 곳 확정하기','invest:confirm','primary',picked.length!==2||!canAct)}</div></div>`:''}
  `;
  return panel('현장 조사', body, 'invest-panel');
}

function actionsView() {
  if (stage() === 'investigate') return investigationView();
  if (stage() === 'vote1') return panel('1차 투표', voteView('vote1'));
  if (stage() === 'vote2') return panel('최종 투표', voteView('vote2')) + secretPlayerView();
  if (stage() === 'reveal') return panel('결과 공개', `<p class="copy">범인 공개 이후에는 <strong>내 정보</strong> 탭의 <strong>과거 및 범행 동기</strong> 섹션을 확인해 주세요.</p>${button('내 정보로 이동', 'tab:info', 'primary')}`);

  const guide = {
    waiting: '제작진이 게임을 시작하면 진행 단계와 함께 필요한 화면이 자동으로 전환됩니다.',
    briefing: '사건 브리핑은 공개 정보 탭에서 확인할 수 있습니다.',
    alibi: '지금은 각자의 알리바이를 바탕으로 발언하는 단계입니다.',
    logs: '공개 정보 탭에서 알리바이와 출입 기록을 확인해 주세요.',
    round1: '내 단서 탭에서 1차로 공개할 단서를 골라 공개 요청을 보내세요.',
    belongings: '내 정보 탭에서 소지품을 읽고 공개 요청을 보낼 수 있습니다.',
    round2: '내 단서 탭에서 남은 단서를 2차 공개 요청으로 제출하세요.',
    defense: '공개 정보 탭을 보며 최후 변론을 진행하는 단계입니다.'
  };
  return panel('현재 단계 안내', para(guide[stage()] || '이 단계의 안내가 없습니다.'));
}

function playerTabs() {
 return `<nav class="tabs">${[['info','내 정보'],['clues','내 단서'],['public','공개 정보'],...(['investigate','vote1','vote2'].includes(stage())?[['action',stage()==='investigate'?'현장 조사':stage()==='vote2'?'투표·비밀':'투표']]:[])].map(([k,t])=>button(t,'tab:'+k,tab===k?'active':'')).join('')}</nav>`;
}

function playerView() { const content=tab==='clues'?cluesView():tab==='public'?publicInfo():tab==='action'&&['investigate','vote1','vote2'].includes(stage())?actionsView():infoView();return `<div class="content">${content}</div>${playerTabs()}`; }

function tally(kind) {
  const counts = Object.fromEntries(players.map(k => [k, 0]));
  players.forEach(pk => {
    const target = all.submissions?.[people[pk].uid]?.[kind];
    if (counts[target] !== undefined) counts[target] += 1;
  });
  return counts;
}

function resultsPanel() {
  const make = kind => {
    const counts = role === 'admin' ? tally(kind) : (hostData.results?.[kind] || Object.fromEntries(players.map(k=>[k,0])));
    const max = Math.max(1, ...Object.values(counts));
    return `<div class="host-results">${players.map(k => `<article class="result-card"><strong>${esc(name(k))}</strong><div><div class="bar"><i style="width:${counts[k] / max * 100}%"></i></div></div><b>${counts[k]}</b></article>`).join('')}</div>`;
  };
  return panel('1차 투표 현황', make('vote1')) + panel('최종 투표 현황', make('vote2'));
}

function scriptText() {
  return hostData.scripts?.[stage()] || `진행 멘트 준비 중 · 현재 단계는 ${phases[stage()] || stage()}입니다.`;
}

function supplementalHostView() {
 const reports=entries(hostData.supplementalReports);
 if(!reports.length) return '';
 return panel('보조탐정 추가 조사 보고',reports.map(([id, report])=>`<div class="cue-note supplemental-report"><strong>${esc(report.sender || '보조탐정')} · ${pub.released?.supplemental?.[id] ? '공개 완료' : pub.event?.kind === 'supplemental' && pub.event?.clueId === id ? '공개 중' : '진행자 전용 · 출연진 미공개'}</strong>${para(report.announcement)}${clueCard(report.card)}</div>`).join(''));
}
function hostView() {
 const script=scriptText(),lines=script.split('\n'),read=lines.filter(x=>x.startsWith('“')&&!x.startsWith('“(동률')),notes=lines.filter(x=>!read.includes(x));
 const cue=`<div class="cue"><p class="cue-read">${esc(read.join('\n')||script)}</p>${notes.length&&read.length?`<div class="cue-note"><strong>진행 참고사항</strong>${notes.map(para).join('')}</div>`:''}${stage()==='investigate'?`<div class="cue-note"><strong>현재 조사 출연자</strong><p>${esc(name(activeTurnKey())||'조사 완료')}</p></div>`:''}<div class="cue-next">다음 단계 · ${esc(nextPhase(stage()))}</div></div>`;
 return `<div class="content"><div class="hostgrid"><div>${supplementalHostView()}${panel(phases[stage()]+' · 진행 큐카드',cue)}${['vote1','vote2','reveal'].includes(stage())?resultsPanel():''}${secretHostView()}</div><div>${publicInfo()}</div></div></div>`;
}

function ledView() { return ''; } // live output uses renderLed()

function progressCard(playerKey) {
  const playerUid = people[playerKey].uid;
  const selectionDone = !!(all.submissions?.[playerUid]?.selection?.a && all.submissions?.[playerUid]?.selection?.b);
  const firstReq = all.submissions?.[playerUid]?.requests?.round1?.status || '미제출';
  const bagReq = all.submissions?.[playerUid]?.requests?.belongings?.status || '미제출';
  const secondReq = all.submissions?.[playerUid]?.requests?.round2?.status || '미제출';
  const v1 = all.submissions?.[playerUid]?.vote1 ? name(all.submissions[playerUid].vote1) : '미투표';
  const v2 = all.submissions?.[playerUid]?.vote2 ? name(all.submissions[playerUid].vote2) : '미투표';
  const statusPill = val => val === 'done' ? pill('완료', 'ok') : val === 'approved' ? pill('팝업 중', 'wait') : val === 'pending' ? pill('승인 대기', 'wait') : val === 'rejected' ? pill('반려', 'bad') : pill('미제출');
  return `<article class="progress-card"><h3>${esc(name(playerKey))}</h3><div class="progress-row"><strong>현장 조사</strong><div>${selectionDone ? pill('2개 확보 완료', 'ok') : pill('대기')}</div></div><div class="progress-row"><strong>1차 공개</strong><div>${statusPill(firstReq)}</div></div><div class="progress-row"><strong>소지품</strong><div>${statusPill(bagReq)}</div></div><div class="progress-row"><strong>2차 공개</strong><div>${statusPill(secondReq)}</div></div><div class="progress-row"><strong>1차 투표</strong><div>${esc(v1)}</div></div><div class="progress-row"><strong>최종 투표</strong><div>${esc(v2)}</div></div></article>`;
}

function approvalList() {
  const items = [];
  players.forEach(playerKey => {
    const playerUid = people[playerKey].uid;
    ['round1', 'belongings', 'round2'].forEach(kind => {
      const req = all.submissions?.[playerUid]?.requests?.[kind];
      if (!req || req.status !== 'pending') return;
      const card = kind === 'belongings' ? all.members?.[playerUid]?.belonging : all.members?.[playerUid]?.clues?.[req.id];
      if (!card) return;
      items.push(`<article class="approval-card"><div class="helper-line"><strong>${esc(name(playerKey))}</strong>${pill(kind === 'round1' ? '1차 공개 요청' : kind === 'round2' ? '2차 공개 요청' : '소지품 공개 요청', 'wait')}</div>${clueCard(card)}<div class="approval-actions">${button('승인', `approve:${playerUid}:${kind}`, 'primary')}${button('반려', `reject:${playerUid}:${kind}`)}</div></article>`);
    });
  });
  return items.length ? `<div class="request-list">${items.join('')}</div>` : empty('현재 승인 대기 중인 공개 요청이 없습니다.');
}

function stageButtons() {
  return `<div class="phase-grid">
    ${button('00 · 대기', 'phase:waiting', stage() === 'waiting' ? 'phase active' : 'phase')}
    <div class="phase-group"><p class="eyebrow">1편</p>${['briefing', 'alibi', 'logs', 'investigate', 'round1', 'vote1'].map(k => button(`${String(phaseKeys.indexOf(k)).padStart(2, '0')} · ${phases[k]}`, `phase:${k}`, stage() === k ? 'phase active' : 'phase')).join('')}</div>
    <div class="phase-group"><p class="eyebrow">2편</p>${['belongings', 'round2', 'defense', 'vote2', 'reveal'].map(k => button(`${String(phaseKeys.indexOf(k)).padStart(2, '0')} · ${phases[k]}`, `phase:${k}`, stage() === k ? 'phase active' : 'phase')).join('')}</div>
  </div>`;
}

function controlsView() {
  return panel('공개 승인', approvalList())
    + panel('타이머', `<div class="timer-controls">${button('30초', 'timer:30')}${button('3분', 'timer:180')}${button('5분', 'timer:300')}${button('시작', 'start', 'primary')}${button('일시정지', 'pause')}${button('초기화', 'reset')}</div><p class="muted" style="margin-top:12px">20초 이하 주황 · 10초 이하 빨강 / 투표는 시간이 끝나도 단계가 유지되는 동안 계속 가능합니다.</p>`);
}

function utilityView() {
  return `<details class="panel"><summary>보조 제어 · 비상 복구 / 테스트 설정</summary><div class="tiny-buttons" style="margin-top:14px">${['info', 'clues', 'public', 'action'].map((k, i) => button(['내 정보', '내 단서', '공개 정보', '조사·투표'][i], `focus:${k}`)).join('')}</div><p class="muted" style="margin:12px 0">진행 단계가 원칙적으로 화면을 자동 전환합니다. 이 버튼은 비상 상황에서만 사용하세요.</p><div class="access-grid">${links()}</div><div style="margin-top:12px">${button('전체 테스트 초기화', 'seed', 'danger', resetting)}</div></details>`;
}

let supplementalSending=false;
function supplementalEligible(data,id) {
 const p=data.public||{};
 const selected=entries(data.submissions).some(([,v])=>v.selection?.a===id||v.selection?.b===id);
 return ['vote1','belongings','round2','defense'].includes(p.stage) && !(p.stage==='vote1' && p.voteOpen) && !selected && !p.claims?.[id] && !p.released?.supplemental?.[id] && !p.released?.round1?.[id] && !p.released?.round2?.[id];
}
function supplementalAdminView() {
 const reports=entries(all.private?.supplemental);
 if(!reports.length) return '';
 return panel('보조탐정 추가 조사',reports.map(([id,report])=>{
 const card=all.private?.clues?.[report.clueId];
 if(!card) return '';
 const sent=!!all.host?.supplementalReports?.[id], claimed=!!pub.claims?.[id];
 const published=!!(pub.released?.supplemental?.[id]||pub.released?.round1?.[id]||pub.released?.round2?.[id]);
 const busy=!!pub.event;
 const eligible=supplementalEligible(all,id);
 const status=published?'공개 완료':claimed?'현장 조사에서 선택됨 · 추가 공개 불필요':busy&&pub.event?.kind==='supplemental'&&pub.event?.clueId===id?'공개 중':sent?'진행자 전송 완료 · 출연진 미공개':'전송 전';
 return `<div class="cue-note"><strong>${esc(card.title)} · ${esc(status)}</strong>${para(report.announcement)}<div class="tools">${button('진행자에게 전송','supplementalHost:'+id,'',!eligible||sent||supplementalSending)}${button('출연진에게 전송','supplementalPublic:'+id,'primary',!eligible||!sent||busy||supplementalSending)}</div><p class="muted">1차 투표 마감 이후~최후 변론 단계 · 미선택 단서만 전송 가능</p></div>`;
 }).join(''));
}
async function sendSupplemental(id,target) {
 if(role!=='admin'||uid!==people.admin.uid||!online||!ready||resetting||supplementalSending) return;
 supplementalSending=true;render();
 try {
  const data=(await get(ref(db,'/'))).val()||{};
  const report=data.private?.supplemental?.[id];
  const base=report&&data.private?.clues?.[report.clueId];
  if(!base||!supplementalEligible(data,id)) return notify('현재 추가 조사 결과를 전송할 수 없습니다.');
  const sent=data.host?.supplementalReports?.[id];
  const card={...base,owner:'보조탐정'};
  if(target==='host') {
   if(sent) return notify('이미 진행자에게 전송했습니다.');
   await update(ref(db),{['host/supplementalReports/'+id]:{sender:report.sender,announcement:report.announcement,card,sentAt:now()}});
   notify('진행자 PC에만 보고를 전송했습니다.');
  } else {
   if(!sent) return notify('진행자에게 먼저 전송해 주세요.');
   if(data.public?.event) return notify('기존 팝업이 종료된 후 전송해 주세요.');
   if(!confirm('보조탐정의 추가 조사 결과를 출연진에게 공개하시겠습니까?')) return;
   const publicCard={...card,body:report.announcement+'\n\n'+(card.body||'')};
   const event={id:String(Date.now()),kind:'supplemental',clueId:id,group:'supplemental',recordId:id,card:publicCard,until:now()+15000};
   await update(ref(db),{'public/event':event,'public/focus':{id:String(Date.now()),tab:'public',publicSection:'released'},ledDisplay:ledCard(event)});
   notify('출연진 공개를 시작했습니다.');
  }
 } catch(err){fail(err);} finally{supplementalSending=false;render();}
}
function adminView() {
 const status=v=>v==='done'?'완료':v==='pending'?'승인 대기':v==='approved'?'공개 중':v==='rejected'?'반려':'—';
 const rows=players.map(k=>{const r=all.submissions?.[people[k].uid]||{},q=r.requests||{};return `<tr><td><strong>${esc(name(k))}</strong></td><td>${r.selection?'2/2':'0/2'}</td><td>${status(q.round1?.status)}</td><td>${r.vote1?'완료':'—'}</td><td>${status(q.belongings?.status)}</td><td>${status(q.round2?.status)}</td><td>${r.vote2?'완료':'—'}</td><td>${r.secretAnswers?'완료':'—'}</td></tr>`;}).join('');
 const nav=phaseKeys.map((k,i)=>(i===1||i===7?`<small>${i===1?1:2}편</small>`:'')+button(String(i).padStart(2,'0')+' · '+phases[k],'phase:'+k,stage()===k?'active':'')).join('');
 const k=stage();
 const voteCount=kind=>players.filter(p=>all.submissions?.[people[p].uid]?.[kind]).length;
 const voteControls=kind=>`<p>투표 제출 ${voteCount(kind)}/4명 · ${pub.voteOpen?'접수 중':'마감'}</p><div class="tools">${button('투표 마감','closeVote','primary',!pub.voteOpen||(kind==='vote2'&&voteCount(kind)<4))}${kind==='vote1'?button('LED 투표 결과','ledVote','',pub.voteOpen):button('동률 재투표','revote','',pub.voteOpen||pub.secretOpen||voteCount(kind)!==4||!isTie())}</div>`;
 const controls=k==='vote2'?voteControls('vote2')+secretAdminView():k==='vote1'?voteControls('vote1'):['secretReveal','finalResult'].includes(k)?secretAdminView():k==='investigate'?`<div class="notice">위도우메이커 → 루시우 → 둠피스트 → 시메트라</div><p>현재 조사 차례 · ${esc(name(activeTurnKey())||'조사 완료')}</p>`:['round1','round2','belongings'].includes(k)?approvalList():k==='reveal'?`${button('최종 투표 결과 LED','ledVote')}${button('실제 범인 LED','ledCulprit')}${button('CG 송출 제어로 이동','adminTab:cg','primary')}`:empty('현재 단계에 추가 제어가 필요하지 않습니다.');
 const timerPanel=['round1','round2','vote1','vote2'].includes(k)?panel('타이머',`<div class="tools">${k==='vote2'?button((pub.timer?.duration===30?'재투표 30초':'3분'),'timer:'+(pub.timer?.duration===30?30:180)):k==='vote1'?button('30초','timer:30'):button(k==='round1'?'3분':'5분','timer:'+(k==='round1'?180:300))}${button('시작','start','primary')}${button('정지','pause')}${button('초기화','reset')}</div><p class="muted">${k==='vote2'?'비밀 답안은 타이머 종료 시 마감됩니다. 투표는 제작진 마감 전까지 제출할 수 있습니다.':'타이머 시작 시 LED도 타이머 화면으로 전환합니다.'}</p>`):'';
 const progress=panel('전체 진행 현황',`<div class="tablewrap"><table><thead><tr>${['출연자','조사','1차 공개','1차 투표','소지품','2차 공개','최종 투표','비밀 추리'].map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`);
 const game=panel('현재 단계 관리',controls)+supplementalAdminView()+timerPanel+progress+(['vote1','vote2','reveal'].includes(k)?resultsPanel():'')+utilityView();
 return `<div class="content"><div class="deskgrid"><aside>${nav}</aside><div class="work"><div class="admin-tabs">${button('게임 진행','adminTab:game',adminTab==='game'?'primary':'')}${button('CG 송출 제어','adminTab:cg',adminTab==='cg'?'primary':'')}</div>${adminTab==='cg'?cgControlView()+timerPanel:game}</div></div></div>`;
}

function receivePublic(v) {
  const previousStage = stage();
  const previousEventId = pub.event?.id;
  pub = v || {};
  if (pub.event?.kind === 'supplemental' && pub.event.id !== previousEventId) publicFilter = 'all';
  if (stage() !== previousStage) voteDraft = ''; 
  if (pub.session !== epoch) {
    epoch = pub.session; secretDraft = {}; gradeDraft = {}; 
    dismissedPopup = '';
    publicSection = 'brief';
    publicFilter = 'all';
    sceneKey = 'A';
    picked = [];
    voteDraft = '';
    voteSubmitting = false;
    tab = 'info';
    lastFocus = '';
    pendingAnchor = isPlayer ? 'top' : '';
    recordFlashAt = 0;
  }

  if (isPlayer && pub.focus?.id && pub.focus.id !== lastFocus) {
    lastFocus = pub.focus.id;
    tab = pub.focus.tab || tab;
    if (pub.focus.publicSection) publicSection = pub.focus.publicSection;
    pendingAnchor = pub.focus.anchor || (stage()==='alibi'?'recordbox':stage()==='belongings'?'belongingsbox':'top');
    if(stage()==='alibi') recordFlashAt=Date.now();
  }

  
}

function scrollStory() {
  const box = document.querySelector('#storybox');
  if (!box) return;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  box.classList.add('spotlight');
  setTimeout(() => box.classList.remove('spotlight'), 3800);
}

async function queue() {
  if (working || resetting) return;
  working = true;
  try {
    const snap = await get(ref(db, '/'));
    const data = snap.val() || {};
    const patch = {};

    if (data.public?.event && now() >= data.public.event.until) {
      const ev = data.public.event;
      patch[`public/released/${ev.group}/${ev.recordId}`] = ev.card;
      patch['public/current'] = ev.card;
      patch['public/event'] = null;
      if (ev.kind !== 'supplemental') {
        patch[`submissions/${ev.uid}/requests/${ev.kind}/status`] = 'done';
        if (ev.kind === 'round1') patch[`submissions/${ev.uid}/first`] = ev.clueId;
      }
    }

    if (data.public?.stage === 'investigate') {
      const privateClues = data.private?.clues || {};
      const order = data.public?.investigation?.order || investigationOrder;

      order.forEach(playerKey => {
        const playerUid = people[playerKey].uid;
        const sel = data.submissions?.[playerUid]?.selection;
        const existing = data.members?.[playerUid]?.clues || {};
        if (sel?.a && sel?.b && Object.keys(existing).length < 2) {
          [sel.a, sel.b].forEach(id => {
            if (!privateClues[id]) return;
            patch[`members/${playerUid}/clues/${id}`] = { ...privateClues[id] };
            patch[`public/claims/${id}`] = playerUid;
          });
        }
      });

      let nextIndex = order.findIndex(playerKey => {
        const playerUid = people[playerKey].uid;
        return !(data.submissions?.[playerUid]?.selection?.a && data.submissions?.[playerUid]?.selection?.b);
      });
      if (nextIndex < 0) nextIndex = order.length;
      if (nextIndex !== (data.public?.investigation?.turnIndex || 0)) {patch['public/investigation/turnIndex'] = nextIndex;patch['public/investigation/scene']=null;}
    }

    if (data.public?.stage === 'vote1' || data.public?.stage === 'vote2') { const k=data.public.stage; const counts=Object.fromEntries(players.map(p=>[p,0])); for(const p of players){const v=data.submissions?.[people[p].uid]?.[k]; if(v in counts)counts[v]++;} if(JSON.stringify(counts)!==JSON.stringify(data.host?.results?.[k]))patch['host/results/'+k]=counts; } if (!resetting && Object.keys(patch).length) await update(ref(db), patch);
  } catch (err) {
    console.error(err);
  } finally {
    working = false;
  }
}

function render() {
  statusEl.textContent = online ? '● 연결됨' : '○ 연결 대기';
  if (!uid) return;
  if(role==='led'){renderLed();return;}
  document.body.classList.toggle('retention-screen',role==='led'&&['secretReveal','finalResult'].includes(stage()));
  document.body.classList.toggle('invest-screen', isPlayer && tab === 'action' && stage() === 'investigate');
  const focused=document.activeElement; const secretFocus=focused?.dataset?.secret; const selStart=secretFocus?focused.selectionStart:0; const selEnd=secretFocus?focused.selectionEnd:0;
  const oldBoard = document.querySelector('#investboard');
  const oldBoardTop = oldBoard?.getBoundingClientRect().top;
  const oldScroll=window.scrollY;
  const openActual=!!document.querySelector('.actual-list')?.closest('details')?.open;
  el.innerHTML = !ready ? empty('데이터 연결 중…') : role === 'admin' ? adminView() : role === 'host' ? hostView() : role === 'led' ? ledView() : playerView();
  if(secretFocus){const field=document.querySelector(`[data-secret="${secretFocus}"]`);if(field&&!field.disabled){field.focus({preventScroll:true});field.setSelectionRange(selStart,selEnd);}}
  document.querySelector('#stageMount').innerHTML=top();
  syncAdminPreview();
  if(openActual && tab==='info' && !pendingAnchor){const d=document.querySelector('.actual-list')?.closest('details');if(d)d.open=true;}
  tick();
  if (isPlayer && pendingAnchor) {
    const target=pendingAnchor;
    if(target==='top'){pendingAnchor='';window.scrollTo(0,0);}
    else if(target!=='belongingsbox'||member.belonging){
      const node=document.getElementById(target);
      if(node){pendingAnchor='';node.scrollIntoView({block:'start',behavior:'instant'});}
    }
  } else if(isPlayer && oldBoard && document.querySelector('#investboard')) {
    const newTop=document.querySelector('#investboard').getBoundingClientRect().top;
    window.scrollBy(0,newTop-oldBoardTop);
  } else if(isPlayer && oldScroll && tab==='info') window.scrollTo(0,oldScroll);
}

async function stageUpdate(key) {
 if(role!=='admin'||!online||!ready||stageBusy||ledControlBusy||!phaseKeys.includes(key)||stage()===key)return;
 if(pub.event)return notify('현재 공개 팝업이 종료된 후 단계를 변경해 주세요.');
 if(['reveal','secretReveal','finalResult'].includes(key)&&(!all.private?.secretResults||pub.voteOpen||pub.secretOpen))return notify('최종 투표·비밀 답안을 마감하고 채점을 확정해 주세요.');
 if(key==='reveal'&&(isTie()||players.some(p=>!all.submissions?.[people[p].uid]?.vote2)))return notify('최종 투표 완료 및 동률 해소가 필요합니다.');
 const sec=({vote1:30,vote2:180,round1:180,round2:300})[key]||0;
 const payload={
  'public/stage':key,'public/focus':{id:ledId(),tab:focusFor(key),publicSection:publicSectionFor(key),anchor:({reveal:'storybox',alibi:'recordbox',belongings:'belongingsbox'})[key]||''},
  'public/voteOpen':key==='vote1'||key==='vote2','public/secretOpen':key==='vote2',
  'public/secretDisplay':null,'public/current':null,'public/timer':{running:false,remaining:sec,duration:sec},'host/ledDisplay':null,
  'ledDisplay':stageLed(key,all)
 };
 if(key==='briefing')payload['public/briefing']=all.private?.briefing||'';
 if(key==='logs'){payload['public/logs']=all.private?.logs||{};payload['public/records']=all.private?.records||[];}
 if(key==='investigate')payload['public/investigation/scene']=null;
 if(key==='vote2'){
   // Re-entering an already graded final voting stage is a deliberate return to voting: clear stale grade but keep submitted answers and votes.
   payload['private/secretResults']=null;payload['host/secretResults']=null;payload['host/verdictInfo']=null;payload['public/revealedTruth']=null;gradeDraft={};
 }
 if(key==='reveal')payload['host/verdictInfo']={culprit:all.private.gameConfig.culprit,verdict:all.private.secretResults.verdict};
 if(key==='secretReveal'||key==='finalResult'){payload['host/secretResults']=all.private.secretResults;payload['host/secretTarget']=key==='secretReveal'?'player1':all.host?.secretTarget||'player1';}
 stageBusy=true;try{await update(ref(db),payload);}catch(err){fail(err);}finally{stageBusy=false;}
}

function resetPatch(data, session) {
  const catalogue = data.public?.catalogue;
  if (!catalogue || !data.private?.clues || !data.members || !data.host?.scripts) throw new Error('시나리오가 등록되어 있지 않습니다.');
  const patch = {
    public: { version: 14, session, stage: 'waiting', catalogue, voteOpen: false, secretOpen:false,
      timer: { running: false, remaining: 0, duration: 0 },
      investigation: { order: investigationOrder, turnIndex: 0 } },
    submissions: null,
    'host/results': null,
    'host/secretResults': null,
    'host/verdictInfo': null,
    'host/ledDisplay': null,
    ledDisplay:stageLed('waiting',data,session),
    'private/secretResults': null,
    'host/secretTarget': null,
    'host/supplementalReports': null
  };
  for (const key of players) patch[`members/${people[key].uid}/clues`] = null;
  return patch;
}
async function seed() {
  if (role !== 'admin' || uid !== people.admin.uid || !online || !ready || resetting) return;
  if (!confirm('전체 게임 진행 기록을 삭제하고 대기 단계로 돌아갑니다. 시나리오와 로그인 계정은 유지됩니다. 초기화하시겠습니까?')) return;
  resetting = true;
  try {
    // Wait for an already-running queue write to finish before resetting.
    while (working) await new Promise(resolve => setTimeout(resolve, 30));
    const data = (await get(ref(db, '/'))).val() || {};
    await update(ref(db), resetPatch(data, `v14-${Date.now()}`));
    notify('전체 테스트 진행 기록을 초기화했습니다.');
  } catch (err) { fail(err); }
  finally { resetting = false; }
}
async function submitInvestigation() {
  if (picked.length !== 2 || activeTurnKey() !== role || sub.selection) return;
  const [a, b] = picked;
  if (pub.claims?.[a] || pub.claims?.[b]) {
    notify('이미 확보된 구역이 포함되어 있어요. 다시 선택해 주세요.');
    picked = [];
    render();
    return;
  }
  try {
    await update(ref(db, sp()), { selection: { a, b } });
    picked = [];
    notify('현장 조사 선택을 확정했습니다.');
  } catch (err) {
    fail(err);
  }
}

async function sendRequest(kind, id) {
  try {
    const patch = {};
    if (kind === 'round1' && sub.first && sub.first !== id) return;
    patch[`${sp()}/requests/${kind}`] = { id, status: 'pending' };
    await update(ref(db), patch);
    notify('제작진 승인 요청을 보냈습니다.');
  } catch (err) {
    fail(err);
  }
}

function eventCardFor(playerUid, kind) {
  const playerKey = ownerKeyFromUid(playerUid);
  const req = all.submissions?.[playerUid]?.requests?.[kind];
  if (!req) return null;
  const base = kind === 'belongings' ? all.members?.[playerUid]?.belonging : all.members?.[playerUid]?.clues?.[req.id];
  if (!base) return null;
  return { ...base, owner: playerKey };
}

async function approveRequest(playerUid, kind) {
  const card = eventCardFor(playerUid, kind);
  if (!card) return notify('공개할 정보를 찾지 못했습니다.');
  const req = all.submissions?.[playerUid]?.requests?.[kind];
  const id = req?.id || 'item'; if (pub.event) return notify('현재 팝업 종료 후 승인해 주세요.'); if (req?.status !== 'pending' || stage() !== kind) return;
  const title = kind === 'belongings' ? '소지품 공개' : kind === 'round2' ? '2차 단서 공개' : '1차 단서 공개';
  const event = {
    id: String(Date.now()),
    kind,
    clueId: id,
    uid: playerUid,
    group: kind,
    recordId: kind === 'belongings' ? `${playerUid}_item` : id,
    title,
    card,
    until: now() + 15000
  };
  try {
    await update(ref(db), {
      [`submissions/${playerUid}/requests/${kind}/status`]: 'approved',
      'public/event': event,
      'ledDisplay':ledCard(event),
      'public/focus': { id: String(Date.now()), tab: 'public', publicSection: 'released' }
    });
    notify('팝업 공개를 시작했습니다.');
  } catch (err) {
    fail(err);
  }
}

async function rejectRequest(playerUid, kind) {
  try {
    await update(ref(db), { [`submissions/${playerUid}/requests/${kind}/status`]: 'rejected' });
    notify('요청을 반려했습니다.');
  } catch (err) {
    fail(err);
  }
}

function timerAllowed(){return role==='admin'&&['round1','round2','vote1','vote2'].includes(stage())&&online&&ready;}
async function setTimer(sec){
 if(!timerAllowed())return;const expected=stage()==='vote2'?(pub.timer?.duration===30?30:180):({round1:180,round2:300,vote1:30})[stage()];
 if(sec!==expected)return;
 if(stage()==='vote2'&&pub.secretOpen&&pub.timer?.running)return notify('진행 중인 비밀 답안 제한 시간을 초기화하려면 먼저 정지하세요.');
 try{await update(ref(db),{'public/timer':{running:false,remaining:sec,duration:sec},ledDisplay:makeLed(stage(),'timer')});}catch(err){fail(err);}
}
async function startTimer(){
 if(!timerAllowed())return;const t=pub.timer||{},remain=t.running?timeLeft():(t.remaining||0);if(!remain)return notify('먼저 타이머 시간을 선택해 주세요.');
 const patch={'public/timer':{running:true,duration:t.duration||remain,remaining:remain,end:now()+remain*1000}};
 if(all.ledDisplay?.view!=='timer'||all.ledDisplay?.stage!==stage())patch.ledDisplay=makeLed(stage(),'timer');
 try{await update(ref(db),patch);}catch(err){fail(err);}
}
async function pauseTimer(){
 if(!timerAllowed())return;const t=pub.timer||{};try{await update(ref(db),{'public/timer':{running:false,duration:t.duration||timeLeft(),remaining:timeLeft()}});}catch(err){fail(err);}
}
async function resetTimer(){
 if(!timerAllowed())return;const d=Number(pub.timer?.duration)||0;if(!d)return;
 if(stage()==='vote2'&&pub.secretOpen&&pub.timer?.running)return notify('타이머를 먼저 정지하세요.');
 try{await update(ref(db),{'public/timer':{running:false,duration:d,remaining:d}});}catch(err){fail(err);}
}

async function castVote(kind, target) {
  if (!isPlayer || !['vote1','vote2'].includes(kind) || stage() !== kind || !pub.voteOpen || sub[kind] || voteSubmitting || !players.includes(target) || target === role || target !== voteDraft) return;
  voteSubmitting = true;
  render();
  try {
    await update(ref(db), { [`${sp()}/${kind}`]: target });
    voteDraft = '';
    notify('투표를 제출했습니다.');
  } catch (err) { fail(err); }
  finally { voteSubmitting = false; render(); }
}

document.addEventListener('click', async e => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act || '';
  const [type, a, b] = act.split(':');
  try {
    if(type==='adminTab'&&role==='admin'){adminTab=a==='cg'?'cg':'game';render();return;}
    if(type.startsWith('led')&&role==='admin')return await ledAction(type,a,b);
    if(type==='secretSubmit')return submitSecrets();
    if(type==='grade'){gradeDraft[a+':'+b]=btn.dataset.correct==='1';render();return;}
    if(type==='gradeYes'||type==='gradeNo'){gradeDraft[a+':'+b]=type==='gradeYes';render();return;}
    if(act==='gradeSave')return await saveGrades();
    if(type==='secretTarget'&&role==='admin')return await update(ref(db),{'host/secretTarget':a,'public/secretDisplay':null});
    if(act==='secretShow'&&role==='host')return await showRetention();
    if(act==='secretNext'&&role==='host'){const i=players.indexOf(hostData.secretTarget);if(i>=0&&i<3&&pub.secretDisplay?.name===name(hostData.secretTarget))return await update(ref(db),{'host/secretTarget':players[i+1],'public/secretDisplay':null});}
    if(act==='revote'&&role==='admin')return await revote();

    if(act==='secretClose'&&role==='admin'&&stage()==='vote2')return await update(ref(db),{'public/secretOpen':false});
    if (type === 'tab') { tab = a; pendingAnchor=''; render(); window.scrollTo(0,0); return; }
    if (type === 'publicSection') { publicSection = a; render(); return; }
    if (type === 'scene') { if(!['A','B','C','D'].includes(a))return;sceneKey=a;render();if(isPlayer&&stage()==='investigate'&&activeTurnKey()===role&&!sub.selection)await set(ref(db,'public/investigation/scene'),a);return; }
    if (type === 'pick') {
      if (picked.includes(a)) picked = picked.filter(v => v !== a);
      else if (picked.length < 2) picked = [...picked, a];
      render();
      return;
    }
    if (type === 'invest' && a === 'confirm') return submitInvestigation();
    if (type === 'request') return sendRequest(a, b);
    if (type === 'approve') return approveRequest(a, b);
    if (type === 'supplementalHost') return sendSupplemental(a,'host');
    if (type === 'supplementalPublic') return sendSupplemental(a,'public');
    if (type === 'reject') return rejectRequest(a, b);
    if (type === 'timer') return setTimer(Number(a));
    if (act === 'closeVote' && role === 'admin'&&['vote1','vote2'].includes(stage())) {if(stage()==='vote2'&&players.some(p=>!all.submissions?.[people[p].uid]?.vote2))return notify('4명의 최종 투표가 모두 완료된 뒤 마감해 주세요.');return await update(ref(db),{'public/voteOpen':false});}
    if (act === 'start') return startTimer();
    if (act === 'pause') return pauseTimer();
    if (act === 'reset') return resetTimer();
    if (type === 'phase') return await stageUpdate(a);
    if (type === 'vote') { if (isPlayer && stage() === a && pub.voteOpen && !sub[a] && !voteSubmitting && players.includes(b) && b !== role) { voteDraft = voteDraft === b ? '' : b; render(); } return; }
    if (type === 'voteCancel') { if (!voteSubmitting && stage() === a && !sub[a]) { voteDraft = ''; render(); } return; }
    if (type === 'voteConfirm') return castVote(a, voteDraft);
    if (type === 'focus') {
      if (role !== 'admin') return;
      await update(ref(db), { 'public/focus': { id: String(Date.now()), tab: a, publicSection: a === 'public' ? 'released' : publicSection } });
      notify('비상 화면 전환을 적용했습니다.');
      return;
    }
    if (act === 'seed') return seed();
  } catch (err) {
    fail(err);
  }
});

document.addEventListener('input',e=>{if(e.target.dataset.secret){secretDraft[e.target.dataset.secret]=e.target.value;const b=document.querySelector('[data-act=secretSubmit]');if(b)b.disabled=!validSecrets()||!secretAccepting()||secretBusy;}});
document.addEventListener('change', e => {
  const target = e.target;
  if (target.id === 'ownerFilter') {
    publicFilter = target.value;
    render();
  }
});

document.querySelector('#popclose').addEventListener('click', () => {
  const event = pub.event;
  if (!event) return;
  dismissedPopup = `${epoch}:${event.id}:${event.until}`;
  document.querySelector('#popup').hidden = true;
});

logoutBtn.onclick = () => signOut(auth).catch(fail);
updateBtn.onclick = () => location.reload();

async function watchVersion() {
  clearInterval(versionTimer);
  let current = 14;
  versionTimer = setInterval(async () => {
    try {
      const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
      const json = await res.json();
      const stale = Number(json.version || 0) > current;
      updateBtn.hidden = !stale;
    } catch (_) {}
  }, 45000);
}

// v14: central live LED state. Only the current shot and published common data reach the LED account.
function ledId(){return `${Date.now()}-${Math.random().toString(36).slice(2,8)}`;}
function makeLed(key,v,payload={},mode='fixed',session=pub.session||'v14-initial'){
  return {schemaVersion:1,session,id:ledId(),stage:key,view:v,mode,step:0,payload};
}
function stageLed(key,data,session=data.public?.session||pub.session||'v14-initial'){
  const shot=(v,p={},mode='fixed')=>makeLed(key,v,p,mode,session);
  switch(key){
    case 'waiting':return shot('guide',{title:'허드슨의 탐정 수첩'});
    case 'briefing':return shot('briefing',{body:data.private?.briefing||''});
    case 'alibi':return shot('profile',{person:'player1'});
    case 'logs':return shot('records',{records:data.private?.records||[]});
    case 'investigate':return shot('locationSelect',{},'auto');
    case 'vote1':case 'vote2':return shot('timer');
    case 'reveal':return shot('vote',{round:2,counts:tally('vote2')});
    case 'secretReveal':return shot('guide',{title:'비밀 공개'},'auto');
    case 'finalResult':{
      const r=data.private?.secretResults;
      if(!r?.scores)return shot('guide',{title:'최종 결과'});
      return shot('scoreResult',{results:Object.fromEntries(players.map(k=>[k,{vote:r.scores[k].vote,other:r.scores[k].other,own:r.scores[k].own,total:r.scores[k].total}])),culprit:data.private.gameConfig.culprit});
    }
    default:return shot('guide',{title:phases[key]||'진행 안내'});
  }
}
function ledCard(ev){
  const bag=ev.kind==='belongings', card=ev.card||{}, personKey=ownerKeyFromUid(ev.uid)||card.owner;
  const highlights=bag?(all.private?.ledHighlights?.belonging?.[personKey]||[]):[];
  return makeLed(stage(),bag?'belonging':'clue',{assetId:bag?personKey:ev.clueId,person:players.includes(personKey)?personKey:'',title:card.title||'',body:card.body||'',image:card.image||'',highlights});
}
function ledProjection(d,p){
  if(!d?.id||d.session!==p.session||d.stage!==p.stage)return null;
  let s={...d,step:d.cue?.id===d.id?Number(d.cue.step)||0:Number(d.step)||0,payload:{...(d.payload||{})}};
  if(d.stage==='investigate'&&['locationSelect','location'].includes(d.view)){
    const turn=Number(p.investigation?.turnIndex)||0, order=p.investigation?.order||investigationOrder;
    const active=order[turn];
    if(d.mode==='auto'){
      const room=p.investigation?.scene;
      s.view=active&&['A','B','C','D'].includes(room)?'location':'locationSelect';s.payload.location=s.view==='location'?room:'';
      s.id=d.id+'-'+turn+'-'+(s.payload.location||'board');
    }
    s.payload.investigatorName=active?name(active):'';s.payload.selected=Object.keys(p.claims||{});
  }
  if(d.stage==='secretReveal'&&d.mode==='auto'){
    const x=p.secretDisplay;
    if(x?.name&&[0,33,67,100].includes(x.retentionPercent)){
      s.view='retention';s.id=d.id+'-'+x.start;s.payload={name:x.name,retentionPercent:x.retentionPercent,start:Math.max(Number(x.start)||0,Number(d.replayAt)||0)};
    }
  }
  return s;
}
function ledStepMax(s){
  if(s?.view==='vote')return 4;if(s?.view==='scoreResult')return 5;
  if(['truth','belonging'].includes(s?.view))return (s.payload?.highlights||[]).filter(t=>String(s.payload.body||'').replace(/\s+/g,' ').includes(String(t).replace(/\s+/g,' '))).length;
  return 0;
}
function ledStatus(s){return ({guide:'진행 안내',briefing:'사건 브리핑',profile:'용의자 소개',records:'출입 기록',locationSelect:'현장 조사 · 장소 선택',location:'현장 조사 · '+(pub.catalogue?.[s?.payload?.location]?.name||''),clue:'단서 공개',belonging:'소지품 공개',timer:'제한 시간',vote:'투표 결과',truth:'진상 공개',retention:'비밀 유지율',scoreResult:'최종 결과',blank:'암전'})[s?.view]||'송출 대기';}
function cgControlView(){
  const d=all.ledDisplay, s=ledProjection(d,pub), max=ledStepMax(s), step=Number(s?.step)||0;
  const active=stage(), actions=[];
  if(active==='alibi')players.forEach(k=>actions.push(button(name(k),'ledProfile:'+k,s?.payload?.person===k?'primary':'')));
  if(active==='investigate'){
    actions.push(button('자동 추적','ledAuto',d?.mode==='auto'?'primary':''),button('전체 장소','ledBoard'));
    entries(pub.catalogue).forEach(([k,v])=>actions.push(button(v.name,'ledRoom:'+k,s?.payload?.location===k?'primary':'')));
  }
  if(['round1','round2','belongings','defense'].includes(active)){
    const groups=active==='defense'?['round1','belongings','supplemental','round2']:active==='belongings'?['belongings','supplemental']:[active,'supplemental'];
    groups.forEach(g=>entries(pub.released?.[g]).forEach(([id,c])=>actions.push(button(c.title,'ledReleased:'+g+':'+id))));
    if(pub.event)actions.push(button('공개 중인 단서','ledEvent','primary'));
  }
  if(['round1','round2','vote1','vote2'].includes(active))actions.push(button('타이머 화면','ledTimer'));
  if(active==='vote1')actions.push(button('1차 투표 결과','ledVote','',pub.voteOpen));
  if(active==='reveal'){
    actions.push(button('최종 투표 결과','ledVote'));
    actions.push(...players.map(k=>button(name(k)+' 진상','ledTruth:'+k,s?.view==='truth'&&s.payload.person===k?'primary':'')));
    actions.push(button('실제 범인 공개','ledCulprit'));
  }
  if(active==='secretReveal'){
    actions.push(button('진행자 공개에 자동 연동','ledAuto',d?.mode==='auto'?'primary':''));
    actions.push(...players.map(k=>button(name(k)+' 유지율 송출','ledRetention:'+k)));
  }
  if(active==='finalResult')actions.push(button('최종 점수 화면','ledDefault'));
  const steps=s?.view==='vote'?['둠피스트 표수','시메트라 표수','위도우메이커 표수','루시우 표수']:s?.view==='scoreResult'?['범인 추리·검거 회피','비밀 추리','비밀 유지','총점','우승자']:[];
  const nextLabel=['truth','belonging'].includes(s?.view)?'형광펜 다음':steps[step]?steps[step]+' 공개':'다음 공개';
  const stepControls=max?`<div class="led-step"><strong>순차 공개 ${Math.min(step,max)}/${max}</strong><div class="tools">${button(nextLabel,'ledNext','primary',step>=max)}${button('전체 표시','ledAll','',step>=max)}${button('표시 초기화','ledStepReset','',step===0)}</div></div>`:'';
  return panel('CG 송출 제어',`<div class="led-current"><small>현재 송출</small><strong>${esc(ledStatus(s))}</strong><span>${esc(s?.payload?.title||s?.payload?.name||(s?.payload?.person?name(s.payload.person):''))}</span><p class="muted">${d?.mode==='auto'?'자동 연동':'단계 연동 / 수동 제어'}</p></div><div class="tools">${button('단계 기본 화면','ledDefault')}${button('등장 모션 다시 재생','ledReplay','',!s)}${button('암전','ledBlank','danger')}${button(previewOn?'미리보기 닫기':'송출 미리보기','ledPreview') }<a class="led-link" href="?role=led" target="_blank" rel="noopener">LED 전용 접속 ↗</a></div>${actions.length?`<h3>현재 단계 송출</h3><div class="tools led-actions">${actions.join('')}</div>`:''}${stepControls}<p class="muted">게임 단계 클릭 시 자동으로 기본 화면을 송출합니다. 수동 송출은 출연자 화면과 진행 단계를 변경하지 않습니다.</p>`);
}
function scheduleLedSync(){
  if(ledSyncQueued)return;ledSyncQueued=true;
  requestAnimationFrame(()=>{ledSyncQueued=false;
    const d=role==='admin'?all.ledDisplay:ledDisplay;
    const s=ledProjection(d,pub);if(!s)return;
    const f=document.getElementById(role==='admin'?'ledPreviewFrame':'ledFrame');if(!f||!f.contentWindow||!f.dataset.ready)return;
    // The snapshot id controls render identity. Stable timer/step/claim updates are applied in-place.
    const sceneKey=[s.id,s.stage,s.view].join('|');
    const sameScene=f.dataset.sceneKey===sceneKey;
    const message={type:'hudson-led-state',state:sameScene?{...s,payload:{selected:s.payload.selected||[],investigatorName:s.payload.investigatorName||'',start:s.payload.start||0}}:s,timer:pub.timer||{},offset};
    // Avoid repeatedly serializing large art for unrelated database updates.
    const signature=[s.id,s.stage,s.view,s.step,JSON.stringify(pub.timer||{}),offset,JSON.stringify(s.payload.selected||[]),s.payload.investigatorName||'',s.payload.start||0].join('|');
    if(f.dataset.signature===signature)return;f.dataset.signature=signature;f.dataset.sceneKey=sceneKey;
    f.contentWindow.postMessage(message,location.origin);
  });
}
function createLedFrame(id){const f=document.createElement('iframe');f.id=id;f.className='led-frame';f.title='허드슨 LED 송출';f.src='led-renderer.html?v=14';f.setAttribute('allowfullscreen','');return f;}
function renderLed(){
  document.body.classList.add('led-live');
  let f=document.getElementById('ledFrame');if(!f){el.replaceChildren(createLedFrame('ledFrame'));const tools=document.getElementById('ledTools');if(tools)tools.hidden=false;}
  const status=document.getElementById('ledConnection');if(status)status.textContent=online?'● 연결됨':'○ 재연결 중 · 마지막 화면 유지';
  scheduleLedSync();
}
function syncAdminPreview(){
  if(role!=='admin')return;const holder=document.getElementById('cgPreview');if(!holder)return;
  holder.hidden=adminTab!=='cg'||!previewOn||!uid;
  if(!holder.hidden&&!document.getElementById('ledPreviewFrame'))holder.append(createLedFrame('ledPreviewFrame'));
  if(!holder.hidden)scheduleLedSync();
}
window.addEventListener('message',ev=>{if(ev.origin!==location.origin||ev.data?.type!=='hudson-led-ready')return;for(const id of ['ledFrame','ledPreviewFrame']){const f=document.getElementById(id);if(f&&ev.source===f.contentWindow){f.dataset.ready='1';delete f.dataset.signature;delete f.dataset.sceneKey;scheduleLedSync();}}});
let ledControlBusy=false;
async function ledAction(type,a,b){
  if(role!=='admin'||!online||!ready||resetting||stageBusy||ledControlBusy)return;
  if(type==='ledPreview'){previewOn=!previewOn;render();return;}
  ledControlBusy=true;
  try{
    const d=all.ledDisplay,s=ledProjection(d,pub),k=stage();let shot=null;
    if(type==='ledNext'||type==='ledAll'||type==='ledStepReset'){
      const max=ledStepMax(s);if(!max||!d)return;const n=type==='ledNext'?Math.min(max,(Number(s.step)||0)+1):type==='ledAll'?max:0;
      // A tiny cue write, bound to the current shot ID by Firebase validation rules. No image resend.
      await set(ref(db,'ledDisplay/cue'),{id:d.id,step:n});return;
    }
    if(type==='ledDefault'||type==='ledAuto')shot=stageLed(k,all);
    if(type==='ledReplay'&&d){shot={...d,id:ledId(),step:Number(s?.step)||0,replayAt:now()};delete shot.cue;}
    if(type==='ledBlank')shot=makeLed(k,'blank');
    if(type==='ledProfile'&&k==='alibi'&&players.includes(a))shot=makeLed(k,'profile',{person:a});
    if(type==='ledBoard'&&k==='investigate')shot=makeLed(k,'locationSelect');
    if(type==='ledRoom'&&k==='investigate'&&['A','B','C','D'].includes(a))shot=makeLed(k,'location',{location:a});
    if(type==='ledTimer'&&['round1','round2','vote1','vote2'].includes(k))shot=makeLed(k,'timer');
    if(type==='ledVote'&&((k==='vote1'&&!pub.voteOpen)||k==='reveal'))shot=makeLed(k,'vote',{round:k==='vote1'?1:2,counts:tally(k==='vote1'?'vote1':'vote2')});
    if(type==='ledEvent'&&pub.event)shot=ledCard(pub.event);
    if(type==='ledReleased'){
      const card=pub.released?.[a]?.[b];if(card){const owner=card.owner;shot=ledCard({kind:a==='belongings'?'belongings':'clue',clueId:b,uid:people[owner]?.uid,card});}
    }
    if((type==='ledTruth'||type==='ledCulprit')&&k==='reveal'&&all.private?.secretResults){
      const culprit=all.private.gameConfig.culprit, pk=type==='ledCulprit'?culprit:a;
      if(!players.includes(pk))return;
      const body=all.members?.[people[pk].uid]?.story?.past||'';
      const highlights=all.private?.ledHighlights?.truth?.[pk]||[];
      shot=makeLed(k,'truth',{person:pk,body,isCulprit:pk===culprit,highlights});
      await update(ref(db),{'ledDisplay':shot,[`public/revealedTruth/${pk}`]:{body,isCulprit:pk===culprit}});return;
    }
    if(type==='ledRetention'&&k==='secretReveal'){
      const target=all.private?.secretResults?.byTarget?.[a];if(target){
        // Admin can use manual retention output if host needs a backup. Also update host's current target.
        await update(ref(db),{'host/secretTarget':a,'public/secretDisplay':{name:name(a),retentionPercent:target.retentionPercent,start:now()},'ledDisplay':stageLed(k,all)});return;
      }
    }
    if(shot)await set(ref(db,'ledDisplay'),shot);
  }catch(err){fail(err);}finally{ledControlBusy=false;}
}


await setPersistence(auth, browserSessionPersistence);

onAuthStateChanged(auth, async user => {
  stop();
  if (!user || !person) {
    loginView();
    return;
  }
  let allowed=user.uid===person.uid;
  if(role==='led'){try{allowed=(await get(ref(db,'ledAccess/'+user.uid))).val()===true;}catch(e){allowed=false;}}
  if (!allowed) {
    await signOut(auth);
    notify('이 주소에 맞는 계정으로 로그인해 주세요.');
    return;
  }

  uid = user.uid;
  logoutBtn.hidden = false;
  document.querySelector('#heading').textContent = role === 'led' ? 'LED 출력' : `${person.name} 전용`;

  watch('.info/connected', v => online = v === true);
  watch('.info/serverTimeOffset', v => offset = Number(v) || 0);

  if(role==='led'){
    watch('ledAccess/'+uid,v=>{if(v!==true)signOut(auth).catch(fail);});
    for(const key of ['session','stage','timer','investigation','claims','secretDisplay'])watch('public/'+key,v=>{pub[key]=v;});
    watch('ledDisplay',v=>{ledDisplay=v;ready=true;});
  }else if (role === 'admin') {
    watch('/', v => {
      all = v;
      receivePublic(v.public || {});
      ready = true;
      queue();
    });
  } else {
    watch('public', v => {
      receivePublic(v || {});
      ready = true;
    });
    if (isPlayer) {
      watch(mp(), v => member = v || {});
      watch(sp(), v => sub = v || {});
    }
    if (role === 'host') watch('host', v => hostData = v || {});

  }

  render();
  watchVersion();
});

function secretAccepting(){return stage()==='vote2'&&pub.secretOpen&&timeLeft()>0;}
function validSecrets(){return players.filter(p=>p!==role).every(p=>typeof secretDraft[p]==='string'&&secretDraft[p].trim().length>0&&secretDraft[p].trim().length<=2000);}
function secretPlayerView(){const done=!!sub.secretAnswers;const locked=done||!secretAccepting()||secretBusy;return panel('비밀 추리',`<p>다른 용의자 세 명의 핵심 비밀을 각각 작성해 주세요.</p>${players.filter(p=>p!==role).map(p=>`<label class="secret-field"><strong>${esc(name(p))}</strong><textarea data-secret="${p}" maxlength="2000" ${locked?'disabled':''}>${esc(done?sub.secretAnswers[p]:secretDraft[p]||'')}</textarea></label>`).join('')}${done?para('제출 완료'):(!secretAccepting()?para('답안 제출이 마감되었습니다.'):para('세 답안을 모두 입력해야 제출할 수 있습니다.')+button('답안 제출','secretSubmit','primary',locked||!validSecrets()))}`);}
async function submitSecrets(){if(!isPlayer||stage()!=='vote2'||!secretAccepting()||sub.secretAnswers||secretBusy||!validSecrets())return;secretBusy=true;render();try{await set(ref(db,sp()+'/secretAnswers'),Object.fromEntries(players.filter(p=>p!==role).map(p=>[p,secretDraft[p].trim()])));notify('답안을 제출했습니다.');}catch(e){fail(e);}finally{secretBusy=false;render();}}
function isTie(){const a=Object.values(tally('vote2')).sort((a,b)=>b-a);return a[0]===a[1];}
async function revote(){
 if(role!=='admin'||stage()!=='vote2'||pub.voteOpen||pub.secretOpen||!isTie()||players.some(p=>!all.submissions?.[people[p].uid]?.vote2))return notify('투표와 비밀 답안 마감 및 4명 투표 완료 후 동률인 경우에만 재투표할 수 있습니다.');
 const patch={'public/voteOpen':true,'public/secretOpen':false,'host/results/vote2':null,'private/secretResults':null,'host/secretResults':null,'host/verdictInfo':null,'host/ledDisplay':null,'public/timer':{running:false,remaining:30,duration:30},ledDisplay:makeLed('vote2','timer')};
 for(const p of players)patch['submissions/'+people[p].uid+'/vote2']=null;
 gradeDraft={};await update(ref(db),patch); // secretAnswers intentionally retained, no answer reopening.
}

function keywordHint(answer,groups){if(!answer||!Array.isArray(groups))return false;const t=answer.normalize('NFKC').replace(/\s/g,'');return groups.every(g=>g.some(k=>t.includes(k.replace(/\s/g,''))));}
function secretAdminView(){const config=all.private?.gameConfig||{};const saved=all.private?.secretResults;let html=`<p>답안 제출 ${players.filter(p=>all.submissions?.[people[p].uid]?.secretAnswers).length}/4명</p>`;if(stage()==='vote2'){html+=button('답안 마감','secretClose','',!pub.secretOpen);for(const target of players){html+=`<h3>${esc(name(target))} · ${esc(config.secretAnswers?.[target]?.title||'')}</h3>`;for(const author of players.filter(p=>p!==target)){const answer=all.submissions?.[people[author].uid]?.secretAnswers?.[target];const g=gradeDraft[author+':'+target]??saved?.byTarget?.[target]?.answers?.[author]?.correct;html+=`<div class="grade-row"><b>${esc(name(author))}</b>${para(answer||'미제출')}${answer?pill(keywordHint(answer,config.keywordHints?.[target])?'핵심 키워드 일치 후보':'의미 확인 필요'):''}${button('정답','gradeYes:'+author+':'+target,g===true?'primary':'',!answer)}${button('오답','gradeNo:'+author+':'+target,g===false?'primary':'',!answer)}</div>`;}}html+=button('판정 확정','gradeSave','primary',pub.secretOpen||pub.voteOpen||isTie()||players.some(p=>!all.submissions?.[people[p].uid]?.vote2));if(saved)html+=para('판정 확정 완료')+scoreTable(saved);}else if(stage()==='secretReveal'){html+=players.map(p=>button(name(p),'secretTarget:'+p,all.host?.secretTarget===p?'primary':'')).join('');}else if(saved){html+=scoreTable(saved);}return html;}
async function saveGrades(){if(role!=='admin'||stage()!=='vote2'||pub.secretOpen||pub.voteOpen)return;const config=all.private?.gameConfig;const culprit=config?.culprit;if(!players.includes(culprit))return notify('시나리오 설정 확인 필요');const counts=tally('vote2');if(isTie()||players.some(p=>!all.submissions?.[people[p].uid]?.vote2))return notify('최종 투표 결과를 먼저 확정하세요.');const verdict=players.reduce((a,b)=>counts[b]>counts[a]?b:a);const byTarget={}, scores={};for(const p of players)scores[p]={vote:p===culprit?(verdict!==culprit?5:0):(all.submissions[people[p].uid].vote2===culprit?5:0),other:0,own:0};for(const target of players){const answers={};let correctCount=0;for(const author of players.filter(p=>p!==target)){const answer=all.submissions?.[people[author].uid]?.secretAnswers?.[target]||'';const g=gradeDraft[author+':'+target]??all.private?.secretResults?.byTarget?.[target]?.answers?.[author]?.correct;if(answer&&typeof g!=='boolean')return notify('모든 제출 답안의 판정을 선택하세요.');const correct=!!answer&&g===true;answers[author]={answer,correct};if(correct){correctCount++;scores[author].other++;}}scores[target].own=correctCount===0?2:0;byTarget[target]={answers,correctCount,retentionPercent:[100,67,33,0][correctCount]};}for(const p of players)scores[p].total=scores[p].vote+scores[p].other+scores[p].own;const sorted=[...players].sort((a,b)=>scores[b].total-scores[a].total||scores[b].vote-scores[a].vote||scores[b].own-scores[a].own);const best=scores[sorted[0]];const winners=sorted.filter(p=>scores[p].total===best.total&&scores[p].vote===best.vote&&scores[p].own===best.own);await update(ref(db),{'private/secretResults':{byTarget,scores,winners,verdict},'host/secretResults':null,'host/secretTarget':'player1'});notify('판정 확정 완료 · 비밀 공개 단계에서 진행자에게 전송');}
function scoreTable(result){return `<div class="tablewrap"><table><thead><tr><th>인물</th><th>범인 투표/회피</th><th>타인 비밀</th><th>비밀 유지</th><th>총점</th></tr></thead><tbody>${players.map(p=>{const s=result.scores[p];return `<tr><td>${esc(name(p))}</td><td>${s.vote}</td><td>${s.other}</td><td>${s.own}</td><td>${s.total}</td></tr>`;}).join('')}</tbody></table></div>${para('우승: '+result.winners.map(name).join(', '))}`;}
function secretHostView(){if(stage()==='reveal'&&hostData.verdictInfo){const x=hostData.verdictInfo;return panel('진상 공개',para('최다 득표자: '+name(x.verdict))+para('실제 범인: '+name(x.culprit)));}const res=hostData.secretResults;if(stage()==='finalResult'&&res)return panel('최종 결과',scoreTable(res));if(stage()!=='secretReveal'||!res)return '';const p=hostData.secretTarget||'player1';const t=res.byTarget[p];if(!t)return '';const shown=pub.secretDisplay?.name===name(p);return panel(name(p)+' · 비밀 공개',para('본인에게 비밀을 직접 밝히도록 요청한 뒤 공개 버튼을 누르세요.')+button('공개','secretShow','primary',shown)+(shown?para(`비밀 유지율 ${t.retentionPercent}% · 정답 ${t.correctCount}명 · 비밀 유지 점수 ${res.scores[p].own}점`)+Object.entries(t.answers).map(([a,v])=>para(name(a)+' : '+(v.answer||'미제출')+' / '+(v.correct?'정답':'오답'))).join('')+para('총점 '+res.scores[p].total+'점')+(players.indexOf(p)<3?button('다음 인물','secretNext','primary'):para('모든 인물 공개 완료')):''));}
async function showRetention(){if(role!=='host'||stage()!=='secretReveal')return;const p=hostData.secretTarget;const t=hostData.secretResults?.byTarget?.[p];if(t)await set(ref(db,'public/secretDisplay'),{name:name(p),retentionPercent:t.retentionPercent,start:now()});}

document.getElementById('ledFullscreen').onclick=()=>document.documentElement.requestFullscreen?.().catch(fail);
document.getElementById('ledLogout').onclick=()=>signOut(auth).catch(fail);
