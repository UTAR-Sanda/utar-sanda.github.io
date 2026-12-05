/**
 * UTAR 散打 · 新人进度 —— 手机网页的后台
 * 放在「UTAR 散打 · 新人进度记录表」的 扩展程序 → Apps Script 里。
 *
 * 第一次设置：
 * 1. 把这个文件的内容全部贴进 Code.gs，保存。
 * 2. 左边「项目设置」（齿轮）→ 最下面「脚本属性」→ 添加属性：
 *      属性 COACH_PIN   值 = 教练密码（字母或数字都可以，6 位以上）
 * 3. 右上「部署」→「新建部署」→ 类型选「Web 应用」：
 *      执行身份：我
 *      谁可以访问：任何人
 *    按「部署」，授权，复制「Web 应用网址」（…/exec 结尾）发给 Claude。
 * 改了代码以后：部署 →「管理部署」→ 编辑（铅笔）→ 版本选「新版本」→ 部署。网址不变。
 */

const TECH_SHEET = '技术进度';
const FIT_SHEET = '体能测试';
const NAME_ROW = 4;          // 两个分页的名字都在第 4 行
const TECH_FIRST_COL = 5;    // 技术进度：E 列开始是队员
const FIT_FIRST_COL = 4;     // 体能测试：D 列开始是队员
const MAX_PEOPLE = 15;
const TECH_VALUES = ['', '会做', '会用', '实战'];
const FIT_VALUES = ['', '达标'];

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function names_() {
  const sh = ss_().getSheetByName(TECH_SHEET);
  return sh.getRange(NAME_ROW, TECH_FIRST_COL, 1, MAX_PEOPLE).getDisplayValues()[0]
    .map(function (s) { return String(s).trim(); });
}

function norm_(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); }

function findPerson_(name) {
  const list = names_();
  const n = norm_(name);
  for (let i = 0; i < list.length; i++) if (list[i] && norm_(list[i]) === n) return { idx: i, name: list[i] };
  return null;
}

function techRows_() {
  const sh = ss_().getSheetByName(TECH_SHEET);
  const last = sh.getLastRow();
  if (last <= NAME_ROW) return { sh: sh, rows: [] };
  const vals = sh.getRange(NAME_ROW + 1, 1, last - NAME_ROW, TECH_FIRST_COL - 1 + MAX_PEOPLE).getDisplayValues();
  const rows = [];
  vals.forEach(function (r, i) {
    if (!r[1]) return;  // 没有编号的行跳过
    rows.push({ row: NAME_ROW + 1 + i, ch: r[0], id: r[1], name: r[2], core: r[3] === '关卡', cells: r.slice(TECH_FIRST_COL - 1) });
  });
  return { sh: sh, rows: rows };
}

function fitRows_() {
  const sh = ss_().getSheetByName(FIT_SHEET);
  const last = sh.getLastRow();
  if (last <= NAME_ROW) return { sh: sh, rows: [] };
  const vals = sh.getRange(NAME_ROW + 1, 1, last - NAME_ROW, FIT_FIRST_COL - 1 + MAX_PEOPLE).getDisplayValues();
  const rows = [];
  vals.forEach(function (r, i) {
    if (!r[0] || !r[1] || r[1] === '晋级') return;  // 空行和最下面的晋级汇总行跳过
    rows.push({ row: NAME_ROW + 1 + i, level: r[0], item: r[1], std: r[2], cells: r.slice(FIT_FIRST_COL - 1) });
  });
  return { sh: sh, rows: rows };
}

function personData_(p) {
  return {
    ok: true,
    name: p.name,
    tech: techRows_().rows.map(function (r) { return { ch: r.ch, id: r.id, name: r.name, core: r.core, v: r.cells[p.idx] || '' }; }),
    fit: fitRows_().rows.map(function (r) { return { level: r.level, item: r.item, std: r.std, v: r.cells[p.idx] || '' }; })
  };
}

// ---- 教练密码：连续输错 10 次，锁 15 分钟 ----
function checkPin_(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pin_fails') || 0);
  if (fails >= 10) return 'locked';
  const real = PropertiesService.getScriptProperties().getProperty('COACH_PIN');
  if (!real) return 'no_pin_set';
  if (String(pin || '') === String(real)) return 'ok';
  cache.put('pin_fails', String(fails + 1), 900);
  return 'bad_pin';
}

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action === 'person') {
      const person = findPerson_(p.name);
      if (!person) return out_({ ok: false, error: 'not_found' });
      return out_(personData_(person));
    }
    if (p.action === 'ping') return out_({ ok: true });
    return out_({ ok: false, error: 'bad_action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const pinState = checkPin_(body.pin);
    if (pinState !== 'ok') return out_({ ok: false, error: pinState });

    if (body.action === 'login') return out_({ ok: true, names: names_().filter(String) });

    lock.waitLock(10000);

    if (body.action === 'add') {
      const name = String(body.name || '').trim();
      if (!name || name.length > 40) return out_({ ok: false, error: 'bad_name' });
      if (findPerson_(name)) return out_({ ok: false, error: 'exists' });
      const list = names_();
      const slot = list.indexOf('');
      if (slot < 0) return out_({ ok: false, error: 'full' });
      ss_().getSheetByName(TECH_SHEET).getRange(NAME_ROW, TECH_FIRST_COL + slot).setValue(name);
      SpreadsheetApp.flush();
      return out_({ ok: true, names: names_().filter(String) });
    }

    if (body.action === 'set') {
      const person = findPerson_(body.name);
      if (!person) return out_({ ok: false, error: 'not_found' });
      const v = String(body.v || '');
      if (body.kind === 'tech') {
        if (TECH_VALUES.indexOf(v) < 0) return out_({ ok: false, error: 'bad_value' });
        const t = techRows_();
        const r = t.rows.filter(function (x) { return x.id === body.id; })[0];
        if (!r) return out_({ ok: false, error: 'no_row' });
        t.sh.getRange(r.row, TECH_FIRST_COL + person.idx).setValue(v);
      } else if (body.kind === 'fit') {
        if (FIT_VALUES.indexOf(v) < 0) return out_({ ok: false, error: 'bad_value' });
        const f = fitRows_();
        const r = f.rows.filter(function (x) { return x.level === body.level && x.item === body.item; })[0];
        if (!r) return out_({ ok: false, error: 'no_row' });
        f.sh.getRange(r.row, FIT_FIRST_COL + person.idx).setValue(v);
      } else {
        return out_({ ok: false, error: 'bad_kind' });
      }
      return out_({ ok: true });
    }

    return out_({ ok: false, error: 'bad_action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
