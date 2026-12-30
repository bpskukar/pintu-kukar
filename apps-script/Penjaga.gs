// PINTU Kukar - penjaga berkas sistem (31 Des 2026).
// Berkas daftar pencarian yang terbuang dikembalikan dari Sampah tiap malam; bila terhapus permanen, daftar dibangun ulang.
var PENJAGA_URL = 'https://www.googleapis.com/drive/v3/files/';
function penjagaKepala_() { return { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }; }
function keadaanBerkasSistem_(id) { var r = UrlFetchApp.fetch(PENJAGA_URL + id + '?fields=id,trashed', { headers: penjagaKepala_(), muteHttpExceptions: true }), k = r.getResponseCode(); return k === 200 ? (JSON.parse(r.getContentText()).trashed ? 'sampah' : 'ada') : k === 404 ? 'hilang' : 'ragu'; }
function berkasHilang_(nama) { var id = props_().getProperty('F_' + nama); return !id || keadaanBerkasSistem_(id) === 'hilang'; }
function pulihkanDariSampah_(id) { UrlFetchApp.fetch(PENJAGA_URL + id + '?fields=id', { method: 'patch', contentType: 'application/json', payload: JSON.stringify({ trashed: false }), headers: penjagaKepala_() }); }
function jagaSatu_(k) { try { var id = props_().getProperty(k); if (id && keadaanBerkasSistem_(id) === 'sampah') { pulihkanDariSampah_(id); console.log('Dikembalikan dari Sampah: ' + k); } } catch (e) { console.error('Penjaga ' + k + ': ' + e.message); } }
function jagaBerkasSistem_() { ['FOLDER_SISTEM', 'DB_ID', 'F_state', 'F_klien', 'F_log'].forEach(jagaSatu_); }
