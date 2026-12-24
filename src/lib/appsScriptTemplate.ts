export function generateAppsScriptCode(syncKey: string): string {
  const safeKey = syncKey.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `// 2027 Vision — Two-Way Google Sheets Sync Bridge (No Google Login Needed in APK)
// Owner: Arifa Batool | Deploy as Web App -> Execute as: Me | Access: Anyone
// Paste this entire script into your Google Sheet: Extensions -> Apps Script

const SYNC_SECRET = '${safeKey}';

const TAB_DEFS = {
  Goals: ['id','title','description','area','year','quarter','priority','status','progress','targetDate','tasksDone','tasksTotal','isTodayFocus','updatedAt','deleted','version'],
  Areas: ['id','name','icon','priority','targetSummary','color','updatedAt','deleted'],
  Reviews: ['id','year','quarter','wins','challenges','lessons','nextFocus','rating','updatedAt','deleted'],
  Config: ['key','value','updatedAt']
};

function ensureTabs(ss) {
  Object.keys(TAB_DEFS).forEach(function(name) {
    var sheet = ss.getSheetByName(name);
    var headers = TAB_DEFS[name];
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, headers.length)
        .setBackground('#0f1424')
        .setFontColor('#f1f5f9')
        .setFontWeight('bold');
    } else if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
  });
}

function readTabRows(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = TAB_DEFS[name].length;
  if (lastRow < 1) return [];
  return sheet.getRange(1, 1, lastRow, Math.max(sheet.getLastColumn(), lastCol)).getDisplayValues();
}

function writeTabRows(ss, name, rows) {
  var sheet = ss.getSheetByName(name);
  var headers = TAB_DEFS[name];
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  sheet.clearContents();
  var payload = [headers];
  if (Array.isArray(rows)) {
    for (var i = 0; i < rows.length; i++) {
      payload.push(rows[i]);
    }
  }
  sheet.getRange(1, 1, payload.length, headers.length).setValues(payload);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, headers.length)
    .setBackground('#0f1424')
    .setFontColor('#f1f5f9')
    .setFontWeight('bold');
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function checkSecret(provided) {
  if (!SYNC_SECRET) return true;
  return String(provided || '') === SYNC_SECRET;
}

function doGet(e) {
  var secret = (e && e.parameter && e.parameter.secret) ? e.parameter.secret : '';
  if (!checkSecret(secret)) {
    return jsonOut({ ok: false, error: 'Unauthorized: wrong sync key.' });
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureTabs(ss);
  return jsonOut({
    ok: true,
    title: ss.getName(),
    url: ss.getUrl(),
    id: ss.getId()
  });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    if (!checkSecret(body.secret)) {
      return jsonOut({ ok: false, error: 'Unauthorized: sync key does not match Apps Script.' });
    }
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureTabs(ss);

    if (body.action === 'pull') {
      return jsonOut({
        ok: true,
        title: ss.getName(),
        url: ss.getUrl(),
        id: ss.getId(),
        goalsRows: readTabRows(ss, 'Goals'),
        areasRows: readTabRows(ss, 'Areas'),
        reviewsRows: readTabRows(ss, 'Reviews'),
        configRows: readTabRows(ss, 'Config')
      });
    }

    if (body.action === 'push') {
      if (body.goalsRows) writeTabRows(ss, 'Goals', body.goalsRows);
      if (body.areasRows) writeTabRows(ss, 'Areas', body.areasRows);
      if (body.reviewsRows) writeTabRows(ss, 'Reviews', body.reviewsRows);
      if (body.configRows) writeTabRows(ss, 'Config', body.configRows);
      return jsonOut({
        ok: true,
        title: ss.getName(),
        url: ss.getUrl(),
        id: ss.getId()
      });
    }

    return jsonOut({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}`;
}

export const APPS_SCRIPT_STORAGE_KEY = 'vision2027_apps_script_bridge';

export interface AppsScriptBridgeConfig {
  webAppUrl: string;
  syncKey: string;
  ownerName: string;
}

export function getSavedAppsScriptBridge(): AppsScriptBridgeConfig | null {
  try {
    const raw = localStorage.getItem(APPS_SCRIPT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppsScriptBridgeConfig>;
    if (!parsed.webAppUrl || !parsed.webAppUrl.startsWith('https://')) return null;
    return {
      webAppUrl: parsed.webAppUrl.trim(),
      syncKey: typeof parsed.syncKey === 'string' ? parsed.syncKey : '',
      ownerName: typeof parsed.ownerName === 'string' && parsed.ownerName.trim()
        ? parsed.ownerName.trim()
        : 'Arifa Batool',
    };
  } catch {
    return null;
  }
}

export function saveAppsScriptBridge(cfg: AppsScriptBridgeConfig | null): void {
  if (!cfg) {
    localStorage.removeItem(APPS_SCRIPT_STORAGE_KEY);
  } else {
    localStorage.setItem(APPS_SCRIPT_STORAGE_KEY, JSON.stringify(cfg));
  }
}

export function generateRandomSyncKey(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
