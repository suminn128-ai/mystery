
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
  admin: { uid: '5vePfwQprueB7ZNZVFlbpFgQAs82', name: '제작진' }
};

const players = Object.keys(people).filter(k => k.startsWith('player'));
const phases = {
  waiting: '대기',
  briefing: '사건 브리핑',
  alibi: '알리바이 발표',
  logs: '알리바이·출입 기록 공개',
  investigate: '현장 조사',
  round1: '1차 단서 공개·토론',
  vote1: '1차 투표',
  belongings: '소지품 공개',
  round2: '2차 단서 공개·토론',
  defense: '최후 변론',
  vote2: '최종 투표',
  reveal: '결과 공개'
};
const phaseKeys = Object.keys(phases);
const investigationOrder = ['player3', 'player4', 'player1', 'player2'];

const role = new URLSearchParams(location.search).get('role') || '';
const account = role === 'led' ? 'host' : role;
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
let noticeTimer = 0;
let versionTimer = 0;
let dismissedPopup = '';
let working = false;
let resetting = false;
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
  lastFocus = '';
  dismissedPopup = '';
  pendingAnchor = '';
  recordFlashAt = 0;
}

function links() {
  return [...Object.keys(people), 'led'].map(k => {
    const label = k === 'led' ? 'LED 출력' : name(k);
    return `<a class="access" href="?role=${k}"><span>${esc(label)}</span><span>↗</span></a>`;
  }).join('');
}

function loginView() {
  document.querySelector('#heading').textContent = person ? (role === 'led' ? 'LED 출력' : `${person.name} 전용`) : '사건 수첩';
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
  const left = timeLeft();
  const warn = (timer.duration || 0) > 0 && (timer.running || left > 0);
  document.querySelectorAll('[data-clock]').forEach(node => {
    node.textContent = clock();
    node.classList.toggle('orange', warn && left <= 20 && left > 10);
    node.classList.toggle('red', warn && left <= 10);
  });

  const event = pub.event;
  const eventKey = event ? `${epoch}:${event.id}:${event.until}` : '';
  const show = !!(uid && event && dismissedPopup !== eventKey && now() < event.until && ['host', 'led', ...players].includes(role));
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
  const nav = `<div class="subnav publicnav">${[
    ['brief', '사건 브리핑'],
    ['logs', '알리바이·출입 기록'],
    ['released', '공개 단서']
  ].map(([k, label]) => button(label, `publicSection:${k}`, publicSection === k ? 'active' : '')).join('')}</div>`;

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
 +panel('실제 행적',`<details><summary>상세 행적 확인</summary>${actual.length?`<ul class="actual-list">${actual.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:empty()}</details>`)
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
  return `<div class="vote-grid">${players.map(k => {
    const mine = people[k].uid === uid;
    const label = `${name(k)}${mine ? ' (본인)' : ''}`;
    return button(label, `vote:${kind}:${k}`, mine ? 'self' : (current === k ? 'active primary' : ''), mine || !!current || !pub.voteOpen);
  }).join('')}</div>${current ? `<p class="muted" style="margin-top:12px">제출 완료: ${esc(name(current))}</p>` : '<p class="muted" style="margin-top:12px">타이머가 끝나도 이 단계가 유지되는 동안 투표할 수 있습니다.</p>'}`;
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
    return pill(`${id}`);
  }).join('')}</div>` : '';

  const buttons = locEntries.map(([key, loc]) => `<button data-act="scene:${key}" class="${sceneKey===key?'active':''}" aria-label="${esc(loc.name)}"><b>${loc.order}</b></button>`).join('');
  const zoneButtons = entries(location?.zones || {}).map(([id, zone]) => {
    const taken = !!pub.claims?.[id];
    const mine = pub.claims?.[id] === uid;
    const selected = picked.includes(id);
    const disabled = (!selected && picked.length >= 2) || (taken && !mine) || !canAct;
    return `<button class="hot hotspot ${taken && !mine ? 'taken' : ''} ${selected ? 'selected' : ''}" style="left:${zone.x}%;top:${zone.y}%" data-act="pick:${id}" ${disabled ? 'disabled' : ''}>${esc(zone.label)}</button>`;
  }).join('');

  const body = `
    ${myDone ? `<div class="invest-done"><h3>조사 완료</h3>${button('내 단서 보기','tab:clues','primary')}</div>` : ''}
    ${!myDone ? `<div class="invest-wrap" id="investboard"><div class="scene-meta"><strong>${esc(location?.name || '')}</strong>${pill(canAct?`${picked.length}/2 선택`:sub.selection?'확정 완료 · 지급 대기':'대기중', canAct&&picked.length===2?'ok':'')}</div><div class="scene-layout"><div class="scene scene-stage"><img src="${esc(location?.image || '')}" alt="${esc(location?.name || '조사 장소')}" width="836" height="470">${zoneButtons}</div><aside class="scene-sidebar"><div class="roomnav scene-nav">${buttons}</div></aside></div><div class="invest-footer">${summary}${button('두 곳 확정하기','invest:confirm','primary',picked.length!==2||!canAct)}</div></div>`:''}
  `;
  return panel('현장 조사', body, 'invest-panel');
}

function actionsView() {
  if (stage() === 'investigate') return investigationView();
  if (stage() === 'vote1') return panel('1차 투표', voteView('vote1'));
  if (stage() === 'vote2') return panel('최종 투표', voteView('vote2'));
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
 return `<nav class="tabs">${[['info','내 정보'],['clues','내 단서'],['public','공개 정보'],...(['investigate','vote1','vote2'].includes(stage())?[['action',stage()==='investigate'?'현장 조사':'투표']]:[])].map(([k,t])=>button(t,'tab:'+k,tab===k?'active':'')).join('')}</nav>`;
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

function hostView() {
 const script=scriptText(),lines=script.split('\n'),read=lines.filter(x=>x.startsWith('“')&&!x.startsWith('“(동률')),notes=lines.filter(x=>!read.includes(x));
 const cue=`<div class="cue"><p class="cue-read">${esc(read.join('\n')||script)}</p>${notes.length&&read.length?`<div class="cue-note"><strong>진행 참고사항</strong>${notes.map(para).join('')}</div>`:''}${stage()==='investigate'?`<div class="cue-note"><strong>현재 조사 출연자</strong><p>${esc(name(activeTurnKey())||'조사 완료')}</p></div>`:''}<div class="cue-next">다음 단계 · ${esc(nextPhase(stage()))}</div></div>`;
 return `<div class="content"><div class="hostgrid"><div>${panel(phases[stage()]+' · 진행 큐카드',cue)}${['vote1','vote2','reveal'].includes(stage())?resultsPanel():''}</div><div>${publicInfo()}</div></div></div>`;
}

function ledView() {
  let body = '';
  if (pub.event && now() < pub.event.until) body = clueCard(pub.event.card, '', true);
  else if (pub.current) body = clueCard(pub.current, '', true);
  else if (publicSection === 'logs') body = logRows();
  else body = para(pub.briefing || '공개 정보 대기 중');
  return `<div class="content">${panel('LED 출력 화면', body)}</div>`;
}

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

function adminView() {
 const status=v=>v==='done'?'완료':v==='pending'?'승인 대기':v==='approved'?'공개 중':v==='rejected'?'반려':'—';
 const rows=players.map(k=>{const r=all.submissions?.[people[k].uid]||{},q=r.requests||{};return `<tr><td><strong>${esc(name(k))}</strong></td><td>${r.selection?'2/2':'0/2'}</td><td>${status(q.round1?.status)}</td><td>${r.vote1?'완료':'—'}</td><td>${status(q.belongings?.status)}</td><td>${status(q.round2?.status)}</td><td>${r.vote2?'완료':'—'}</td></tr>`;}).join('');
 const nav=phaseKeys.map((k,i)=>(i===1||i===7?`<small>${i===1?1:2}편</small>`:'')+button(String(i).padStart(2,'0')+' · '+phases[k],'phase:'+k,stage()===k?'active':'')).join('');
 const controls=stage()==='investigate'?`<div class="notice">위도우메이커 → 루시우 → 둠피스트 → 시메트라</div><p>현재 조사 차례 · ${esc(name(activeTurnKey())||'조사 완료')}</p>`:['round1','round2','belongings'].includes(stage())?approvalList():['vote1','vote2'].includes(stage())?`${para('투표 결과는 진행자에게 전달합니다.')}${button('투표 마감','closeVote','primary',!pub.voteOpen)}`:empty('현재 단계에 추가 제어가 필요하지 않습니다.');
 return `<div class="content"><div class="deskgrid"><aside>${nav}</aside><div class="work">${panel('현재 단계 관리',controls)}${panel('타이머',`<div class="tools">${button('30초','timer:30')}${button('3분','timer:180')}${button('5분','timer:300')}${button('시작','start','primary')}${button('정지','pause')}${button('초기화','reset')}</div>`)}${panel('전체 진행 현황',`<div class="tablewrap"><table><thead><tr>${['출연자','조사','1차 공개','1차 투표','소지품','2차 공개','최종 투표'].map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`)}${['vote1','vote2','reveal'].includes(stage())?resultsPanel():''}${utilityView()}</div></div></div>`;
}

function receivePublic(v) {
  pub = v || {};
  if (pub.session !== epoch) {
    epoch = pub.session;
    dismissedPopup = '';
    publicSection = 'brief';
    publicFilter = 'all';
    sceneKey = 'A';
    picked = [];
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
      patch[`submissions/${ev.uid}/requests/${ev.kind}/status`] = 'done';
      if (ev.kind === 'round1') patch[`submissions/${ev.uid}/first`] = ev.clueId;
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
      if (nextIndex !== (data.public?.investigation?.turnIndex || 0)) patch['public/investigation/turnIndex'] = nextIndex;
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
  const oldBoard = document.querySelector('#investboard');
  const oldBoardTop = oldBoard?.getBoundingClientRect().top;
  const oldScroll=window.scrollY;
  const openActual=!!document.querySelector('.actual-list')?.closest('details')?.open;
  el.innerHTML = !ready ? empty('데이터 연결 중…') : role === 'admin' ? adminView() : role === 'host' ? hostView() : role === 'led' ? ledView() : playerView();
  document.querySelector('#stageMount').innerHTML=top();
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

function stageUpdate(key) {
  const payload = {
    'public/stage': key,
    'public/focus': {
      id: String(Date.now()),
      tab: focusFor(key),
      publicSection: publicSectionFor(key),
      anchor: ({reveal:'storybox',alibi:'recordbox',belongings:'belongingsbox'})[key] || ''
    },
    'public/voteOpen': key === 'vote1' || key === 'vote2'
  };
  if (key === 'briefing') payload['public/briefing'] = all.private?.briefing || ''; if (key === 'logs') { payload['public/logs'] = all.private?.logs || {}; payload['public/records'] = all.private?.records || []; } if (key === 'vote1' || key === 'vote2') payload['public/timer']={running:false,remaining:30,duration:30};
  return update(ref(db), payload);
}

function resetPatch(data, session) {
  const catalogue = data.public?.catalogue;
  if (!catalogue || !data.private?.clues || !data.members || !data.host?.scripts) throw new Error('시나리오가 등록되어 있지 않습니다.');
  const patch = {
    public: { version: 7, session, stage: 'waiting', catalogue, voteOpen: false,
      timer: { running: false, remaining: 0, duration: 0 },
      investigation: { order: investigationOrder, turnIndex: 0 } },
    submissions: null,
    'host/results': null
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
    await update(ref(db), resetPatch(data, `v07-${Date.now()}`));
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

async function setTimer(sec) {
  try {
    await update(ref(db), { 'public/timer': { running: false, remaining: sec, duration: sec } });
  } catch (err) { fail(err); }
}
async function startTimer() {
  const t = pub.timer || {};
  const remain = t.running ? timeLeft() : (t.remaining || 0);
  if (!remain) return notify('먼저 타이머 시간을 선택해 주세요.');
  try {
    await update(ref(db), { 'public/timer': { running: true, duration: t.duration || remain, remaining: remain, end: now() + remain * 1000 } });
  } catch (err) { fail(err); }
}
async function pauseTimer() {
  const t = pub.timer || {};
  try {
    await update(ref(db), { 'public/timer': { running: false, duration: t.duration || timeLeft(), remaining: timeLeft() } });
  } catch (err) { fail(err); }
}
async function resetTimer() {
  const t = pub.timer || {};
  try {
    await update(ref(db), { 'public/timer': { running: false, duration: 0, remaining: 0 } });
  } catch (err) { fail(err); }
}

async function castVote(kind, target) {
  try {
    await update(ref(db), { [`${sp()}/${kind}`]: target });
    notify('투표를 제출했습니다.');
  } catch (err) { fail(err); }
}

document.addEventListener('click', async e => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act || '';
  const [type, a, b] = act.split(':');
  try {
    if (type === 'tab') { tab = a; pendingAnchor=''; render(); window.scrollTo(0,0); return; }
    if (type === 'publicSection') { publicSection = a; render(); return; }
    if (type === 'scene') { sceneKey = a; render(); const board=document.querySelector('#investboard'); if(board){const r=board.getBoundingClientRect(); const bottom=document.querySelector('.tabs')?.getBoundingClientRect().top||window.innerHeight; if(r.top<0 || r.bottom>bottom) board.scrollIntoView({block:'start',behavior:'instant'});} return; }
    if (type === 'pick') {
      if (picked.includes(a)) picked = picked.filter(v => v !== a);
      else if (picked.length < 2) picked = [...picked, a];
      render();
      return;
    }
    if (type === 'invest' && a === 'confirm') return submitInvestigation();
    if (type === 'request') return sendRequest(a, b);
    if (type === 'approve') return approveRequest(a, b);
    if (type === 'reject') return rejectRequest(a, b);
    if (type === 'timer') return setTimer(Number(a));
    if (act === 'closeVote' && role === 'admin') return update(ref(db), {'public/voteOpen':false});
    if (act === 'start') return startTimer();
    if (act === 'pause') return pauseTimer();
    if (act === 'reset') return resetTimer();
    if (type === 'phase') return stageUpdate(a);
    if (type === 'vote') return castVote(a, b);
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
  let current = 7;
  versionTimer = setInterval(async () => {
    try {
      const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
      const json = await res.json();
      const stale = Number(json.version || 0) > current;
      updateBtn.hidden = !stale;
    } catch (_) {}
  }, 45000);
}

await setPersistence(auth, browserSessionPersistence);

onAuthStateChanged(auth, async user => {
  stop();
  if (!user || !person) {
    loginView();
    return;
  }
  if (user.uid !== person.uid) {
    await signOut(auth);
    notify('이 주소에 맞는 계정으로 로그인해 주세요.');
    return;
  }

  uid = user.uid;
  logoutBtn.hidden = false;
  document.querySelector('#heading').textContent = role === 'led' ? 'LED 출력' : `${person.name} 전용`;

  watch('.info/connected', v => online = v === true);
  watch('.info/serverTimeOffset', v => offset = Number(v) || 0);

  if (role === 'admin') {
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
