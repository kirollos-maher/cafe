// book.js — صفحة الحجز العامة. بتتكلم مع السيرفر عن طريق دوال book_* بالـ slug بس (مفيش أي معرّف داخلي).
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var SLUG = (params.get('s') || location.pathname.split('/').filter(Boolean).pop() || '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{3,40}$/.test(SLUG)) SLUG = '';
  var TOKEN = /^[a-f0-9]{64}$/.test(params.get('r') || '') ? params.get('r') : '';
  var ERR = {
    not_found: 'الرابط ده مش صحيح أو الحجز أونلاين مقفول حالياً.',
    rate_limited: 'طلبات كتير في وقت قصير، جرّب بعد شوية.',
    bad_name: 'اكتب اسم صحيح (حرفين على الأقل بدون رموز).', bad_phone: 'رقم الموبايل غير صحيح.',
    bad_notes: 'الملاحظات فيها رموز غير مسموحة.', bad_time: 'الساعة دي غير متاحة.', bad_party: 'عدد الأفراد غير صحيح.',
    bad_zone: 'اختار المكان.', bad_date: 'اليوم ده غير متاح للحجز.', closed: 'المكان مقفول في الوقت ده.',
    too_soon: 'الوقت ده قريب جداً، اختار ميعاد أبعد.', unavailable: 'الميعاد ده اتحجز، اختار ميعاد تاني.',
    busy: 'الحجز مزدحم حالياً، حاول بعد شوية.', too_many_pending: 'عندك حجزين بانتظار التأكيد بالفعل.',
    cannot_cancel: 'مينفعش إلغاء الحجز ده.', bad_input: 'بيانات غير صحيحة.'
  };
  var st = { info: null, date: '', party: 2, slot: '', zone: '', slots: [], busyReq: 0, timer: null };

  function show(id, on) { $(id).hidden = !on; }
  function msg(text, isErr) { var m = $('msg'); m.textContent = text || ''; m.hidden = !text; m.className = 'notice' + (isErr ? ' err' : ''); }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  async function rpc(name, args) {
    var r = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
      method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
    });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }
  function errText(d) { return ERR[d && d.error] || 'حصل خطأ، حاول تاني.'; }

  function fmtTime(hhmm) {
    var p = hhmm.split(':'), h = +p[0], m = p[1], s = h >= 12 ? 'م' : 'ص';
    h = h % 12 || 12; return h + ':' + m + ' ' + s;
  }
  function fmtWhen(iso, tz) {
    try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)); }
    catch (e) { return new Date(iso).toLocaleString(); }
  }

  // ---------- تحميل بيانات المكان ----------
  async function init() {
    if (!SLUG) { msg(ERR.not_found, true); $('bizName').textContent = 'حجز ترابيزة'; return; }
    try {
      var d = await rpc('book_info', { p_slug: SLUG });
      if (d.error) { $('bizName').textContent = 'حجز ترابيزة'; msg(errText(d), true); return; }
      st.info = d;
      $('bizName').textContent = d.name; document.title = 'حجز ترابيزة - ' + d.name;
      if (TOKEN) { await showStatus(); return; }
      try { var saved = localStorage.getItem('rsv:' + SLUG); if (/^[a-f0-9]{64}$/.test(saved || '')) { TOKEN = saved; var ok = await showStatus(true); if (ok) return; TOKEN = ''; } } catch (e) {}
      setupForm();
    } catch (e) { msg('مفيش اتصال، حاول تاني.', true); }
  }

  function setupForm() {
    var d = st.info, inp = $('dateIn');
    inp.min = d.today; var mx = new Date(d.today + 'T00:00:00Z'); mx.setUTCDate(mx.getUTCDate() + d.max_days);
    inp.max = mx.toISOString().slice(0, 10); inp.value = d.today; st.date = d.today;
    st.party = Math.min(2, Math.max(1, d.max_party)); $('partyVal').textContent = st.party;
    if (d.max_party < 1) { msg('الحجز غير متاح حالياً.', true); return; }
    $('pickNum').textContent = d.zones_enabled ? '4' : '3'; $('detNum').textContent = d.zones_enabled ? '5' : '4';
    show('formView', true); loadSlots();
  }

  $('dateIn').addEventListener('change', function () { st.date = this.value; loadSlots(); });
  $('partyMinus').addEventListener('click', function () { if (st.party > 1) { st.party--; $('partyVal').textContent = st.party; loadSlots(); } });
  $('partyPlus').addEventListener('click', function () { if (st.info && st.party < st.info.max_party) { st.party++; $('partyVal').textContent = st.party; loadSlots(); } });

  async function loadSlots() {
    st.slot = ''; st.zone = ''; show('zonesCard', false); show('pickCard', false); show('detailsCard', false);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(st.date)) return;
    var my = ++st.busyReq; msg('');
    try {
      var d = await rpc('book_availability', { p_slug: SLUG, p_date: st.date, p_party: st.party });
      if (my !== st.busyReq) return;
      if (d.error) { msg(errText(d), true); show('slotsCard', false); return; }
      st.slots = d.slots || []; renderSlots(d.open);
    } catch (e) { msg('مفيش اتصال، حاول تاني.', true); }
  }

  function renderSlots(open) {
    var box = $('slots'); clear(box); show('slotsCard', true);
    var any = false;
    st.slots.forEach(function (s) {
      var b = mk('button', 'slot', fmtTime(s.t)); b.type = 'button'; b.disabled = !s.ok; b.setAttribute('aria-pressed', 'false'); any = any || s.ok;
      b.addEventListener('click', function () { pickSlot(s.t, b); }); box.appendChild(b);
    });
    var e = $('slotsEmpty'); e.hidden = any;
    if (!any) e.textContent = !open ? 'المكان مقفول في اليوم ده.' : 'مفيش مواعيد متاحة لعدد الأفراد ده في اليوم ده، جرّب يوم تاني.';
  }

  function pickSlot(t, btn) {
    st.slot = t; st.zone = '';
    Array.prototype.forEach.call($('slots').children, function (c) { c.setAttribute('aria-pressed', c === btn ? 'true' : 'false'); });
    show('pickCard', false); show('detailsCard', false);
    if (st.info.zones_enabled) renderZones(); else loadPick();
  }

  function renderZones() {
    var slot = st.slots.filter(function (s) { return s.t === st.slot; })[0], box = $('zones'); clear(box); show('zonesCard', true);
    st.info.zones.forEach(function (z) {
      var ok = z.has_tables && slot && slot.z[z.name] === true;
      var b = mk('button', 'zone'); b.type = 'button'; b.disabled = !ok; b.setAttribute('aria-pressed', 'false');
      b.appendChild(mk('span', '', z.name)); b.appendChild(mk('small', '', ok ? 'متاح' : 'غير متاح'));
      b.addEventListener('click', function () {
        st.zone = z.name; Array.prototype.forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); }); loadPick();
      });
      box.appendChild(b);
    });
  }

  async function loadPick() {
    var box = $('pick'); clear(box); show('pickCard', true); show('detailsCard', false);
    try {
      var d = await rpc('book_pick', { p_slug: SLUG, p_date: st.date, p_time: st.slot, p_party: st.party, p_zone: st.info.zones_enabled ? st.zone : null });
      if (d.error) { msg(errText(d), true); show('pickCard', false); loadSlots(); return; }
      var t = d.table, im = /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+|https:\/\/[^\s"'<>]+)$/.test(t.image || '') ? t.image : '';
      if (im) { var img = mk('img'); img.src = im; img.alt = 'صورة الترابيزة'; img.loading = 'lazy'; box.appendChild(img); } else box.appendChild(mk('div', 'ph', '🪑'));
      var info = mk('div'); info.appendChild(mk('b', '', 'ترابيزة ' + t.number));
      info.appendChild(mk('div', 'hint', 'تتسع لـ ' + t.capacity + ' أفراد' + (t.zone ? ' · ' + t.zone : '')));
      info.appendChild(mk('div', 'hint', 'مدة الحجز: ' + durText(st.info.duration)));
      box.appendChild(info); show('detailsCard', true); msg('');
    } catch (e) { msg('مفيش اتصال، حاول تاني.', true); }
  }
  function durText(m) { if (m < 60) return m + ' دقيقة'; var h = Math.floor(m / 60), r = m % 60; return h + ' ساعة' + (r ? ' و' + r + ' دقيقة' : ''); }

  $('submitBtn').addEventListener('click', async function () {
    var btn = this, name = $('nameIn').value.trim(), phone = $('phoneIn').value.trim();
    if (name.length < 2) { msg(ERR.bad_name, true); return; }
    if (!/^\+?[0-9]{8,15}$/.test(phone.replace(/[\s\-()]/g, ''))) { msg(ERR.bad_phone, true); return; }
    btn.disabled = true; msg('');
    try {
      var d = await rpc('book_create', { p_slug: SLUG, p_name: name, p_phone: phone, p_party: st.party, p_date: st.date, p_time: st.slot,
        p_zone: st.info.zones_enabled ? st.zone : null, p_notes: $('notesIn').value.trim() || null });
      if (d.error) { msg(errText(d), true); if (d.error === 'unavailable') loadSlots(); btn.disabled = false; return; }
      TOKEN = d.token; try { localStorage.setItem('rsv:' + SLUG, TOKEN); } catch (e) {}
      history.replaceState(null, '', '?s=' + encodeURIComponent(SLUG) + '&r=' + TOKEN);
      show('formView', false); await showStatus();
    } catch (e) { msg('مفيش اتصال، حاول تاني.', true); }
    btn.disabled = false;
  });

  // ---------- صفحة حالة الحجز ----------
  function contactLink(c, s) {
    var v = c.value || '';
    if (!v) return null;
    if (c.type === 'whatsapp' && /^\+?[0-9]{8,15}$/.test(v)) {
      var t = 'السلام عليكم، أنا ' + s.name + ' وعاوز أأكد حجز ' + fmtWhen(s.starts_at, s.tz) + ' لـ ' + s.party + ' أفراد.';
      return { href: 'https://wa.me/' + v.replace('+', '') + '?text=' + encodeURIComponent(t), label: 'تواصل واتساب لتأكيد الحجز' };
    }
    if (c.type === 'instagram' && /^[A-Za-z0-9._]{1,30}$/.test(v)) return { href: 'https://instagram.com/' + v, label: 'افتح انستجرام: @' + v };
    if (c.type === 'phone' && /^\+?[0-9]{8,15}$/.test(v)) return { href: 'tel:' + v, label: 'اتصل بينا: ' + v };
    if (c.type === 'link' && /^https:\/\/[^\s"'<>]+$/.test(v)) return { href: v, label: 'افتح رابط التواصل' };
    return null;
  }

  async function showStatus(quiet) {
    clearTimeout(st.timer);
    var s;
    try { s = await rpc('book_status', { p_slug: SLUG, p_token: TOKEN }); } catch (e) { if (!quiet) msg('مفيش اتصال، حاول تاني.', true); return false; }
    if (s.error) { if (!quiet) msg(errText(s), true); try { localStorage.removeItem('rsv:' + SLUG); } catch (e) {} return false; }
    msg(''); show('formView', false); show('statusView', true);
    var M = {
      pending: ['⏳', 'طلبك قيد التأكيد', 'عشان الحجز يتأكد تواصل مع المكان وأكمل الدفع. الترابيزة محجوزة لك لفترة محدودة.'],
      confirmed: ['✅', 'تم تأكيد الحجز', 'مستنينك في الميعاد، نورتنا!'],
      seated: ['🎉', 'أهلاً بيك!', 'الترابيزة جاهزة، استمتع بوقتك.'],
      expired: ['⌛', 'انتهت مهلة الحجز', 'الحجز اتلغى لأنه ماتأكدش في الوقت المحدد. لو دفعت تواصل مع المكان، أو احجز من جديد.'],
      cancelled: ['❌', 'تم إلغاء الحجز', ''], no_show: ['❌', 'تم إلغاء الحجز', 'الحجز اتلغى لعدم الحضور.']
    }[s.status] || ['ℹ️', 'حالة الحجز', ''];
    $('stIcon').textContent = M[0]; $('stTitle').textContent = M[1]; $('stText').textContent = M[2];
    var f = $('stFacts'); clear(f);
    [['الاسم', s.name], ['الميعاد', fmtWhen(s.starts_at, s.tz)], ['عدد الأفراد', String(s.party)]].concat(s.zone ? [['المكان', s.zone]] : []).forEach(function (r) {
      f.appendChild(mk('dt', '', r[0])); f.appendChild(mk('dd', '', r[1]));
    });
    var cbox = $('stContact'); clear(cbox); cbox.hidden = true;
    if ((s.status === 'pending' || s.status === 'expired') && s.contact) {
      var l = contactLink(s.contact, s);
      if (s.contact.note) cbox.appendChild(mk('p', '', s.contact.note));
      if (l) { var a = mk('a', 'btn', l.label); a.href = l.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; cbox.appendChild(a); }
      cbox.hidden = !(s.contact.note || l);
    }
    $('cancelBtn').hidden = !(s.status === 'pending' || s.status === 'confirmed');
    $('newBtn').hidden = ['pending', 'confirmed', 'seated'].indexOf(s.status) !== -1;
    if (s.status === 'pending' || s.status === 'confirmed') st.timer = setTimeout(function () { showStatus(true); }, 15000);
    return true;
  }

  $('cancelBtn').addEventListener('click', async function () {
    if (!confirm('متأكد إنك عاوز تلغي الحجز؟')) return;
    try { var d = await rpc('book_cancel', { p_slug: SLUG, p_token: TOKEN }); if (d.error) msg(errText(d), true); else { msg(''); await showStatus(); } }
    catch (e) { msg('مفيش اتصال، حاول تاني.', true); }
  });
  $('newBtn').addEventListener('click', function () {
    try { localStorage.removeItem('rsv:' + SLUG); } catch (e) {}
    TOKEN = ''; history.replaceState(null, '', '?s=' + encodeURIComponent(SLUG)); show('statusView', false); setupForm();
  });

  init();
})();
