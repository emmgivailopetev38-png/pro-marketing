/**
 * ProMarketing · EOD синхрон — Google Apps Script в акаунта на Ивайло
 * (emmgivailopetev38@gmail.com). Живее на script.google.com като проект
 * „ProMarketing · EOD синхрон“; това е копието му в репото.
 *
 * ── ПУСКАНЕ (Ивайло, веднъж, 2 минути) ───────────────────────────────────────
 *   1. script.google.com → New project → име „ProMarketing · EOD синхрон“.
 *   2. Изтрий празния код и постави целия този файл. ⚙️ Project Settings →
 *      ✓ „Show "appsscript.json" manifest file in editor“ → постави appsscript.json от репото.
 *   3. Горе избери функцията `ustanovi` → Run → Allow (Google пита за правата веднъж).
 * ── ОТ РЕЙ (едно нещо) ───────────────────────────────────────────────────────
 *   В таблицата: Share → emmgivailopetev38@gmail.com → Editor.
 *   Докато правото го няма, синхронът само чете таблицата → CRM; логът казва, че
 *   писането чака правото, и то тръгва само, щом Рей го даде (нищо не се пипа тук).
 * Спиране: Triggers (часовничето вляво) → изтрий тригера на `sinhron`.
 *
 * Какво прави на всеки 15 минути:
 *   1. чете „Setter EOD“ и „Closer EOD“ (стойности, каквото се вижда и формулите) и
 *      падащите списъци с имена от „Settings“ — колоните CRM-ът ги намира по ЗАГЛАВИЕТО;
 *   2. праща ги на CRM-а — POST /api/ekip/otchet-sheet. CRM-ът внася промененото в
 *      таблицата (оценка, възражения, трудности, бележки, пари, съобщения) и връща
 *      плана: кои клетки да се попълнят и кои редове да се добавят най-долу;
 *   3. ако има право за писане — прилага плана. Преди всяка клетка проверява, че в нея е
 *      още същото, което CRM-ът е видял, и че няма формула; иначе я пропуска (до 15 минути
 *      пак). Не трие редове, не пипа формулите на Рей, не пише в чужди колони.
 *
 * Без таен ключ: CRM-ът проверява OpenID токена на скрипта при Google.
 * В лога влизат само бройки и номера на редове — без имена и текстове.
 */

var TABLICA = '1zuptDYgeCeL3-KFS7r48aU30HDmqsu-8Oy3hLyFY-cs';
var CRM = 'https://promarketing.pw/api/ekip/otchet-sheet';
var LISTOVE = { setter: 'Setter EOD', closer: 'Closer EOD' };
/** Датите-текст („11.12.26“) → истински дати: отчетите на Рей (SUMIFS по дата) броят само тях. */
var POPRAVI_DATITE = true;
/** Форматът на колоната Date на Рей — слага се само на клетка без формат за дата. */
var DATA_FORMAT = 'dd.mm.yyyy';

/** Създава тригера на 15 минути и пуска първия синхрон веднага. */
function ustanovi() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sinhron') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sinhron').timeBased().everyMinutes(15).create();
  sinhron();
}

function sinhron() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) {
    console.log('Предишното пускане още върви — това се пропуска.');
    return;
  }
  try {
    sinhronVatre();
  } finally {
    lock.releaseLock();
  }
}

function sinhronVatre() {
  var ss = SpreadsheetApp.openById(TABLICA);
  var tz = ss.getSpreadsheetTimeZone();
  var pishe = mozhePishe(ss);
  var listove = {};
  Object.keys(LISTOVE).forEach(function (vid) {
    listove[vid] = procheti(namiri(ss, LISTOVE[vid]), tz);
  });
  var res = UrlFetchApp.fetch(CRM, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getIdentityToken() },
    payload: JSON.stringify({ mozhePishe: pishe, popraviDati: POPRAVI_DATITE, settings: imenaOtSettings(ss), listove: listove }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('CRM отказа: ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
  }
  var otg = JSON.parse(res.getContentText());
  var broi = { napisani: 0, propusnati: 0, greshki: 0 };
  if (pishe && otg.plan) {
    Object.keys(LISTOVE).forEach(function (vid) {
      var sh = namiri(ss, LISTOVE[vid]);
      if (!sh || !otg.plan[vid]) return;
      var r = prilozhi(sh, otg.plan[vid], tz);
      broi.napisani += r.napisani;
      broi.propusnati += r.propusnati;
      broi.greshki += r.greshki;
    });
    SpreadsheetApp.flush();
  }
  console.log(
    'EOD синхрон: прочетени ' + otg.procheteni + ' реда · внесени в CRM-а ' + otg.vneseni +
      (pishe
        ? ' · написани клетки ' + broi.napisani + ' (нови редове ' + otg.novi + ')' +
          (broi.propusnati ? ' · пропуснати (пипнати междувременно) ' + broi.propusnati : '') +
          (broi.greshki ? ' · грешки ' + broi.greshki : '')
        : ' · ✋ писането чака правото: Рей → Share → emmgivailopetev38@gmail.com → Editor')
  );
  (otg.preduprezhdenia || []).slice(0, 30).forEach(function (p) {
    console.log('⚠️ ' + p);
  });
}

/** Има ли акаунтът право да пише в таблицата (собственик или Editor). */
function mozhePishe(ss) {
  try {
    var az = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
    if (!az) return false;
    var owner = ss.getOwner();
    if (owner && String(owner.getEmail()).toLowerCase() === az) return true;
    return ss.getEditors().some(function (u) {
      return String(u.getEmail()).toLowerCase() === az;
    });
  } catch (e) {
    return false; // зрител: Google не дава списъка с редакторите
  }
}

function namiri(ss, ime) {
  var sh = ss.getSheetByName(ime);
  if (sh) return sh;
  var cel = ime.trim().toLowerCase();
  var vsichki = ss.getSheets();
  for (var i = 0; i < vsichki.length; i++) if (vsichki[i].getName().trim().toLowerCase() === cel) return vsichki[i];
  return null;
}

/** Целият лист: заглавието + всеки непразен ред (стойности, каквото се вижда, формули). */
function procheti(sh, tz) {
  if (!sh) return null;
  var lastRow = Math.max(sh.getLastRow(), 1);
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var rng = sh.getRange(1, 1, lastRow, lastCol);
  var v = rng.getValues();
  var d = rng.getDisplayValues();
  var f = rng.getFormulas();
  var redove = [];
  for (var i = 1; i < v.length; i++) {
    var ima = false;
    for (var j = 0; j < lastCol; j++) {
      if (d[i][j] !== '' || f[i][j] !== '') {
        ima = true;
        break;
      }
    }
    if (!ima) continue;
    redove.push({ red: i + 1, v: v[i].map(function (x) { return kletka(x, tz); }), d: d[i], f: f[i] });
  }
  return { zaglavia: d[0], zaglaviaF: f[0], redove: redove, maxRed: sh.getMaxRows() };
}

/** Датата → { d: 'yyyy-MM-dd' } по часовата зона на таблицата; празното → null. */
function kletka(x, tz) {
  if (x instanceof Date) return { d: Utilities.formatDate(x, tz, 'yyyy-MM-dd') };
  if (x === '' || x === null || x === undefined) return null;
  return x;
}

/** Падащите списъци с имена от „Settings“ (колоните „Setters“ и „Closers“). */
function imenaOtSettings(ss) {
  var out = { setters: [], closers: [] };
  var sh = namiri(ss, 'Settings');
  if (!sh) return out;
  var n = Math.min(sh.getLastRow(), 40);
  var m = Math.min(sh.getLastColumn(), 12);
  if (n < 1 || m < 1) return out;
  var d = sh.getRange(1, 1, n, m).getDisplayValues();
  var spisak = function (zaglavie) {
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < m; c++) {
        if (String(d[r][c]).trim().toLowerCase() !== zaglavie) continue;
        var imena = [];
        for (var k = r + 1; k < n && String(d[k][c]).trim() !== ''; k++) imena.push(String(d[k][c]).trim());
        return imena;
      }
    }
    return [];
  };
  out.setters = spisak('setters');
  out.closers = spisak('closers');
  return out;
}

/**
 * Планът на CRM-а за един лист. Точно преди писането се чете наново: клетка с формула или
 * с друго от очакваното се пропуска; нов ред се пише само ако всичките му клетки са каквито CRM-ът ги е видял.
 */
function prilozhi(sh, plan, tz) {
  var r = { napisani: 0, propusnati: 0, greshki: 0 };
  var kletki = plan.kletki || [];
  var novi = plan.novi || [];
  if (!kletki.length && !novi.length) return r;
  var maxRed = 1;
  var maxKol = 1;
  kletki.forEach(function (k) {
    maxRed = Math.max(maxRed, k.red);
    maxKol = Math.max(maxKol, k.kol);
  });
  novi.forEach(function (n) {
    maxRed = Math.max(maxRed, n.red);
    n.kletki.forEach(function (k) {
      maxKol = Math.max(maxKol, k.kol);
    });
  });
  if (maxRed > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), maxRed - sh.getMaxRows());
  var rng = sh.getRange(1, 1, maxRed, maxKol);
  var d = rng.getDisplayValues();
  var f = rng.getFormulas();
  var sashtata = function (k) {
    return f[k.red - 1][k.kol - 1] === '' && d[k.red - 1][k.kol - 1] === k.staro;
  };
  kletki.forEach(function (k) {
    if (!sashtata(k)) {
      r.propusnati++;
      return;
    }
    if (pishi(sh, k, tz)) r.napisani++;
    else r.greshki++;
  });
  novi.forEach(function (n) {
    if (!n.kletki.every(sashtata)) {
      r.propusnati += n.kletki.length;
      return;
    }
    n.kletki.forEach(function (k) {
      if (pishi(sh, k, tz)) r.napisani++;
      else r.greshki++;
    });
  });
  return r;
}

function pishi(sh, k, tz) {
  try {
    var cell = sh.getRange(k.red, k.kol);
    var v = k.stoinost;
    if (v && typeof v === 'object' && v.d) {
      if (!/[dy]/i.test(String(cell.getNumberFormat() || ''))) cell.setNumberFormat(DATA_FORMAT);
      cell.setValue(Utilities.parseDate(v.d, tz, 'yyyy-MM-dd'));
    } else {
      cell.setValue(v);
    }
    return true;
  } catch (e) {
    console.log('Клетка ред ' + k.red + ', колона ' + k.kol + ': ' + e.message);
    return false;
  }
}
