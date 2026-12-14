/* ===== Data ===== */
const MENU = [
  { id: 1, nama: 'Ayam Bakar',     kat: 'Makanan', harga: 30000 },
  { id: 2, nama: 'Tempe Penyet',   kat: 'Makanan', harga: 20000 },
  { id: 3, nama: 'Mujair Bakar',   kat: 'Makanan', harga: 40000 },
  { id: 4, nama: 'Kukubima Susu',  kat: 'Minuman', harga: 8000 },
  { id: 5, nama: 'Extra Jos Susu', kat: 'Minuman', harga: 8000 },
  { id: 6, nama: 'Es Jeruk',       kat: 'Minuman', harga: 7000 },
];
const DEFAULT_USERS = {
  pelayan: { pass: 'pelayan123', role: 'Pelayan' },
  dapur:   { pass: 'dapur123',   role: 'Dapur' },
  kasir:   { pass: 'kasir123',   role: 'Kasir' },
  admin:   { pass: 'admin123',   role: 'Admin' },
  pemilik: { pass: 'pemilik123', role: 'Pemilik' },
};
const ROLES = ['Pelayan', 'Dapur', 'Kasir', 'Pemilik', 'Admin'];
function getUsers() {
  const s = localStorage.getItem('users');
  if (s) return JSON.parse(s);
  localStorage.setItem('users', JSON.stringify(DEFAULT_USERS));
  return DEFAULT_USERS;
}
const saveUsers = u => localStorage.setItem('users', JSON.stringify(u));
const TABS = {
  Pelayan: [['input', 'Input Pesanan'], ['menu', 'Daftar Menu']],
  Dapur:   [['masuk', 'Pesanan Masuk'], ['menu', 'Daftar Menu']],
  Kasir:   [['bayar', 'Pembayaran'], ['struk', 'Cetak Struk'], ['menu', 'Daftar Menu']],
  Admin:   [['akun', 'Kelola Akun'], ['menu', 'Daftar Menu']],
  Pemilik: [['laporan', 'Laporan Keuangan'], ['menu', 'Daftar Menu']],
};

/* ===== Helper ===== */
const $ = s => document.querySelector(s);
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const load = () => JSON.parse(localStorage.getItem('orders') || '[]');
const save = o => localStorage.setItem('orders', JSON.stringify(o));
const update = (id, patch) => save(load().map(o => (o.id === id ? { ...o, ...patch } : o)));
const hari = () => new Date().toLocaleDateString('sv-SE'); // yyyy-mm-dd, zona waktu lokal
const tglIndo = iso => new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const jam = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

let user = JSON.parse(sessionStorage.getItem('user') || 'null');
let ui = { tab: null, meja: null, kat: 'Semua', cart: {}, catatan: '', sel: null, metode: 'Tunai', periode: 'Hari ini', edit: null, form: { user: '', pass: '', role: 'Pelayan' } };

function mejaStatus(n) {
  const o = load().filter(x => x.meja === n && x.status !== 'lunas');
  return o.some(x => x.status === 'siap') ? 'Siap' : o.length ? 'Diproses' : 'Kosong';
}
function toast(msg, bad) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = ''), 3500);
}

/* ===== Potongan tampilan ===== */
const catBar = () =>
  `<div class="chips">${['Semua', 'Makanan', 'Minuman']
    .map(k => `<button class="chip ${ui.kat === k ? 'on' : ''}" data-a="kat" data-v="${k}">${k}</button>`).join('')}</div>`;
const menuList = () => MENU.filter(m => ui.kat === 'Semua' || m.kat === ui.kat);
const itemLines = o =>
  o.items.map(i => `<div class="line"><span>${i.qty}× ${i.nama}</span><span>${rp(i.harga * i.qty)}</span></div>`).join('');
const orderButtons = (list) =>
  list.map(o => {
    const s = o.status === 'siap' ? 'Siap' : 'Diproses';
    return `<button class="item ${o.id === ui.sel ? 'on' : ''}" data-a="sel" data-v="${o.id}">Meja ${o.meja} · ${o.id}<span class="badge ${s}">${s}</span></button>`;
  }).join('');

/* ===== Halaman per peran ===== */
const VIEWS = {
  input() {
    const items = MENU.filter(m => ui.cart[m.id]);
    const tot = items.reduce((s, m) => s + m.harga * ui.cart[m.id], 0);
    const mejaHtml = [1, 2, 3, 4, 5, 6, 7, 8].map(n => {
      const s = mejaStatus(n);
      return `<button class="meja ${ui.meja === n ? 'on' : ''}" data-a="meja" data-v="${n}">Meja ${n}<span class="badge ${s}">${s}</span></button>`;
    }).join('');
    const menuHtml = ui.meja
      ? catBar() + menuList().map(m => `
          <div class="row"><div><b>${m.nama}</b><small>${m.kat}</small></div>
            <div class="qty"><button data-a="dec" data-v="${m.id}" aria-label="Kurangi ${m.nama}">-</button>
              <span>${ui.cart[m.id] || 0}</span>
              <button data-a="inc" data-v="${m.id}" aria-label="Tambah ${m.nama}">+</button></div></div>`).join('')
      : '<p class="muted">Pilih nomor meja terlebih dahulu.</p>';
    const cartHtml = items.length
      ? items.map(m => `<div class="line"><span>${ui.cart[m.id]}× ${m.nama}</span><span>${rp(m.harga * ui.cart[m.id])}</span></div>`).join('')
      : '<p class="muted">Belum ada item.</p>';
    return `<h2>Input Pesanan</h2><div class="grid3">
      <div class="card"><h3>1. Pilih nomor meja</h3><div class="tables">${mejaHtml}</div></div>
      <div class="card"><h3>2. Pilih menu dan jumlah</h3>${menuHtml}</div>
      <div class="card"><h3>3. Pesanan</h3>${cartHtml}
        <div class="line total"><b>Total</b><b>${rp(tot)}</b></div>
        <small class="muted">Total dihitung otomatis</small>
        <label for="catatan">Catatan untuk dapur</label>
        <textarea id="catatan">${esc(ui.catatan)}</textarea>
        <button class="btn" data-a="kirim">Kirim ke Dapur</button></div></div>`;
  },


  akun() {
    const us = getUsers(), f = ui.form;
    return `<h2>Kelola Akun</h2><div class="grid2">
      <div class="card"><h3>${ui.edit ? 'Ubah akun' : 'Tambah akun'}</h3>
        <label for="akunUser">Username</label>
        <input id="akunUser" value="${esc(f.user)}" ${ui.edit ? 'disabled' : ''}>
        <label for="akunPass">Password</label>
        <input id="akunPass" value="${esc(f.pass)}">
        <label for="akunRole">Peran (hak akses)</label>
        <select id="akunRole">${ROLES.map(r => `<option ${f.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
        <button class="btn" data-a="simpan">${ui.edit ? 'Simpan perubahan' : 'Tambah akun'}</button>
        ${ui.edit ? '<button class="btn btn-ghost" data-a="batal">Batal</button>' : ''}
      </div>
      <div class="card"><h3>Daftar akun</h3>
        <table class="tbl"><tr><th>Username</th><th>Peran</th><th></th></tr>${Object.entries(us).map(([n, u]) =>
          `<tr><td>${n}${n === user.name ? ' (Anda)' : ''}</td><td>${u.role}</td>
           <td class="act"><button class="mini" data-a="edit" data-v="${n}">Ubah</button><button class="mini danger" data-a="hapus" data-v="${n}">Hapus</button></td></tr>`).join('')}</table>
      </div></div>`;
  },

  laporan() {
    const semua = load().filter(o => o.status === 'lunas');
    const os = ui.periode === 'Semua' ? semua : semua.filter(o => (o.bayarTgl || hari()) === hari());
    const omzet = os.reduce((s, o) => s + o.total, 0);
    const rata = os.length ? Math.round(omzet / os.length) : 0;
    const perMetode = ['Tunai', 'QRIS', 'Transfer'].map(m => {
      const x = os.filter(o => o.metode === m);
      return { m, n: x.length, t: x.reduce((s, o) => s + o.total, 0) };
    });
    const agg = {};
    os.forEach(o => o.items.forEach(i => {
      agg[i.nama] = agg[i.nama] || { qty: 0, t: 0 };
      agg[i.nama].qty += i.qty;
      agg[i.nama].t += i.qty * i.harga;
    }));
    const terlaris = Object.entries(agg).sort((a, b) => b[1].qty - a[1].qty);
    const tgls = os.map(o => o.bayarTgl || hari()).sort();
    const periodeTeks = ui.periode === 'Hari ini'
      ? tglIndo(hari())
      : tgls.length
        ? (tgls[0] === tgls[tgls.length - 1] ? tglIndo(tgls[0]) : tglIndo(tgls[0]) + ' s.d. ' + tglIndo(tgls[tgls.length - 1]))
        : 'Belum ada transaksi';
    return `<h2>Laporan Keuangan</h2>
      <div class="chips">${['Hari ini', 'Semua'].map(p =>
        `<button class="chip ${ui.periode === p ? 'on' : ''}" data-a="periode" data-v="${p}">${p}</button>`).join('')}</div>
      <div id="laporan">
        <h3>Laporan Keuangan Duta Solo E-Kasir</h3>
        <p class="muted">Periode: ${periodeTeks}<br>Dicetak: ${tglIndo(hari())}, ${jam()}</p>
        <div class="stats">
          <div class="card stat"><span>Total omzet</span><b>${rp(omzet)}</b></div>
          <div class="card stat"><span>Jumlah transaksi</span><b>${os.length}</b></div>
          <div class="card stat"><span>Rata-rata per transaksi</span><b>${rp(rata)}</b></div>
        </div>
        <div class="grid2 gap">
          <div class="card"><h3>Pendapatan per metode bayar</h3>${perMetode.map(p =>
            `<div class="line"><span>${p.m} (${p.n} transaksi)</span><span>${rp(p.t)}</span></div>`).join('')}</div>
          <div class="card"><h3>Menu terlaris</h3>${terlaris.length
            ? terlaris.map(([n, d]) => `<div class="line"><span>${n} (${d.qty}×)</span><span>${rp(d.t)}</span></div>`).join('')
            : '<p class="muted">Belum ada data penjualan.</p>'}</div>
        </div>
        <div class="card"><h3>Riwayat transaksi</h3>${os.length
          ? `<table class="tbl"><tr><th>ID</th><th>Tanggal</th><th>Waktu</th><th>Meja</th><th>Metode</th><th>Total</th></tr>${os.map(o =>
              `<tr><td>${o.id}</td><td>${tglIndo(o.bayarTgl || hari())}</td><td>${o.bayarJam || '-'}</td><td>${o.meja}</td><td>${o.metode}</td><td>${rp(o.total)}</td></tr>`).join('')}</table>`
          : '<p class="muted">Belum ada transaksi lunas pada periode ini.</p>'}</div>
      </div>
      <button class="btn btn-print" data-a="cetak">Cetak laporan</button>`;
  },

  menu() {
    return `<h2>Daftar Menu</h2><div class="card">${catBar()}${menuList().map(m =>
      `<div class="row"><div><b>${m.nama}</b><small>${m.kat}</small></div><b>${rp(m.harga)}</b></div>`).join('')}</div>`;
  },

  masuk() {
    const os = load().filter(o => o.status !== 'lunas');
    const s = os.find(o => o.id === ui.sel);
    const detail = s
      ? `<h3>Detail pesanan · Meja ${s.meja}</h3><p class="muted">${s.id} · ${s.jam}</p>
         ${s.items.map(i => `<div>${i.qty}× ${i.nama}</div>`).join('')}
         ${s.catatan ? `<p>Catatan: ${esc(s.catatan)}</p>` : ''}
         ${s.status === 'siap' ? '<p class="ok">Pesanan sudah ditandai siap.</p>'
           : `<button class="btn" data-a="siap" data-v="${s.id}">Tandai siap</button>`}`
      : '<p class="muted">Pilih pesanan untuk melihat detail.</p>';
    return `<h2>Pesanan Masuk</h2><div class="grid2">
      <div class="card"><h3>Daftar pesanan masuk</h3>${os.length ? orderButtons(os) : '<p class="muted">Belum ada pesanan masuk.</p>'}</div>
      <div class="card">${detail}</div></div>`;
  },

  bayar() {
    const os = load().filter(o => o.status === 'siap');
    const s = os.find(o => o.id === ui.sel);
    const detail = s
      ? `<h3>Meja ${s.meja} · ${s.id}</h3>${itemLines(s)}
         <div class="line"><b>Sub Total</b><span>${rp(s.total)}</span></div>
         <div class="line"><b>Total</b><span>${rp(s.total)}</span></div>
         <p class="muted">Metode bayar</p>
         <div class="metode">${['Tunai', 'QRIS', 'Transfer'].map(m =>
           `<button class="chip ${ui.metode === m ? 'on' : ''}" data-a="metode" data-v="${m}">${m}</button>`).join('')}</div>
         <button class="btn" data-a="bayar" data-v="${s.id}">Bayar ${rp(s.total)}</button>`
      : '<p class="muted">Pilih pesanan yang akan dibayar.</p>';
    return `<h2>Pembayaran</h2><div class="grid2">
      <div class="card"><h3>Pesanan</h3>${os.length ? orderButtons(os) : '<p class="muted">Belum ada pesanan siap dibayar.</p>'}</div>
      <div class="card">${detail}</div></div>`;
  },

  struk() {
    const os = load().filter(o => o.status === 'lunas');
    const s = os.find(o => o.id === ui.sel);
    const detail = s
      ? `<div id="struk"><h3>Duta Solo E-Kasir</h3>
          <p class="muted">Meja ${s.meja} · ${s.id} · ${s.bayarJam}</p>${itemLines(s)}
          <div class="line total"><b>Total</b><b>${rp(s.total)}</b></div>
          <p>Metode bayar: ${s.metode}</p><p style="text-align:center">Terima kasih</p></div>
         <button class="btn" data-a="cetak">Cetak struk</button>`
      : '<p class="muted">Pilih pesanan yang sudah dibayar.</p>';
    return `<h2>Cetak Struk</h2><div class="grid2">
      <div class="card"><h3>Pesanan lunas</h3>${os.length
        ? os.map(o => `<button class="item ${o.id === ui.sel ? 'on' : ''}" data-a="sel" data-v="${o.id}">Meja ${o.meja} · ${o.id}<span class="badge Kosong">Lunas</span></button>`).join('')
        : '<p class="muted">Belum ada pesanan lunas.</p>'}</div>
      <div class="card">${detail}</div></div>`;
  },
};

/* ===== Render ===== */
function render() {
  $('#view-login').classList.toggle('hidden', !!user);
  $('#view-app').classList.toggle('hidden', !user);
  if (!user) return;
  const tabs = TABS[user.role];
  if (!tabs.some(t => t[0] === ui.tab)) ui.tab = tabs[0][0];
  $('#userLabel').textContent = user.role + ' · ' + user.name;
  const os = load();
  const cnt = { masuk: os.filter(o => o.status === 'diproses').length, bayar: os.filter(o => o.status === 'siap').length };
  $('#tabs').innerHTML = tabs.map(([id, l]) =>
    `<button class="tab ${id === ui.tab ? 'on' : ''}" data-a="tab" data-v="${id}">${l}${id in cnt ? ` (${cnt[id]})` : ''}</button>`).join('');
  $('#content').innerHTML = VIEWS[ui.tab]();
}

/* ===== Aksi ===== */
function kirim() {
  const items = MENU.filter(m => ui.cart[m.id]).map(m => ({ nama: m.nama, harga: m.harga, qty: ui.cart[m.id] }));
  if (!ui.meja || !items.length) return toast('Pilih meja dan minimal satu menu.', true);
  const seq = +(localStorage.getItem('seq') || 0) + 1;
  localStorage.setItem('seq', seq);
  const o = {
    id: 'P' + seq, meja: ui.meja, items, catatan: ui.catatan, status: 'diproses', jam: jam(), tgl: hari(),
    total: items.reduce((s, i) => s + i.harga * i.qty, 0),
  };
  save([...load(), o]);
  toast(`Pesanan ${o.id} untuk Meja ${o.meja} (${rp(o.total)}) berhasil terkirim ke dapur.`);
  ui.meja = null; ui.cart = {}; ui.catatan = '';
  render();
}

function simpanAkun() {
  const f = ui.form, users = getUsers();
  const nama = (ui.edit || f.user).trim().toLowerCase();
  if (!nama || !f.pass) return toast('Username dan password wajib diisi.', true);
  if (!/^[a-z0-9_]+$/.test(nama)) return toast('Username hanya boleh huruf kecil, angka, dan garis bawah.', true);
  if (!ui.edit && users[nama]) return toast('Username sudah dipakai.', true);
  if (ui.edit && ui.edit === user.name && f.role !== user.role) return toast('Peran akun yang sedang dipakai tidak boleh diubah.', true);
  users[nama] = { pass: f.pass, role: f.role };
  saveUsers(users);
  toast(ui.edit ? 'Akun ' + nama + ' berhasil diperbarui.' : 'Akun ' + nama + ' berhasil ditambahkan.');
  ui.edit = null;
  ui.form = { user: '', pass: '', role: 'Pelayan' };
  render();
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a, v = b.dataset.v;
  if (a === 'tab') { ui.tab = v; ui.sel = null; }
  else if (a === 'kat') ui.kat = v;
  else if (a === 'meja') ui.meja = +v;
  else if (a === 'inc') ui.cart[v] = (ui.cart[v] || 0) + 1;
  else if (a === 'dec' && ui.cart[v]) { ui.cart[v]--; if (!ui.cart[v]) delete ui.cart[v]; }
  else if (a === 'sel') ui.sel = v;
  else if (a === 'metode') ui.metode = v;
  else if (a === 'periode') ui.periode = v;
  else if (a === 'kirim') return kirim();
  else if (a === 'siap') { update(v, { status: 'siap' }); toast('Pesanan ' + v + ' ditandai siap.'); }
  else if (a === 'bayar') {
    update(v, { status: 'lunas', metode: ui.metode, bayarJam: jam(), bayarTgl: hari() });
    toast('Pembayaran ' + v + ' berhasil. Struk siap dicetak.');
    ui.sel = null;
  }
  else if (a === 'simpan') return simpanAkun();
  else if (a === 'edit') { const u = getUsers()[v]; ui.edit = v; ui.form = { user: v, pass: u.pass, role: u.role }; }
  else if (a === 'batal') { ui.edit = null; ui.form = { user: '', pass: '', role: 'Pelayan' }; }
  else if (a === 'hapus') {
    if (v === user.name) return toast('Akun yang sedang dipakai tidak bisa dihapus.', true);
    if (!confirm('Hapus akun ' + v + '?')) return;
    const us = getUsers(); delete us[v]; saveUsers(us);
    toast('Akun ' + v + ' dihapus.');
  }
  else if (a === 'cetak') return window.print();
  render();
});

document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'catatan') ui.catatan = e.target.value;
  else if (id === 'akunUser') ui.form.user = e.target.value;
  else if (id === 'akunPass') ui.form.pass = e.target.value;
  else if (id === 'akunRole') ui.form.role = e.target.value;
});

$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const u = $('#username').value.trim().toLowerCase();
  const acc = getUsers()[u];
  if (!acc || acc.pass !== $('#password').value) {
    $('#loginErr').textContent = 'Username atau password salah.';
    return;
  }
  user = { name: u, role: acc.role };
  sessionStorage.setItem('user', JSON.stringify(user));
  $('#loginErr').textContent = '';
  e.target.reset();
  ui.tab = null;
  render();
});

$('#logout').addEventListener('click', () => {
  user = null;
  sessionStorage.removeItem('user');
  render();
});

/* Sinkron antar tab browser (pelayan di tab 1, dapur di tab 2, dst.) */
window.addEventListener('storage', () => {
  if (user && !(document.activeElement && /^(catatan|akun)/.test(document.activeElement.id))) render();
});

render();