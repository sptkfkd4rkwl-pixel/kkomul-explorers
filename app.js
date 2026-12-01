import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  doc,
  onSnapshot
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICONS = ['🐻', '🐰', '🦊', '🐼', '🐸', '🐥', '🐯', '🐳'];
const ymd = o => { const d = new Date(); d.setDate(d.getDate() + o); return d.toISOString().slice(0, 10); };

const db = { classes: [], kids: [], records: [] };
const S = {
  mode: 'home',
  kid: null,
  ks: 'start',
  d: null,
  rid: null,
  teacher: null,
  teacherUid: null,
  tp: 'dash',
  modal: null,
  f: { q: '', c: '', k: '', from: '', kq: '' },
  err: '',
  busy: false,
  listen: false
};

let auth = null;
let fs = null;
const fbReady = isFirebaseConfigured();

function authErrorMsg(e) {
  const c = e?.code || '';
  if (c === 'auth/invalid-email') return '이메일 형식을 확인해 주세요.';
  if (c === 'auth/weak-password') return '비밀번호는 6자 이상이어야 해요.';
  if (c === 'auth/email-already-in-use') return '이미 가입된 이메일이에요. 로그인해 주세요.';
  if (c === 'auth/invalid-credential' || c === 'auth/wrong-password' || c === 'auth/user-not-found') return '이메일 또는 비밀번호가 올바르지 않아요.';
  if (c === 'auth/popup-closed-by-user') return 'Google 로그인이 취소되었어요.';
  if (c === 'auth/popup-blocked') return '팝업이 차단되었어요. 브라우저 팝업 허용 후 다시 시도해 주세요.';
  if (c === 'auth/unauthorized-domain') return 'Firebase 콘솔의 승인된 도메인에 현재 주소를 추가해 주세요.';
  if (c === 'auth/operation-not-allowed') return 'Firebase 콘솔에서 해당 로그인 방식을 활성화해 주세요.';
  return '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
}

if (fbReady) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  fs = getFirestore(app);

  onAuthStateChanged(auth, user => {
    if (user) {
      S.teacher = user.email || user.displayName || user.uid;
      S.teacherUid = user.uid;
    } else {
      S.teacher = null;
      S.teacherUid = null;
      S.tp = 'dash';
    }
    S.busy = false;
    render();
  });

  onSnapshot(collection(fs, 'classes'), snap => {
    db.classes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    render();
  }, err => { console.error('classes snapshot error:', err); });

  onSnapshot(collection(fs, 'kids'), snap => {
    db.kids = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    render();
  }, err => { console.error('kids snapshot error:', err); });

  onSnapshot(collection(fs, 'records'), snap => {
    db.records = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    render();
  }, err => { console.error('records snapshot error:', err); });
}

let DIC = null, SMP = null, DL = null, rec = null;
if (window.claude?.use) {
  claude.use('dictation').then(d => {
    DIC = d;
    if (d) {
      d.onFinal(({ text }) => addNote(text));
      d.onState(({ state }) => { S.listen = state === 'listening'; mark(); });
    }
  }).catch(() => {});
  claude.use('sample').then(s => SMP = s).catch(() => {});
  claude.use('downloads').then(s => DL = s).catch(() => {});
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

const kidOf = id => db.kids.find(k => k.id === id);
const clsOf = id => db.classes.find(c => c.id === id);
const myC = () => db.classes.filter(c => (S.teacherUid && c.ownerUid === S.teacherUid) || c.owner === S.teacher);
const myCid = () => myC().map(c => c.id);
const myK = () => db.kids.filter(k => myCid().includes(k.classId));
const myR = () => db.records.filter(r => myCid().includes(r.classId)).sort((a, b) => (b.created || '').localeCompare(a.created || ''));

const worm = w => `<svg width="${w}" viewBox="0 0 230 120" aria-hidden="true">${[0, 1, 2, 3].map(i => `<circle class="seg s${i}" cx="${36 + i * 40}" cy="${88 - (i % 2) * 6}" r="21" fill="${i % 2 ? '#A5D63F' : '#7CB518'}"/>`).join('')}<circle class="seg s3" cx="176" cy="66" r="36" fill="#FF8A3D"/><path d="M162 34 Q154 12 142 10M190 34 Q198 12 212 12" stroke="#2E4416" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="142" cy="10" r="5" fill="#FFD84A"/><circle cx="212" cy="12" r="5" fill="#FFD84A"/><circle cx="162" cy="62" r="9" fill="#fff"/><circle cx="190" cy="62" r="9" fill="#fff"/><circle cx="164" cy="63" r="4.5" fill="#2E4416"/><circle cx="192" cy="63" r="4.5" fill="#2E4416"/><path d="M166 80 Q176 92 188 80" stroke="#2E4416" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="150" cy="78" r="6" fill="#FFB27A"/><circle cx="204" cy="78" r="6" fill="#FFB27A"/></svg>`;
const thumb = (r, c = 'th') => r.photo ? `<img class="${c}" src="${r.photo}" alt="${esc(r.name)} 사진">` : `<div class="${c === 'th' ? 'th' : 'im'}">${r.emoji || '🔍'}</div>`;

function render() {
  document.body.className = S.mode === 'kid' ? 'kid' : '';
  const sw = S.mode !== 'home' ? '<button class="sw" data-a="home">모드 바꾸기</button>' : '';
  $('#app').innerHTML = (S.mode === 'home' ? landing() : S.mode === 'kid' ? `<div class="phone">${kidView()}</div>` : teacherView()) + sw;
}

const landing = () => `<div class="land"><div class="in">${worm(200)}<h1>꼬물탐험대</h1><p>어린이 자연 관찰 일지 · 사용할 화면을 골라 주세요</p><div class="pick"><button class="a" data-a="mode:kid">🐛 아이 앱<small>사진 찍고, 말하고, 일지 만들기</small></button><button class="b" data-a="mode:teacher">선생님 웹앱<small>학급·어린이 관리, 관찰 기록 조회</small></button></div></div></div>`;

/* ---------- KID ---------- */
const stepDots = n => `<div class="dots" aria-label="${n}/4 단계">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
const topbar = (back, n) => `<div class="top"><button class="bk" data-a="${back}" aria-label="뒤로">‹</button>${n ? stepDots(n) : ''}<span style="width:44px"></span></div>`;

function kidView() {
  const k = kidOf(S.kid), d = S.d, v = S.ks;
  if (v === 'start') return `<div class="scr c"><div class="hero">${worm(260)}<h1>꼬물탐험대</h1><p>작은 친구를 찾아 보자!</p></div><button class="big org" data-a="ks:who">🌿 탐험 시작!</button></div>`;
  if (v === 'who') {
    if (!fbReady) return `<div class="scr">${topbar('ks:start')}<h2>누구예요?</h2><div class="msg">Firebase 연결 설정이 아직 완료되지 않았어요. 선생님께 문의해 주세요.</div></div>`;
    return `<div class="scr">${topbar('ks:start')}<h2>누구예요?</h2>${db.kids.length ? db.kids.map(x => `<button class="kid-btn" data-a="pick:${x.id}"><span>${x.icon}</span><div>${esc(x.name)}<small>${esc(clsOf(x.classId)?.name || '')}</small></div></button>`).join('') : '<div class="msg">아직 등록된 친구가 없어요. 선생님께 이름을 등록해 달라고 말해요.</div>'}</div>`;
  }
  if (!k) { S.ks = 'who'; return kidView(); }
  if (v === 'home') return `<div class="scr"><div class="top"><div>${k.icon} 안녕, ${esc(k.name)}!</div><button class="bk" data-a="ks:help" aria-label="도움">?</button></div><div class="hero" style="flex:.6">${worm(200)}</div><button class="big org" style="min-height:96px;font-size:30px" data-a="new">📷 발견하기</button><button class="big" style="min-height:96px;font-size:30px" data-a="ks:jour">📖 내 일지</button><button class="big lime" style="min-height:52px;font-size:18px" data-a="ks:who">다른 친구예요</button></div>`;
  if (v === 'photo') return `<div class="scr">${topbar('ks:home', 1)}<h2>누구를 만났어요?</h2><div class="pv">${d.photo ? `<img src="${d.photo}" alt="찍은 사진">` : '📷'}</div>${S.err ? `<div class="msg">${S.err}</div>` : ''}${d.photo ? `<div class="row"><button class="big" data-a="retake">다시 찍기</button><button class="big org" data-a="toai">다음</button></div>` : `<label class="big org">📷 사진 찍기<input hidden type="file" accept="image/*" capture="environment"></label><label class="big">🖼️ 앨범에서 고르기<input hidden type="file" accept="image/*"></label>`}</div>`;
  if (v === 'ai') {
    if (d.ai === 'loading') return `<div class="scr c">${topbar('ks:photo', 2)}<div class="hero">${worm(200)}<h2>누구일까? 살펴보고 있어요…</h2></div></div>`;
    return `<div class="scr">${topbar('ks:photo', 2)}<h2>${d.ai === 'err' ? '이름을 알려 줄래요?' : '비슷한 친구일 수 있어요'}</h2>${d.ai === 'err' ? '<div class="msg">AI가 지금 쉬고 있어요. 다시 해 보거나 이름을 직접 써 주세요.</div><button class="big lime" data-a="toai">다시 해 보기</button>' : ''}${(d.cands || []).map((c, i) => `<button class="cand ${d.name === c.n ? 'on' : ''}" data-a="cand:${i}"><span>${esc(c.e || '🐛')}</span><div>${esc(c.n)}</div></button>`).join('')}${d.desc ? `<div class="note">${esc(d.desc)}</div>` : ''}<input class="k" id="own" placeholder="잘 모르겠어요 · 내가 지은 이름" value="${d.own ? esc(d.name) : ''}" aria-label="내가 지은 이름"><div class="note">AI는 틀릴 수 있어요. 선생님과 함께 다시 확인해요.</div><button class="big org" data-a="ks:note">다음</button></div>`;
  }
  if (v === 'note') return `<div class="scr">${topbar('ks:ai', 3)}<h2>어떤 모습이었어요?</h2><button class="mic ${S.listen ? 'on' : ''}" id="mic" data-a="mic" aria-label="말하기">${S.listen ? '⏹' : '🎤'}</button><p class="c" style="text-align:center;font-size:16px" id="micmsg">${S.listen ? '듣고 있어요…' : '눌러서 말해 보세요'}</p>${S.err ? `<div class="msg">${S.err}</div>` : ''}<div class="chips">${['여기서 만났어요: ', '이렇게 생겼어요: ', '가장 신기한 건: '].map(q => `<button data-a="chip:${q}">${q.replace(': ', '')}</button>`).join('')}</div><textarea class="k" id="note" placeholder="말한 내용이 여기에 나와요. 고치거나 직접 써도 돼요.">${esc(d.note)}</textarea><button class="big org" data-a="ks:review">다음</button></div>`;
  if (v === 'review') return `<div class="scr">${topbar('ks:note', 4)}<h2>이대로 저장할까요?</h2><div class="card"><div class="im">${d.photo ? `<img src="${d.photo}" alt="">` : '🔍'}</div><div class="t">${esc(d.name || '이름을 아직 몰라요')}<small>${ymd(0)}</small><p style="font:400 15px 'Noto Sans KR';margin-top:6px">${esc(d.note) || '(관찰 내용 없음)'}</p></div></div>${S.err ? `<div class="msg">${S.err}</div>` : ''}<button class="big org" data-a="savekid" ${S.busy ? 'disabled' : ''}>${S.busy ? '저장 중…' : '💾 저장하기'}</button></div>`;
  if (v === 'done') return `<div class="scr c"><div class="hero">${worm(240)}<h1>저장했어요!</h1><p>내 일지에 쏙 들어갔어요</p></div><button class="big org" data-a="new">또 발견하기</button><button class="big" data-a="ks:jour">내 일지 보기</button></div>`;
  if (v === 'jour') {
    const rs = db.records.filter(r => r.kidId === k.id).sort((a, b) => (b.created || '').localeCompare(a.created || ''));
    return `<div class="scr">${topbar('ks:home')}<h2>${esc(k.name)}의 생물일지</h2>${rs.length ? `<div class="grid">${rs.map(r => `<button class="card" data-a="det:${r.id}">${thumb(r, 'x')}<div class="t">${esc(r.name || '이름 모름')}<small>${r.date}</small></div></button>`).join('')}</div>` : '<div class="msg">아직 기록이 없어요. 첫 친구를 찾으러 가 볼까요?</div><button class="big org" data-a="new">📷 발견하기</button>'}</div>`;
  }
  if (v === 'det') {
    const r = db.records.find(x => x.id === S.rid);
    if (!r) { S.ks = 'jour'; return kidView(); }
    return `<div class="scr">${topbar('ks:jour')}<div class="pv" style="border-style:solid">${r.photo ? `<img src="${r.photo}" alt="${esc(r.name)}">` : r.emoji || '🔍'}</div><h2>${esc(r.name || '이름 모름')}</h2><p style="font-size:16px;opacity:.7">${r.date}</p><div class="note" style="font-size:18px">${esc(r.note) || '적은 내용이 없어요.'}</div></div>`;
  }
  if (v === 'help') return `<div class="scr">${topbar('ks:home')}<h2>도움말</h2><div class="note">📷 카메라: 사진을 찍으려면 카메라를 써도 되는지 물어봐요. “허용”을 눌러 주세요.</div><div class="note">🎤 마이크: 말하려면 마이크가 필요해요. 안 되면 글로 써도 괜찮아요.</div><div class="note">어려우면 선생님이나 보호자에게 도움을 요청해요.</div></div>`;
}

function mark() {
  const m = $('#mic'); if (!m) return;
  m.classList.toggle('on', S.listen);
  m.textContent = S.listen ? '⏹' : '🎤';
  const t = $('#micmsg');
  if (t) t.textContent = S.listen ? '듣고 있어요…' : '눌러서 말해 보세요';
}

function addNote(t) {
  const n = $('#note'); if (!n || !t) return;
  n.value = (n.value ? n.value.replace(/\s*$/, ' ') : '') + t;
  S.d.note = n.value;
  draftSave();
}

const draftSave = () => {
  try { localStorage.setItem('kkomul-draft', JSON.stringify({ kid: S.kid, note: S.d.note, name: S.d.name })); } catch (e) {}
};

function micToggle() {
  S.err = '';
  if (DIC) {
    S.listen ? DIC.stop() : DIC.start().catch(e => {
      S.err = e && e.code === 'not_granted' ? '마이크를 쓸 수 없어요. 글로 써 주세요.' : '말하기가 잘 안 됐어요. 다시 눌러 보거나 글로 써 주세요.';
      render();
    });
    return;
  }
  if (SR) {
    if (rec) { rec.stop(); return; }
    rec = new SR();
    rec.lang = 'ko-KR';
    rec.onstart = () => { S.listen = true; mark(); };
    rec.onend = () => { S.listen = false; rec = null; mark(); };
    rec.onresult = e => addNote([...e.results].filter(r => r.isFinal).map(r => r[0].transcript).join(' '));
    rec.onerror = e => {
      S.err = e.error === 'not-allowed' ? '마이크 사용이 막혀 있어요. 기기 설정에서 허용하거나 글로 써 주세요.' : '잘 못 들었어요. 다시 말하거나 글로 써 주세요.';
      render();
    };
    try { rec.start(); } catch (e) { rec = null; }
    return;
  }
  S.err = '이 기기에서는 말하기를 쓸 수 없어요. 글로 써 주세요.';
  render();
}

function readPhoto(f) {
  if (!f) return;
  const fr = new FileReader();
  fr.onerror = () => { S.err = '사진을 불러오지 못했어요. 다시 해 볼까요?'; render(); };
  fr.onload = () => {
    const im = new Image();
    im.onerror = fr.onerror;
    im.onload = () => {
      const s = Math.min(1, 640 / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = im.width * s;
      c.height = im.height * s;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      S.d.photo = c.toDataURL('image/jpeg', .72);
      c.toBlob(b => S.d.blob = b, 'image/jpeg', .72);
      S.err = '';
      render();
    };
    im.src = fr.result;
  };
  fr.readAsDataURL(f);
}

async function runAI() {
  const d = S.d;
  d.ai = 'loading'; d.cands = []; d.name = ''; d.desc = ''; d.own = false;
  render();
  try {
    if (!SMP || !d.blob) throw 0;
    const r = await SMP.json('이 사진 속 작은 생물(곤충·벌레·작은 동물·식물)의 이름 후보를 한국어로 최대 3개 알려줘. 확실하지 않으면 후보를 줄이고 d에 “비슷한 친구일 수 있어요”라고 써. 생물이 없으면 {"c":[]}. 다른 말 없이 JSON만: {"c":[{"n":"이름","e":"이모지 1개","d":"유치원생이 이해할 짧은 한 문장 설명"}]}', { images: [d.blob], modelTier: 'quick' });
    d.cands = (r.c || []).slice(0, 3);
    d.ai = 'ok';
  } catch (e) {
    d.cands = [];
    d.ai = 'err';
  }
  if (S.ks === 'ai') render();
}

async function savekid() {
  if (!fbReady || !fs) { S.err = 'Firebase가 연결되지 않았어요.'; render(); return; }
  if (S.busy) return;
  const d = S.d, k = kidOf(S.kid);
  const r = {
    kidId: k.id,
    classId: k.classId,
    name: d.name || '',
    emoji: (d.cands.find(c => c.n === d.name) || {}).e || '',
    photo: d.photo,
    title: (d.name || '이름 모를 친구') + ' 관찰',
    ai: d.ai === 'ok' ? 'AI 제안(참고용)' : '',
    date: ymd(0),
    note: d.note,
    created: new Date().toISOString()
  };
  S.busy = true; S.err = ''; render();
  try {
    await addDoc(collection(fs, 'records'), r);
    S.ks = 'done';
    try { localStorage.removeItem('kkomul-draft'); } catch (e) {}
  } catch (e) {
    S.err = '저장하지 못했어요. 네트워크를 확인하거나 한 번 더 눌러 주세요.';
  } finally {
    S.busy = false;
    render();
  }
}

/* ---------- TEACHER ---------- */
const NAV = [['dash', '대시보드'], ['cls', '학급'], ['kid', '어린이'], ['rec', '관찰 기록'], ['set', '설정']];

function teacherView() {
  if (!S.teacher) {
    return `<div class="login"><h1>꼬물탐험대 선생님 로그인</h1><input class="inp" id="em" type="email" placeholder="이메일" autocomplete="email"><input class="inp" id="pw" type="password" placeholder="비밀번호 (6자 이상)" autocomplete="current-password"><button class="b p" data-a="login" ${S.busy || !fbReady ? 'disabled' : ''}>이메일로 로그인</button><button class="b" data-a="signup" ${S.busy || !fbReady ? 'disabled' : ''}>이메일로 회원가입</button><button class="b" data-a="glogin" ${S.busy || !fbReady ? 'disabled' : ''}>Google로 로그인</button>${S.err ? `<div class="err">${S.err}</div>` : ''}${!fbReady ? '<div class="err">firebase-config.js에 Firebase 프로젝트 설정을 입력해 주세요.</div>' : ''}</div>`;
  }
  const pg = { dash, cls, kid, rec: recPage, set }[S.tp]();
  return `<div class="t-app"><nav class="side"><b>꼬물탐험대 관리자</b>${NAV.map(n => `<button class="${S.tp === n[0] ? 'on' : ''}" data-a="tp:${n[0]}">${n[1]}</button>`).join('')}<div class="me">${esc(S.teacher)}</div></nav><main class="main">${pg}</main></div>${S.modal ? modal() : ''}`;
}

const empty = (t, b) => `<div class="empty">${t}${b || ''}</div>`;

function dash() {
  const R = myR(), K = myK(), wk = R.filter(r => r.date >= ymd(-6)).length;
  return `<h1>대시보드</h1><div class="stats">${[['담당 학급', myC().length], ['어린이', K.length], ['전체 기록', R.length], ['최근 7일 기록', wk]].map(s => `<div class="stat"><b>${s[1]}</b><span>${s[0]}</span></div>`).join('')}</div>
 <div class="panel"><h3>최근 기록</h3>${R.length ? `<div class="ov"><table><tr><th></th><th>생물</th><th>어린이</th><th>학급</th><th>날짜</th></tr>${R.slice(0, 5).map(r => `<tr class="cl" data-a="rdet:${r.id}"><td>${thumb(r)}</td><td>${esc(r.name || '이름 모름')}</td><td>${esc(kidOf(r.kidId)?.name)}</td><td>${esc(clsOf(r.classId)?.name)}</td><td>${r.date}</td></tr>`).join('')}</table></div>` : empty('아직 기록이 없어요. 아이 앱에서 첫 관찰 기록을 만들면 여기에 나타나요.')}</div>
 <div class="panel"><h3>어린이별 참여 현황</h3>${K.length ? `<div class="ov"><table><tr><th>어린이</th><th>학급</th><th>기록 수</th><th>참여</th><th>마지막 기록</th></tr>${K.map(k => { const rs = R.filter(r => r.kidId === k.id), mx = Math.max(1, ...K.map(x => R.filter(r => r.kidId === x.id).length)); return `<tr><td>${esc(k.name)}</td><td>${esc(clsOf(k.classId)?.name)}</td><td>${rs.length}</td><td><div class="bar2"><i style="width:${rs.length / mx * 100}%"></i></div></td><td>${rs[0]?.date || '-'}</td></tr>`; }).join('')}</table></div>` : empty('학급에 등록된 어린이가 없어요.', '<br><button class="b p" data-a="tp:kid">어린이 등록하기</button>')}</div>`;
}

function cls() {
  const C = myC();
  return `<h1>학급</h1><div class="bar"><span class="sp"></span><button class="b p" data-a="m:class:">학급 만들기</button></div><div class="panel">${C.length ? `<div class="ov"><table><tr><th>학급 이름</th><th>어린이</th><th>기록</th><th></th></tr>${C.map(c => `<tr><td>${esc(c.name)}</td><td>${db.kids.filter(k => k.classId === c.id).length}</td><td>${db.records.filter(r => r.classId === c.id).length}</td><td style="text-align:right"><button class="b" data-a="recof:${c.id}">기록 보기</button> <button class="b" data-a="m:class:${c.id}">이름 수정</button></td></tr>`).join('')}</table></div>` : empty('담당 학급이 없어요. 학급을 만들고 어린이를 등록해 보세요.')}</div>`;
}

function kid() {
  const K = myK(), q = (S.f.kq || '').trim(), L = K.filter(k => !q || k.name.includes(q));
  return `<h1>어린이</h1><div class="bar"><input class="inp" data-f="kq" placeholder="이름 검색" value="${esc(S.f.kq || '')}"><span class="sp"></span><button class="b p" data-a="m:kid:">어린이 등록</button></div><div class="panel">${L.length ? `<div class="ov"><table><tr><th>이름</th><th>학급</th><th>기록</th><th></th></tr>${L.map(k => `<tr><td>${k.icon} ${esc(k.name)}</td><td>${esc(clsOf(k.classId)?.name)}</td><td>${db.records.filter(r => r.kidId === k.id).length}</td><td style="text-align:right"><button class="b" data-a="recof:${k.classId}:${k.id}">기록 보기</button> <button class="b" data-a="m:kid:${k.id}">수정</button></td></tr>`).join('')}</table></div>` : empty(q ? '검색 결과가 없어요. 다른 이름으로 찾아 보세요.' : myC().length ? '등록된 어린이가 없어요.' : '먼저 학급을 만들어야 어린이를 등록할 수 있어요.', q ? '' : myC().length ? '<br><button class="b p" data-a="m:kid:">어린이 등록</button>' : '<br><button class="b p" data-a="tp:cls">학급으로 가기</button>')}</div><div class="hint">이름 외의 개인정보(생년월일, 주소 등)는 받지 않아요.</div>`;
}

const filt = () => {
  const f = S.f, q = (f.q || '').trim();
  return myR().filter(r => (!f.c || r.classId === f.c) && (!f.k || r.kidId === f.k) && (!f.from || r.date >= f.from) && (!q || (r.name + r.note + (kidOf(r.kidId)?.name || '')).includes(q)));
};

function recPage() {
  const L = filt(), f = S.f, K = myK().filter(k => !f.c || k.classId === f.c);
  return `<h1>관찰 기록</h1><div class="bar"><input class="inp" data-f="q" placeholder="생물·어린이·내용 검색" value="${esc(f.q || '')}"><select class="inp" data-f="c"><option value="">모든 학급</option>${myC().map(c => `<option value="${c.id}" ${f.c === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><select class="inp" data-f="k"><option value="">모든 어린이</option>${K.map(k => `<option value="${k.id}" ${f.k === k.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select><input class="inp" type="date" data-f="from" value="${f.from || ''}" aria-label="이 날짜부터"><span class="sp"></span><button class="b p" data-a="export">엑셀(CSV)로 내보내기</button></div>
 <div class="panel">${L.length ? `<div class="ov"><table><tr><th></th><th>생물</th><th>어린이</th><th>학급</th><th>날짜</th><th>관찰 내용</th></tr>${L.map(r => `<tr class="cl" data-a="rdet:${r.id}"><td>${thumb(r)}</td><td>${esc(r.name || '이름 모름')}</td><td>${esc(kidOf(r.kidId)?.name)}</td><td>${esc(clsOf(r.classId)?.name)}</td><td>${r.date}</td><td>${esc((r.note || '').slice(0, 40))}</td></tr>`).join('')}</table></div>` : empty(myR().length ? '조건에 맞는 기록이 없어요. 검색어나 필터를 바꿔 보세요.' : '아직 기록이 없어요.')}</div>${S.err ? `<div class="err">${S.err}</div>` : ''}`;
}

function set() {
  return `<h1>설정</h1><div class="panel"><h3>계정</h3><div style="padding:14px">${esc(S.teacher)}<br><br><button class="b" data-a="logout">로그아웃</button></div></div>`;
}

function modal() {
  const [t, id] = [S.modal.t, S.modal.id], cs = myC();
  if (t === 'class') {
    const c = id && clsOf(id);
    return `<div class="mo"><div class="md" role="dialog" aria-modal="true"><h3>${c ? '학급 이름 수정' : '학급 만들기'}</h3><label for="cn">학급 이름</label><input class="inp" id="cn" value="${esc(c?.name || '')}" placeholder="예: 햇살반">${S.err ? `<div class="err">${S.err}</div>` : ''}<div class="acts"><button class="b" data-a="mx">취소</button><button class="b p" data-a="sc:${id || ''}" ${S.busy ? 'disabled' : ''}>저장</button></div></div></div>`;
  }
  if (t === 'kid') {
    const k = id && kidOf(id);
    if (!cs.length) return '';
    return `<div class="mo"><div class="md" role="dialog" aria-modal="true"><h3>${k ? '어린이 수정' : '어린이 등록'}</h3><label for="kn">이름</label><input class="inp" id="kn" value="${esc(k?.name || '')}" placeholder="이름 또는 별명"><label for="kc">학급</label><select class="inp" id="kc">${cs.map(c => `<option value="${c.id}" ${(k?.classId || S.f.c) === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>${k ? '<div class="hint">학급을 바꿔도 이미 작성된 기록은 작성 당시 학급에 남아요.</div>' : ''}${S.err ? `<div class="err">${S.err}</div>` : ''}<div class="acts"><button class="b" data-a="mx">취소</button><button class="b p" data-a="sk:${id || ''}" ${S.busy ? 'disabled' : ''}>저장</button></div></div></div>`;
  }
  if (t === 'rec') {
    const r = db.records.find(x => x.id === id && myCid().includes(x.classId));
    if (!r) return '';
    return `<div class="mo" data-a="mx"><div class="md" role="dialog" aria-modal="true" data-stop><h3>${esc(r.name || '이름 모름')} <span class="tag">${esc(clsOf(r.classId)?.name)}</span></h3>${r.photo ? `<img class="big-img" src="${r.photo}" alt="${esc(r.name)} 사진" onerror="this.outerHTML='<div class=err>사진을 불러오지 못했어요.</div>'">` : `<div class="th" style="width:100%;height:120px;font-size:56px">${r.emoji || '🔍'}</div>`}<label>작성 어린이</label>${esc(kidOf(r.kidId)?.name)}<label>관찰 날짜</label>${r.date}<label>관찰 내용</label>${esc(r.note) || '-'}<label>AI 식별 결과</label>${esc(r.ai) || '-'}<div class="hint">AI 결과는 참고용이며 정확하지 않을 수 있어요.</div><div class="acts"><button class="b" data-a="mx">닫기</button></div></div></div>`;
  }
  return '';
}

function exportCsv() {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"', L = filt();
  const csv = '\ufeff' + ['학급,어린이,생물 이름,관찰 날짜,관찰 내용,AI 식별 결과'].concat(L.map(r => [clsOf(r.classId)?.name, kidOf(r.kidId)?.name, r.name, r.date, r.note, r.ai].map(q).join(','))).join('\r\n');
  S.err = '';
  if (!DL) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `꼬물탐험대_관찰기록_${ymd(0)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    return;
  }
  DL.save({ filename: `꼬물탐험대_관찰기록_${ymd(0)}.csv`, data: csv }).catch(e => {
    if (e?.code !== 'declined') { S.err = '내보내기에 실패했어요. 잠시 뒤 다시 시도해 주세요.'; render(); }
  });
}

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-a]');
  if (!t || (e.target.closest('[data-stop]') && t.classList.contains('mo'))) return;
  if (t.matches('label') || t.matches('input')) return;
  const [a, ...p] = t.dataset.a.split(':'), x = p.join(':');
  const go = () => { S.err = ''; render(); };
  switch (a) {
    case 'home': S.mode = 'home'; S.modal = null; return go();
    case 'mode': S.mode = x; S.ks = 'start'; S.err = ''; return go();
    case 'ks': S.ks = x; if (x === 'ai' && S.d && !S.d.ai) runAI(); return go();
    case 'pick': S.kid = x; S.ks = 'home'; return go();
    case 'new': S.d = { photo: '', blob: null, cands: [], name: '', desc: '', note: '', ai: '', own: false }; S.ks = 'photo'; return go();
    case 'retake': S.d.photo = ''; S.d.blob = null; return go();
    case 'toai': S.ks = 'ai'; runAI(); return;
    case 'cand': { const c = S.d.cands[+x]; S.d.name = c.n; S.d.desc = c.d || ''; S.d.own = false; return go(); }
    case 'chip': { const n = $('#note'); if (n) { n.value += (n.value && !/\s$/.test(n.value) ? ' ' : '') + x; S.d.note = n.value; n.focus(); draftSave(); } return; }
    case 'mic': return micToggle();
    case 'savekid': return savekid();
    case 'det': S.rid = x; S.ks = 'det'; return go();
    case 'tp': S.tp = x; S.f = { q: '', c: '', k: '', from: '', kq: '' }; return go();
    case 'login':
    case 'signup': {
      if (!fbReady || !auth) return;
      const em = $('#em').value.trim(), pw = $('#pw').value;
      if (!/^\S+@\S+\.\S+$/.test(em)) { S.err = '이메일 형식을 확인해 주세요.'; return render(); }
      if (pw.length < 6) { S.err = '비밀번호는 6자 이상이에요.'; return render(); }
      S.busy = true; S.err = ''; render();
      try {
        if (a === 'login') await signInWithEmailAndPassword(auth, em, pw);
        else await createUserWithEmailAndPassword(auth, em, pw);
      } catch (err) {
        S.busy = false;
        S.err = authErrorMsg(err);
        render();
      }
      return;
    }
    case 'glogin': {
      if (!fbReady || !auth) return;
      S.busy = true; S.err = ''; render();
      try {
        await signInWithPopup(auth, new GoogleAuthProvider());
      } catch (err) {
        S.busy = false;
        S.err = authErrorMsg(err);
        render();
      }
      return;
    }
    case 'logout':
      if (auth) await signOut(auth);
      S.teacher = null; S.teacherUid = null; S.tp = 'dash';
      return go();
    case 'm': { const [mt, id] = x.split(':'); S.modal = { t: mt, id }; return go(); }
    case 'mx': S.modal = null; return go();
    case 'sc': {
      const n = $('#cn').value.trim();
      if (!n) { S.err = '학급 이름을 입력해 주세요.'; return render(); }
      if (!fs) return;
      S.busy = true; S.err = ''; render();
      try {
        if (x) await updateDoc(doc(fs, 'classes', x), { name: n });
        else await addDoc(collection(fs, 'classes'), { name: n, owner: S.teacher, ownerUid: S.teacherUid, createdAt: new Date().toISOString() });
        S.modal = null;
      } catch (err) {
        S.err = '저장하지 못했어요.';
      } finally {
        S.busy = false;
        render();
      }
      return;
    }
    case 'sk': {
      const n = $('#kn').value.trim(), c = $('#kc').value;
      if (!n) { S.err = '이름을 입력해 주세요.'; return render(); }
      if (!myCid().includes(c)) { S.err = '담당 학급만 선택할 수 있어요.'; return render(); }
      if (!fs) return;
      S.busy = true; S.err = ''; render();
      try {
        if (x) await updateDoc(doc(fs, 'kids', x), { name: n, classId: c });
        else await addDoc(collection(fs, 'kids'), { name: n, classId: c, icon: ICONS[db.kids.length % 8], createdAt: new Date().toISOString() });
        S.modal = null;
      } catch (err) {
        S.err = '저장하지 못했어요.';
      } finally {
        S.busy = false;
        render();
      }
      return;
    }
    case 'rdet': S.modal = { t: 'rec', id: x }; return go();
    case 'recof': { const [c, k] = x.split(':'); S.f = { q: '', c, k: k || '', from: '', kq: '' }; S.tp = 'rec'; return go(); }
    case 'export': return exportCsv();
  }
});

document.addEventListener('change', e => {
  if (e.target.type === 'file') return readPhoto(e.target.files[0]);
  const f = e.target.dataset.f;
  if (f && e.target.tagName === 'SELECT') { S.f[f] = e.target.value; if (f === 'c') S.f.k = ''; render(); }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'note') { S.d.note = t.value; draftSave(); }
  if (t.id === 'own') { S.d.name = t.value; S.d.own = true; S.d.desc = ''; }
  if (t.dataset.f && t.tagName === 'INPUT') {
    S.f[t.dataset.f] = t.value;
    clearTimeout(window._ft);
    window._ft = setTimeout(() => {
      const p = t.selectionStart;
      render();
      const n = document.querySelector(`[data-f="${t.dataset.f}"]`);
      if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch (err) {} }
    }, 200);
  }
});

render();
