// book.js — صفحة الحجز العامة / Public booking page.
// بتتكلم مع السيرفر عن طريق دوال book_* بالـ slug بس (مفيش أي معرّف داخلي).
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var SLUG = (params.get('s') || location.pathname.split('/').filter(Boolean).pop() || '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{3,40}$/.test(SLUG)) SLUG = '';
  var TOKEN = /^[a-f0-9]{64}$/.test(params.get('r') || '') ? params.get('r') : '';

  var I18N = {
    ar: {
      loading: 'جاري التحميل…', subtitle: 'احجز ترابيزتك في أقل من دقيقة', page_title: 'حجز ترابيزة',
      step_date: 'اليوم وعدد الأفراد', lbl_date: 'اليوم', lbl_party: 'عدد الأفراد', step_time: 'الساعة', step_zone: 'المكان', step_table: 'ترابيزتك', step_details: 'بياناتك',
      lbl_name: 'اسم الحجز', ph_name: 'الاسم', lbl_phone: 'رقم الموبايل', lbl_notes: 'ملاحظات (اختياري)', btn_submit: 'تأكيد طلب الحجز',
      hint_pending: 'الحجز بيكون «قيد التأكيد» لحد ما المكان يأكده معاك.', btn_cancel: 'إلغاء الحجز', btn_new: 'حجز جديد', lang_btn: 'English',
      available: 'متاح', unavailable_z: 'غير متاح', am: 'ص', pm: 'م',
      closed_day: 'المكان مقفول في اليوم ده.', no_slots: 'مفيش مواعيد متاحة لعدد الأفراد ده في اليوم ده، جرّب يوم تاني.',
      table_n: 'ترابيزة {n}', seats: 'تتسع لـ {n} أفراد', duration: 'مدة الحجز: {d}', min: '{n} دقيقة', hour: '{n} ساعة', hour_min: '{h} ساعة و{m} دقيقة',
      offline: 'مفيش اتصال، حاول تاني.', generic: 'حصل خطأ، حاول تاني.', confirm_cancel: 'متأكد إنك عاوز تلغي الحجز؟',
      f_name: 'الاسم', f_when: 'الميعاد', f_party: 'عدد الأفراد', f_zone: 'المكان',
      s_pending: 'طلبك قيد التأكيد', s_pending_t: 'عشان الحجز يتأكد تواصل مع المكان وأكمل الدفع. الترابيزة محجوزة لك لفترة محدودة.',
      s_confirmed: 'تم تأكيد الحجز', s_confirmed_t: 'مستنينك في الميعاد، نورتنا!', s_seated: 'أهلاً بيك!', s_seated_t: 'الترابيزة جاهزة، استمتع بوقتك.',
      s_expired: 'انتهت مهلة الحجز', s_expired_t: 'الحجز اتلغى لأنه ماتأكدش في الوقت المحدد. لو دفعت تواصل مع المكان، أو احجز من جديد.',
      s_cancelled: 'تم إلغاء الحجز', s_no_show: 'تم إلغاء الحجز', s_no_show_t: 'الحجز اتلغى لعدم الحضور.', s_other: 'حالة الحجز',
      c_whatsapp: 'تواصل واتساب لتأكيد الحجز', c_instagram: 'افتح انستجرام: @{v}', c_phone: 'اتصل بينا: {v}', c_link: 'افتح رابط التواصل',
      wa_msg: 'السلام عليكم، أنا {name} وعاوز أأكد حجز {when} لـ {party} أفراد.',
      e_not_found: 'الرابط ده مش صحيح أو الحجز أونلاين مقفول حالياً.', e_rate_limited: 'طلبات كتير في وقت قصير، جرّب بعد شوية.',
      e_bad_name: 'اكتب اسم صحيح (حرفين على الأقل بدون رموز).', e_bad_phone: 'رقم الموبايل غير صحيح.', e_bad_notes: 'الملاحظات فيها رموز غير مسموحة.',
      e_bad_time: 'الساعة دي غير متاحة.', e_bad_party: 'عدد الأفراد غير صحيح.', e_bad_zone: 'اختار المكان.', e_bad_date: 'اليوم ده غير متاح للحجز.',
      e_closed: 'المكان مقفول في الوقت ده.', e_too_soon: 'الوقت ده قريب جداً، اختار ميعاد أبعد.', e_unavailable: 'الميعاد ده اتحجز، اختار ميعاد تاني.',
      e_busy: 'الحجز مزدحم حالياً، حاول بعد شوية.', e_too_many_pending: 'عندك حجزين بانتظار التأكيد بالفعل.', e_cannot_cancel: 'مينفعش إلغاء الحجز ده.',
      e_bad_input: 'بيانات غير صحيحة.', not_available: 'الحجز غير متاح حالياً.'
    },
    en: {
      loading: 'Loading…', subtitle: 'Book your table in under a minute', page_title: 'Table reservation',
      step_date: 'Date & guests', lbl_date: 'Date', lbl_party: 'Number of guests', step_time: 'Time', step_zone: 'Area', step_table: 'Your table', step_details: 'Your details',
      lbl_name: 'Name for the reservation', ph_name: 'Name', lbl_phone: 'Mobile number', lbl_notes: 'Notes (optional)', btn_submit: 'Request reservation',
      hint_pending: 'Your reservation stays “pending” until the venue confirms it with you.', btn_cancel: 'Cancel reservation', btn_new: 'New reservation', lang_btn: 'العربية',
      available: 'Available', unavailable_z: 'Unavailable', am: 'AM', pm: 'PM',
      closed_day: 'We are closed on that day.', no_slots: 'No times available for this party size on that day — try another day.',
      table_n: 'Table {n}', seats: 'Seats {n}', duration: 'Reservation length: {d}', min: '{n} min', hour: '{n} h', hour_min: '{h} h {m} min',
      offline: 'No connection, please try again.', generic: 'Something went wrong, please try again.', confirm_cancel: 'Are you sure you want to cancel the reservation?',
      f_name: 'Name', f_when: 'When', f_party: 'Guests', f_zone: 'Area',
      s_pending: 'Your request is pending', s_pending_t: 'To confirm your reservation, contact the venue and complete the payment. Your table is held for a limited time.',
      s_confirmed: 'Reservation confirmed', s_confirmed_t: 'We’ll be expecting you — see you soon!', s_seated: 'Welcome!', s_seated_t: 'Your table is ready, enjoy your time.',
      s_expired: 'Reservation expired', s_expired_t: 'The reservation was cancelled because it wasn’t confirmed in time. If you already paid, contact the venue, or book again.',
      s_cancelled: 'Reservation cancelled', s_no_show: 'Reservation cancelled', s_no_show_t: 'The reservation was cancelled because of no-show.', s_other: 'Reservation status',
      c_whatsapp: 'Message us on WhatsApp to confirm', c_instagram: 'Open Instagram: @{v}', c_phone: 'Call us: {v}', c_link: 'Open contact link',
      wa_msg: 'Hello, I’m {name} and I’d like to confirm my reservation {when} for {party} guests.',
      e_not_found: 'This link is invalid or online booking is currently closed.', e_rate_limited: 'Too many requests, please try again shortly.',
      e_bad_name: 'Enter a valid name (at least 2 characters, no symbols).', e_bad_phone: 'Invalid mobile number.', e_bad_notes: 'Notes contain invalid characters.',
      e_bad_time: 'That time is not available.', e_bad_party: 'Invalid number of guests.', e_bad_zone: 'Please choose an area.', e_bad_date: 'That date is not available for booking.',
      e_closed: 'We are closed at that time.', e_too_soon: 'That time is too soon, pick a later one.', e_unavailable: 'That slot was just taken, pick another time.',
      e_busy: 'Bookings are busy right now, try again shortly.', e_too_many_pending: 'You already have two reservations awaiting confirmation.', e_cannot_cancel: 'This reservation can’t be cancelled.',
      e_bad_input: 'Invalid input.', not_available: 'Booking is not available right now.'
    }
  };
  var lang = 'ar';
  try { lang = localStorage.getItem('bk_lang') || ''; } catch (e) {}
  if (lang !== 'ar' && lang !== 'en') lang = /^ar/i.test(navigator.language || '') ? 'ar' : 'en';
  function T(k, vars) {
    var s = (I18N[lang] && I18N[lang][k]) || I18N.ar[k] || k;
    if (vars) Object.keys(vars).forEach(function (n) { s = s.replace('{' + n + '}', vars[n]); });
    return s;
  }
  function errText(d) { var k = 'e_' + (d && d.error); return I18N[lang][k] ? T(k) : T('generic'); }

  var st = { info: null, date: '', party: 2, slot: '', zone: '', slots: [], open: true, pick: null, busyReq: 0, timer: null, status: null, lastMsg: null };

  function show(id, on) { $(id).hidden = !on; }
  function msg(key, isErr) { var m = $('msg'); st.lastMsg = key ? [key, !!isErr] : null; m.textContent = key ? (I18N[lang][key] ? T(key) : key) : ''; m.hidden = !key; m.className = 'notice' + (isErr ? ' err' : ''); }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function errMsg(d) { var k = 'e_' + (d && d.error); msg(I18N[lang][k] ? k : 'generic', true); }

  async function rpc(name, args) {
    var r = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
      method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
    });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }

  function fmtTime(hhmm) {
    var p = hhmm.split(':'), h = +p[0], m = p[1], s = h >= 12 ? T('pm') : T('am');
    h = h % 12 || 12; return h + ':' + m + ' ' + s;
  }
  function fmtWhen(iso, tz) {
    try { return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)); }
    catch (e) { return new Date(iso).toLocaleString(); }
  }
  function durText(m) { if (m < 60) return T('min', { n: m }); var h = Math.floor(m / 60), r = m % 60; return r ? T('hour_min', { h: h, m: r }) : T('hour', { n: h }); }

  // ---------- اللغة ----------
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = T('page_title') + (st.info ? ' - ' + st.info.name : '');
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      if (el.id === 'bizName' && st.info) return; el.textContent = T(el.getAttribute('data-i18n'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-ph]'), function (el) { el.placeholder = T(el.getAttribute('data-i18n-ph')); });
    $('langBtn').textContent = T('lang_btn');
  }
  $('langBtn').addEventListener('click', function () {
    lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('bk_lang', lang); } catch (e) {}
    applyLang();
    if (st.lastMsg) msg(st.lastMsg[0], st.lastMsg[1]);
    if (!$('slotsCard').hidden) renderSlots(st.open);
    if (!$('zonesCard').hidden) renderZones();
    if (!$('pickCard').hidden && st.pick) renderPick();
    if (!$('statusView').hidden && st.status) renderStatus(st.status);
  });

  // ---------- تحميل بيانات المكان ----------
  async function init() {
    applyLang();
    if (!SLUG) { $('bizName').textContent = T('page_title'); msg('e_not_found', true); return; }
    try {
      var d = await rpc('book_info', { p_slug: SLUG });
      if (d.error) { $('bizName').textContent = T('page_title'); errMsg(d); return; }
      st.info = d;
      $('bizName').textContent = d.name; applyLang();
      if (typeof d.logo === 'string' && /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+|https:\/\/[^\s"'<>]+)$/.test(d.logo)) { $('logoImg').src = d.logo; show('logoBox', true); }
      if (TOKEN) { await showStatus(); return; }
      try { var saved = localStorage.getItem('rsv:' + SLUG); if (/^[a-f0-9]{64}$/.test(saved || '')) { TOKEN = saved; var ok = await showStatus(true); if (ok) return; TOKEN = ''; } } catch (e) {}
      setupForm();
    } catch (e) { msg('offline', true); }
  }

  function setupForm() {
    var d = st.info, inp = $('dateIn');
    inp.min = d.today; var mx = new Date(d.today + 'T00:00:00Z'); mx.setUTCDate(mx.getUTCDate() + d.max_days);
    inp.max = mx.toISOString().slice(0, 10); inp.value = d.today; st.date = d.today;
    st.party = Math.min(2, Math.max(1, d.max_party)); $('partyVal').textContent = st.party;
    if (d.max_party < 1) { msg('not_available', true); return; }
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
      if (d.error) { errMsg(d); show('slotsCard', false); return; }
      st.slots = d.slots || []; st.open = d.open; renderSlots(d.open);
    } catch (e) { msg('offline', true); }
  }

  function renderSlots(open) {
    var box = $('slots'); clear(box); show('slotsCard', true);
    var any = false;
    st.slots.forEach(function (s) {
      var b = mk('button', 'slot', fmtTime(s.t)); b.type = 'button'; b.disabled = !s.ok; b.setAttribute('aria-pressed', s.t === st.slot ? 'true' : 'false'); any = any || s.ok;
      b.addEventListener('click', function () { pickSlot(s.t, b); }); box.appendChild(b);
    });
    var e = $('slotsEmpty'); e.hidden = any;
    if (!any) e.textContent = !open ? T('closed_day') : T('no_slots');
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
      var b = mk('button', 'zone'); b.type = 'button'; b.disabled = !ok; b.setAttribute('aria-pressed', z.name === st.zone ? 'true' : 'false');
      b.appendChild(mk('span', '', z.name)); b.appendChild(mk('small', '', ok ? T('available') : T('unavailable_z')));
      b.addEventListener('click', function () {
        st.zone = z.name; Array.prototype.forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); }); loadPick();
      });
      box.appendChild(b);
    });
  }

  async function loadPick() {
    clear($('pick')); show('pickCard', true); show('detailsCard', false);
    try {
      var d = await rpc('book_pick', { p_slug: SLUG, p_date: st.date, p_time: st.slot, p_party: st.party, p_zone: st.info.zones_enabled ? st.zone : null });
      if (d.error) { errMsg(d); show('pickCard', false); loadSlots(); return; }
      st.pick = d.table; renderPick(); show('detailsCard', true); msg('');
    } catch (e) { msg('offline', true); }
  }
  function renderPick() {
    var box = $('pick'); clear(box); var t = st.pick;
    var im = /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+|https:\/\/[^\s"'<>]+)$/.test(t.image || '') ? t.image : '';
    if (im) { var img = mk('img'); img.src = im; img.alt = ''; img.loading = 'lazy'; box.appendChild(img); } else box.appendChild(mk('div', 'ph', '🪑'));
    var info = mk('div'); info.appendChild(mk('b', '', T('table_n', { n: t.number })));
    info.appendChild(mk('div', 'hint', T('seats', { n: t.capacity }) + (t.zone ? ' · ' + t.zone : '')));
    info.appendChild(mk('div', 'hint', T('duration', { d: durText(st.info.duration) })));
    box.appendChild(info);
  }

  $('submitBtn').addEventListener('click', async function () {
    var btn = this, name = $('nameIn').value.trim(), phone = $('phoneIn').value.trim();
    if (name.length < 2) { msg('e_bad_name', true); return; }
    if (!/^\+?[0-9]{8,15}$/.test(phone.replace(/[\s\-()]/g, ''))) { msg('e_bad_phone', true); return; }
    btn.disabled = true; msg('');
    try {
      var d = await rpc('book_create', { p_slug: SLUG, p_name: name, p_phone: phone, p_party: st.party, p_date: st.date, p_time: st.slot,
        p_zone: st.info.zones_enabled ? st.zone : null, p_notes: $('notesIn').value.trim() || null });
      if (d.error) { errMsg(d); if (d.error === 'unavailable') loadSlots(); btn.disabled = false; return; }
      TOKEN = d.token; try { localStorage.setItem('rsv:' + SLUG, TOKEN); } catch (e) {}
      history.replaceState(null, '', '?s=' + encodeURIComponent(SLUG) + '&r=' + TOKEN);
      show('formView', false); await showStatus();
    } catch (e) { msg('offline', true); }
    btn.disabled = false;
  });

  // ---------- صفحة حالة الحجز ----------
  function contactLink(c, s) {
    var v = c.value || '';
    if (!v) return null;
    if (c.type === 'whatsapp' && /^\+?[0-9]{8,15}$/.test(v)) {
      var t = T('wa_msg', { name: s.name, when: fmtWhen(s.starts_at, s.tz), party: s.party });
      return { href: 'https://wa.me/' + v.replace('+', '') + '?text=' + encodeURIComponent(t), label: T('c_whatsapp') };
    }
    if (c.type === 'instagram' && /^[A-Za-z0-9._]{1,30}$/.test(v)) return { href: 'https://instagram.com/' + v, label: T('c_instagram', { v: v }) };
    if (c.type === 'phone' && /^\+?[0-9]{8,15}$/.test(v)) return { href: 'tel:' + v, label: T('c_phone', { v: v }) };
    if (c.type === 'link' && /^https:\/\/[^\s"'<>]+$/.test(v)) return { href: v, label: T('c_link') };
    return null;
  }

  function renderStatus(s) {
    var M = { pending: ['⏳', 's_pending', 's_pending_t'], confirmed: ['✅', 's_confirmed', 's_confirmed_t'], seated: ['🎉', 's_seated', 's_seated_t'],
      expired: ['⌛', 's_expired', 's_expired_t'], cancelled: ['❌', 's_cancelled', null], no_show: ['❌', 's_no_show', 's_no_show_t'] }[s.status] || ['ℹ️', 's_other', null];
    $('stIcon').textContent = M[0]; $('stTitle').textContent = T(M[1]); $('stText').textContent = M[2] ? T(M[2]) : '';
    var f = $('stFacts'); clear(f);
    [[T('f_name'), s.name], [T('f_when'), fmtWhen(s.starts_at, s.tz)], [T('f_party'), String(s.party)]].concat(s.zone ? [[T('f_zone'), s.zone]] : []).forEach(function (r) {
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
  }

  async function showStatus(quiet) {
    clearTimeout(st.timer);
    var s;
    try { s = await rpc('book_status', { p_slug: SLUG, p_token: TOKEN }); } catch (e) { if (!quiet) msg('offline', true); return false; }
    if (s.error) { if (!quiet) errMsg(s); try { localStorage.removeItem('rsv:' + SLUG); } catch (e) {} return false; }
    msg(''); show('formView', false); show('statusView', true);
    st.status = s; renderStatus(s);
    if (s.status === 'pending' || s.status === 'confirmed') st.timer = setTimeout(function () { showStatus(true); }, 15000);
    return true;
  }

  $('cancelBtn').addEventListener('click', async function () {
    if (!confirm(T('confirm_cancel'))) return;
    try { var d = await rpc('book_cancel', { p_slug: SLUG, p_token: TOKEN }); if (d.error) errMsg(d); else { msg(''); await showStatus(); } }
    catch (e) { msg('offline', true); }
  });
  $('newBtn').addEventListener('click', function () {
    try { localStorage.removeItem('rsv:' + SLUG); } catch (e) {}
    TOKEN = ''; st.status = null; history.replaceState(null, '', '?s=' + encodeURIComponent(SLUG)); show('statusView', false); setupForm();
  });

  init();
})();
