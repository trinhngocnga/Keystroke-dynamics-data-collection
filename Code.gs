// Thu nhịp gõ phím: máy chủ Google Apps Script, ghi thẳng vào Google Sheet.
// Việc cần làm: thay SHEET_ID bên dưới bằng ID của Google Sheet của bạn
// (đoạn dài nằm giữa /d/ và /edit trong địa chỉ của Sheet).

var SHEET_ID = 'DAN_ID_GOOGLE_SHEET_VAO_DAY';
var SHEET_NAME = 'data';
var N = 26;                 // số ký tự của câu mẫu "Toi hoc Deep Learning 2026"
var MAX_PER_SESSION = 60;   // chặn nộp thừa

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Thu nhịp gõ phím')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  var total = 7 + 2 * N;
  if (sh.getMaxColumns() < total) {
    sh.insertColumnsAfter(sh.getMaxColumns(), total - sh.getMaxColumns());
  }
  if (sh.getLastRow() === 0) {
    var head = ['timestamp', 'sample_id', 'pid', 'session', 'keyboard', 'date', 'idx'];
    for (var i = 0; i < N; i++) { head.push('d' + i, 'u' + i); }
    sh.appendRow(head);
    sh.getRange('F:F').setNumberFormat('@');   // giữ cột date ở dạng chữ
    sh.setFrozenRows(1);
  }
  return sh;
}

function countRows_(sh, pid, session) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var v = sh.getRange(2, 3, last - 1, 2).getValues();   // cột C (pid) và D (session)
  var n = 0;
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0]) === String(pid) && String(v[i][1]) === String(session)) n++;
  }
  return n;
}

function getCount(pid, session) {
  return countRows_(sheet_(), pid, session);
}

function saveSample(s) {
  if (!s || !/^[A-Za-z0-9_-]{1,12}$/.test(String(s.pid))) return { ok: false, error: 'bad_pid' };
  if (['1', '2'].indexOf(String(s.session)) < 0) return { ok: false, error: 'bad_session' };
  if (['laptop', 'external'].indexOf(String(s.kb)) < 0) return { ok: false, error: 'bad_kb' };
  if (!s.sid || String(s.sid).length > 40) return { ok: false, error: 'bad_id' };
  if (!s.d || !s.u || s.d.length !== N || s.u.length !== N) return { ok: false, error: 'bad_length' };
  for (var i = 0; i < N; i++) {
    if (typeof s.d[i] !== 'number' || typeof s.u[i] !== 'number' ||
        !isFinite(s.d[i]) || !isFinite(s.u[i])) return { ok: false, error: 'bad_value' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sh = sheet_();
    var last = sh.getLastRow();
    if (last >= 2) {
      var ids = sh.getRange(2, 2, last - 1, 1).getValues();
      for (var k = 0; k < ids.length; k++) {
        if (String(ids[k][0]) === String(s.sid)) {
          return { ok: true, dup: true, count: countRows_(sh, s.pid, s.session) };
        }
      }
    }
    var count = countRows_(sh, s.pid, s.session);
    if (count >= MAX_PER_SESSION) return { ok: false, error: 'full', count: count };
    var row = [new Date(), s.sid, s.pid, String(s.session), s.kb, String(s.date), count + 1];
    for (var j = 0; j < N; j++) { row.push(s.d[j], s.u[j]); }
    sh.appendRow(row);
    return { ok: true, count: count + 1 };
  } finally {
    lock.releaseLock();
  }
}
