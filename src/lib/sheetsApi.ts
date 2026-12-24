import type {
  AreaIconKey,
  ConfigRecord,
  ConnectedSpreadsheet,
  FocusAreaRecord,
  GoalRecord,
  GoalStatus,
  Priority,
  Quarter,
  QuarterReviewRecord,
  SyncConflict,
  VisionDataset,
} from '../types';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_BASE = 'https://www.googleapis.com/drive/v3/files';

export const TAB_GOALS = 'Goals';
export const TAB_AREAS = 'Areas';
export const TAB_REVIEWS = 'Reviews';
export const TAB_CONFIG = 'Config';

export const GOALS_HEADERS = [
  'id',
  'title',
  'description',
  'area',
  'year',
  'quarter',
  'priority',
  'status',
  'progress',
  'targetDate',
  'tasksDone',
  'tasksTotal',
  'isTodayFocus',
  'updatedAt',
  'deleted',
  'version',
];

export const AREAS_HEADERS = [
  'id',
  'name',
  'icon',
  'priority',
  'targetSummary',
  'color',
  'updatedAt',
  'deleted',
];

export const REVIEWS_HEADERS = [
  'id',
  'year',
  'quarter',
  'wins',
  'challenges',
  'lessons',
  'nextFocus',
  'rating',
  'updatedAt',
  'deleted',
];

export const CONFIG_HEADERS = ['key', 'value', 'updatedAt'];

export class AuthExpiredError extends Error {
  constructor(message = 'Google session expired. Please sign in again.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createRecordId(prefix: string): string {
  return generateId(prefix);
}

async function apiFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new AuthExpiredError();
  }

  if (!res.ok) {
    let detail = `Google API error (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error?.message) {
        detail = body.error.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new SheetsApiError(detail, res.status);
  }

  return res.json() as Promise<T>;
}

export function parseSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export function buildSpreadsheetUrl(spreadsheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
}

export async function findExistingVisionSheets(
  token: string
): Promise<ConnectedSpreadsheet[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime)');
  const data = await apiFetch<{
    files?: { id: string; name: string; modifiedTime?: string }[];
  }>(`${DRIVE_BASE}?q=${q}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=20`, token);

  return (data.files ?? []).map((f) => ({
    id: f.id,
    title: f.name,
    url: buildSpreadsheetUrl(f.id),
  }));
}

export async function getSpreadsheetInfo(
  token: string,
  spreadsheetId: string
): Promise<ConnectedSpreadsheet & { sheetTitles: string[] }> {
  const data = await apiFetch<{
    spreadsheetId: string;
    properties: { title: string };
    sheets?: { properties: { title: string; sheetId: number } }[];
  }>(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,properties.title,sheets.properties(title,sheetId)`,
    token
  );
  return {
    id: data.spreadsheetId,
    title: data.properties?.title || '2027 Vision Sheet',
    url: buildSpreadsheetUrl(data.spreadsheetId),
    sheetTitles: (data.sheets ?? []).map((s) => s.properties.title),
  };
}

export async function createVisionSpreadsheet(
  token: string,
  title: string,
  initialAreas: FocusAreaRecord[] = [],
  defaultYear = 2027
): Promise<ConnectedSpreadsheet> {
  const created = await apiFetch<{
    spreadsheetId: string;
    properties: { title: string };
    sheets?: { properties: { sheetId: number; title: string } }[];
  }>(SHEETS_BASE, token, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: title.trim() || '2027 Vision Tracker' },
      sheets: [
        { properties: { title: TAB_GOALS, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_AREAS, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_REVIEWS, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_CONFIG, gridProperties: { frozenRowCount: 1 } } },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId;
  const now = new Date().toISOString();

  // Populate clean header rows (and user-selected initial focus area names if chosen)
  const valueData = [
    { range: `${TAB_GOALS}!A1:P1`, values: [GOALS_HEADERS] },
    {
      range: `${TAB_AREAS}!A1:H${1 + initialAreas.length}`,
      values: [AREAS_HEADERS, ...initialAreas.map(areaToRow)],
    },
    { range: `${TAB_REVIEWS}!A1:J1`, values: [REVIEWS_HEADERS] },
    {
      range: `${TAB_CONFIG}!A1:C2`,
      values: [CONFIG_HEADERS, ['defaultYear', String(defaultYear), now]],
    },
  ];

  await apiFetch(`${SHEETS_BASE}/${spreadsheetId}/values:batchUpdate`, token, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: valueData,
    }),
  });

  // Format header rows cleanly with obsidian navy header background & bold white text
  const formatRequests = (created.sheets ?? []).map((sheet) => ({
    repeatCell: {
      range: {
        sheetId: sheet.properties.sheetId,
        startRowIndex: 0,
        endRowIndex: 1,
      },
      cell: {
        userEnteredFormat: {
          backgroundColor: { red: 0.06, green: 0.08, blue: 0.14 },
          textFormat: {
            foregroundColor: { red: 0.94, green: 0.96, blue: 0.99 },
            bold: true,
          },
        },
      },
      fields: 'userEnteredFormat(backgroundColor,textFormat)',
    },
  }));

  if (formatRequests.length > 0) {
    await apiFetch(`${SHEETS_BASE}/${spreadsheetId}:batchUpdate`, token, {
      method: 'POST',
      body: JSON.stringify({ requests: formatRequests }),
    }).catch(() => {
      // Non-fatal cosmetic formatting
    });
  }

  return {
    id: spreadsheetId,
    title: created.properties?.title || title,
    url: buildSpreadsheetUrl(spreadsheetId),
  };
}

export async function ensureVisionTabs(
  token: string,
  spreadsheetId: string
): Promise<ConnectedSpreadsheet> {
  const info = await getSpreadsheetInfo(token, spreadsheetId);
  const requiredTabs: { title: string; headers: string[] }[] = [
    { title: TAB_GOALS, headers: GOALS_HEADERS },
    { title: TAB_AREAS, headers: AREAS_HEADERS },
    { title: TAB_REVIEWS, headers: REVIEWS_HEADERS },
    { title: TAB_CONFIG, headers: CONFIG_HEADERS },
  ];

  const missingTabs = requiredTabs.filter((t) => !info.sheetTitles.includes(t.title));
  if (missingTabs.length > 0) {
    await apiFetch(`${SHEETS_BASE}/${spreadsheetId}:batchUpdate`, token, {
      method: 'POST',
      body: JSON.stringify({
        requests: missingTabs.map((tab) => ({
          addSheet: {
            properties: {
              title: tab.title,
              gridProperties: { frozenRowCount: 1 },
            },
          },
        })),
      }),
    });

    await apiFetch(`${SHEETS_BASE}/${spreadsheetId}/values:batchUpdate`, token, {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: missingTabs.map((tab) => ({
          range: `${tab.title}!A1`,
          values: [tab.headers],
        })),
      }),
    });
  }

  return {
    id: info.id,
    title: info.title,
    url: info.url,
  };
}

function normalizeBool(v: unknown): boolean {
  const s = String(v ?? '').trim().toLowerCase();
  return s === 'true' || s === 'yes' || s === '1';
}

function normalizeQuarter(v: unknown): Quarter {
  const s = String(v ?? '').trim().toUpperCase();
  if (s === 'Q1' || s === 'Q2' || s === 'Q3' || s === 'Q4') return s;
  if (s.includes('2')) return 'Q2';
  if (s.includes('3')) return 'Q3';
  if (s.includes('4')) return 'Q4';
  return 'Q1';
}

function normalizePriority(v: unknown): Priority {
  const s = String(v ?? '').trim().toUpperCase();
  if (s === 'HIGH' || s === 'MEDIUM' || s === 'LOW') return s;
  return 'MEDIUM';
}

function normalizeStatus(v: unknown, progress: number): GoalStatus {
  const s = String(v ?? '').trim().toLowerCase();
  if (s === 'completed' || s === 'done' || progress >= 100) return 'Completed';
  if (s === 'at risk' || s === 'behind' || s === 'neglected') return 'At Risk';
  if (s === 'in progress' || s === 'working') return 'In Progress';
  if (s === 'active') return 'Active';
  if (s === 'not started' || s === 'pending' || s === '') return progress > 0 ? 'In Progress' : 'Not Started';
  return 'Active';
}

function normalizeIcon(v: unknown): AreaIconKey {
  const valid: AreaIconKey[] = [
    'cpu',
    'briefcase',
    'wrench',
    'heart',
    'book',
    'wallet',
    'compass',
    'sparkles',
    'shield',
    'target',
  ];
  const s = String(v ?? '').trim().toLowerCase() as AreaIconKey;
  return valid.includes(s) ? s : 'target';
}

function clamp(n: number, min: number, max: number): number {
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function buildHeaderIndex(headerRow: unknown[] | undefined): Map<string, number> {
  const map = new Map<string, number>();
  (headerRow ?? []).forEach((col, i) => {
    const key = String(col ?? '').trim().toLowerCase();
    if (key) map.set(key, i);
  });
  return map;
}

function cell(row: unknown[], map: Map<string, number>, key: string, fallbackIndex: number): string {
  const idx = map.get(key.toLowerCase()) ?? fallbackIndex;
  return String(row[idx] ?? '').trim();
}

export function goalToRow(g: GoalRecord): (string | number | boolean)[] {
  return [
    g.id,
    g.title,
    g.description,
    g.area,
    g.year,
    g.quarter,
    g.priority,
    g.status,
    g.progress,
    g.targetDate,
    g.tasksDone,
    g.tasksTotal,
    g.isTodayFocus ? 'TRUE' : 'FALSE',
    g.updatedAt,
    g.deleted ? 'TRUE' : 'FALSE',
    g.version,
  ];
}

export function areaToRow(a: FocusAreaRecord): (string | number | boolean)[] {
  return [
    a.id,
    a.name,
    a.icon,
    a.priority,
    a.targetSummary,
    a.color,
    a.updatedAt,
    a.deleted ? 'TRUE' : 'FALSE',
  ];
}

export function reviewToRow(r: QuarterReviewRecord): (string | number | boolean)[] {
  return [
    r.id,
    r.year,
    r.quarter,
    r.wins,
    r.challenges,
    r.lessons,
    r.nextFocus,
    r.rating,
    r.updatedAt,
    r.deleted ? 'TRUE' : 'FALSE',
  ];
}

export function configToRow(c: ConfigRecord): string[] {
  return [c.key, c.value, c.updatedAt];
}

function deduplicateById<T extends { id: string; updatedAt: string; version?: number }>(
  items: T[]
): { items: T[]; duplicatesRemoved: number } {
  const map = new Map<string, T>();
  let duplicatesRemoved = 0;

  for (const item of items) {
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
      continue;
    }
    duplicatesRemoved += 1;
    const tExisting = Date.parse(existing.updatedAt) || 0;
    const tNew = Date.parse(item.updatedAt) || 0;
    if (tNew > tExisting) {
      map.set(item.id, item);
    } else if (tNew === tExisting && (item.version ?? 0) >= (existing.version ?? 0)) {
      map.set(item.id, item);
    }
  }

  return { items: Array.from(map.values()), duplicatesRemoved };
}

export interface SheetPullResult {
  dataset: VisionDataset;
  duplicatesRemoved: number;
  rowsMissingIds: number;
  needsWriteBackIds: boolean;
}

export async function pullSheetSnapshot(
  token: string,
  spreadsheetId: string
): Promise<SheetPullResult> {
  const ranges = [
    `${TAB_GOALS}!A1:P1000`,
    `${TAB_AREAS}!A1:H200`,
    `${TAB_REVIEWS}!A1:J200`,
    `${TAB_CONFIG}!A1:C200`,
  ]
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&');

  const res = await apiFetch<{
    valueRanges?: { range: string; values?: unknown[][] }[];
  }>(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${ranges}`, token);

  const vrs = res.valueRanges ?? [];
  return parseRawTabArrays(
    vrs[0]?.values ?? [],
    vrs[1]?.values ?? [],
    vrs[2]?.values ?? [],
    vrs[3]?.values ?? []
  );
}

export function parseRawTabArrays(
  goalRows: unknown[][],
  areaRows: unknown[][],
  reviewRows: unknown[][],
  configRows: unknown[][]
): SheetPullResult {
  const now = new Date().toISOString();
  let rowsMissingIds = 0;

  // Parse Goals
  const goalHeaderMap = buildHeaderIndex(goalRows[0]);
  const rawGoals: GoalRecord[] = [];
  for (let i = 1; i < goalRows.length; i++) {
    const row = goalRows[i];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;
    const title = cell(row, goalHeaderMap, 'title', 1);
    let id = cell(row, goalHeaderMap, 'id', 0);
    if (!title && !id) continue;
    if (!id) {
      id = generateId('goal');
      rowsMissingIds += 1;
    }
    const progressRaw = Number(cell(row, goalHeaderMap, 'progress', 8));
    const progress = clamp(Number.isFinite(progressRaw) ? Math.round(progressRaw) : 0, 0, 100);
    const yearRaw = Number(cell(row, goalHeaderMap, 'year', 4));
    const versionRaw = Number(cell(row, goalHeaderMap, 'version', 15));
    const tasksDoneRaw = Number(cell(row, goalHeaderMap, 'tasksDone', 10));
    const tasksTotalRaw = Number(cell(row, goalHeaderMap, 'tasksTotal', 11));
    const updatedAt = cell(row, goalHeaderMap, 'updatedAt', 13) || now;

    rawGoals.push({
      id,
      title: title || 'Untitled Goal',
      description: cell(row, goalHeaderMap, 'description', 2),
      area: cell(row, goalHeaderMap, 'area', 3) || 'General',
      year: Number.isFinite(yearRaw) && yearRaw >= 2020 && yearRaw <= 2040 ? yearRaw : 2027,
      quarter: normalizeQuarter(cell(row, goalHeaderMap, 'quarter', 5)),
      priority: normalizePriority(cell(row, goalHeaderMap, 'priority', 6)),
      status: normalizeStatus(cell(row, goalHeaderMap, 'status', 7), progress),
      progress,
      targetDate: cell(row, goalHeaderMap, 'targetDate', 9),
      tasksDone: Math.max(0, Number.isFinite(tasksDoneRaw) ? Math.round(tasksDoneRaw) : 0),
      tasksTotal: Math.max(0, Number.isFinite(tasksTotalRaw) ? Math.round(tasksTotalRaw) : 0),
      isTodayFocus: normalizeBool(cell(row, goalHeaderMap, 'isTodayFocus', 12)),
      updatedAt,
      deleted: normalizeBool(cell(row, goalHeaderMap, 'deleted', 14)),
      version: Number.isFinite(versionRaw) && versionRaw > 0 ? Math.round(versionRaw) : 1,
    });
  }

  // Parse Areas
  const areaHeaderMap = buildHeaderIndex(areaRows[0]);
  const rawAreas: FocusAreaRecord[] = [];
  for (let i = 1; i < areaRows.length; i++) {
    const row = areaRows[i];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;
    const name = cell(row, areaHeaderMap, 'name', 1);
    let id = cell(row, areaHeaderMap, 'id', 0);
    if (!name && !id) continue;
    if (!id) {
      id = generateId('area');
      rowsMissingIds += 1;
    }
    rawAreas.push({
      id,
      name: name || 'General',
      icon: normalizeIcon(cell(row, areaHeaderMap, 'icon', 2)),
      priority: normalizePriority(cell(row, areaHeaderMap, 'priority', 3)),
      targetSummary: cell(row, areaHeaderMap, 'targetSummary', 4),
      color: cell(row, areaHeaderMap, 'color', 5) || '#8b5cf6',
      updatedAt: cell(row, areaHeaderMap, 'updatedAt', 6) || now,
      deleted: normalizeBool(cell(row, areaHeaderMap, 'deleted', 7)),
    });
  }

  // Parse Reviews
  const reviewHeaderMap = buildHeaderIndex(reviewRows[0]);
  const rawReviews: QuarterReviewRecord[] = [];
  for (let i = 1; i < reviewRows.length; i++) {
    const row = reviewRows[i];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;
    let id = cell(row, reviewHeaderMap, 'id', 0);
    const wins = cell(row, reviewHeaderMap, 'wins', 3);
    const challenges = cell(row, reviewHeaderMap, 'challenges', 4);
    const lessons = cell(row, reviewHeaderMap, 'lessons', 5);
    const nextFocus = cell(row, reviewHeaderMap, 'nextFocus', 6);
    if (!id && !wins && !challenges && !lessons && !nextFocus) continue;
    if (!id) {
      id = generateId('rev');
      rowsMissingIds += 1;
    }
    const yearRaw = Number(cell(row, reviewHeaderMap, 'year', 1));
    const ratingRaw = Number(cell(row, reviewHeaderMap, 'rating', 7));
    rawReviews.push({
      id,
      year: Number.isFinite(yearRaw) && yearRaw >= 2020 ? yearRaw : 2027,
      quarter: normalizeQuarter(cell(row, reviewHeaderMap, 'quarter', 2)),
      wins,
      challenges,
      lessons,
      nextFocus,
      rating: clamp(Number.isFinite(ratingRaw) && ratingRaw > 0 ? Math.round(ratingRaw) : 3, 1, 5),
      updatedAt: cell(row, reviewHeaderMap, 'updatedAt', 8) || now,
      deleted: normalizeBool(cell(row, reviewHeaderMap, 'deleted', 9)),
    });
  }

  // Parse Config
  const configMap = new Map<string, ConfigRecord>();
  for (let i = 1; i < configRows.length; i++) {
    const row = configRows[i];
    if (!row) continue;
    const key = String(row[0] ?? '').trim();
    if (!key) continue;
    configMap.set(key, {
      key,
      value: String(row[1] ?? '').trim(),
      updatedAt: String(row[2] ?? '').trim() || now,
    });
  }

  const dedupGoals = deduplicateById(rawGoals);
  const dedupAreas = deduplicateById(rawAreas);
  const dedupReviews = deduplicateById(rawReviews);
  const duplicatesRemoved =
    dedupGoals.duplicatesRemoved +
    dedupAreas.duplicatesRemoved +
    dedupReviews.duplicatesRemoved;

  return {
    dataset: {
      goals: dedupGoals.items,
      areas: dedupAreas.items,
      reviews: dedupReviews.items,
      config: Array.from(configMap.values()),
    },
    duplicatesRemoved,
    rowsMissingIds,
    needsWriteBackIds: rowsMissingIds > 0 || duplicatesRemoved > 0,
  };
}

export async function pullViaAppsScript(
  webAppUrl: string,
  syncKey: string
): Promise<SheetPullResult & { spreadsheet: ConnectedSpreadsheet }> {
  const res = await fetch(webAppUrl, {
    method: 'POST',
    // text/plain avoids CORS preflight blocking against Google Apps Script Web Apps
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'pull', secret: syncKey }),
  });

  if (!res.ok) {
    throw new SheetsApiError(`Apps Script request failed (${res.status})`, res.status);
  }

  const body = (await res.json()) as {
    ok?: boolean;
    error?: string;
    id?: string;
    title?: string;
    url?: string;
    goalsRows?: unknown[][];
    areasRows?: unknown[][];
    reviewsRows?: unknown[][];
    configRows?: unknown[][];
  };

  if (!body.ok) {
    throw new Error(body.error || 'Apps Script rejected the request.');
  }

  const parsed = parseRawTabArrays(
    body.goalsRows ?? [],
    body.areasRows ?? [],
    body.reviewsRows ?? [],
    body.configRows ?? []
  );

  return {
    ...parsed,
    spreadsheet: {
      id: body.id || 'apps-script-sheet',
      title: body.title || '2027 Vision Sheet',
      url: body.url || webAppUrl,
    },
  };
}

export async function pushViaAppsScript(
  webAppUrl: string,
  syncKey: string,
  dataset: VisionDataset
): Promise<ConnectedSpreadsheet> {
  const activeGoals = dataset.goals.filter((g) => !g.deleted);
  const activeAreas = dataset.areas.filter((a) => !a.deleted);
  const activeReviews = dataset.reviews.filter((r) => !r.deleted);

  const res = await fetch(webAppUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'push',
      secret: syncKey,
      goalsRows: activeGoals.map(goalToRow),
      areasRows: activeAreas.map(areaToRow),
      reviewsRows: activeReviews.map(reviewToRow),
      configRows: dataset.config.map(configToRow),
    }),
  });

  if (!res.ok) {
    throw new SheetsApiError(`Apps Script save failed (${res.status})`, res.status);
  }

  const body = (await res.json()) as {
    ok?: boolean;
    error?: string;
    id?: string;
    title?: string;
    url?: string;
  };

  if (!body.ok) {
    throw new Error(body.error || 'Apps Script rejected the save request.');
  }

  return {
    id: body.id || 'apps-script-sheet',
    title: body.title || '2027 Vision Sheet',
    url: body.url || webAppUrl,
  };
}

export async function writeDatasetToSheet(
  token: string,
  spreadsheetId: string,
  dataset: VisionDataset
): Promise<void> {
  // Keep only non-deleted active rows cleanly sorted so the Google Sheet stays clean and readable!
  const activeGoals = dataset.goals.filter((g) => !g.deleted);
  const activeAreas = dataset.areas.filter((a) => !a.deleted);
  const activeReviews = dataset.reviews.filter((r) => !r.deleted);

  // Clear existing ranges first so deleted rows disappear cleanly from Sheets
  await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchClear`, token, {
    method: 'POST',
    body: JSON.stringify({
      ranges: [
        `${TAB_GOALS}!A2:P1000`,
        `${TAB_AREAS}!A2:H200`,
        `${TAB_REVIEWS}!A2:J200`,
        `${TAB_CONFIG}!A2:C200`,
      ],
    }),
  });

  const data = [
    {
      range: `${TAB_GOALS}!A1`,
      values: [GOALS_HEADERS, ...activeGoals.map(goalToRow)],
    },
    {
      range: `${TAB_AREAS}!A1`,
      values: [AREAS_HEADERS, ...activeAreas.map(areaToRow)],
    },
    {
      range: `${TAB_REVIEWS}!A1`,
      values: [REVIEWS_HEADERS, ...activeReviews.map(reviewToRow)],
    },
    {
      range: `${TAB_CONFIG}!A1`,
      values: [CONFIG_HEADERS, ...dataset.config.map(configToRow)],
    },
  ];

  await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`, token, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data,
    }),
  });
}

function recordChanged<T extends { updatedAt: string }>(a: T | undefined, b: T | undefined): boolean {
  if (!a && !b) return false;
  if (!a || !b) return true;
  return JSON.stringify(a) !== JSON.stringify(b);
}

function mergeCollection<
  T extends GoalRecord | FocusAreaRecord | QuarterReviewRecord,
>(
  entityType: 'goal' | 'area' | 'review',
  getLabel: (item: T) => string,
  base: T[],
  local: T[],
  remote: T[]
): {
  merged: T[];
  conflicts: SyncConflict[];
  needsPush: boolean;
  importedFromRemote: number;
} {
  const baseMap = new Map(base.map((x) => [x.id, x]));
  const localMap = new Map(local.map((x) => [x.id, x]));
  const remoteMap = new Map(remote.map((x) => [x.id, x]));
  const allIds = new Set([...baseMap.keys(), ...localMap.keys(), ...remoteMap.keys()]);

  const merged: T[] = [];
  const conflicts: SyncConflict[] = [];
  let needsPush = false;
  let importedFromRemote = 0;

  for (const id of allIds) {
    const b = baseMap.get(id);
    const l = localMap.get(id);
    const r = remoteMap.get(id);

    // Deleted directly inside Google Sheets (existed in base, gone from remote)
    if (b && !r && l && !l.deleted) {
      const localEdited = recordChanged(b, l);
      if (localEdited) {
        // Modified locally while deleted in Sheet -> push local? Surface as safe keep-local or conflict
        merged.push(l);
        needsPush = true;
      }
      continue;
    }

    // Deleted locally inside app
    if (l?.deleted) {
      needsPush = true;
      continue;
    }

    // Added in Sheet only
    if (!b && !l && r && !r.deleted) {
      merged.push(r);
      importedFromRemote += 1;
      continue;
    }

    // Added in App only
    if (!b && l && !r) {
      merged.push(l);
      needsPush = true;
      continue;
    }

    if (l && r) {
      const localChanged = b ? recordChanged(b, l) : true;
      const remoteChanged = b ? recordChanged(b, r) : true;

      if (!localChanged && !remoteChanged) {
        merged.push(r);
      } else if (localChanged && !remoteChanged) {
        merged.push(l);
        needsPush = true;
      } else if (!localChanged && remoteChanged) {
        merged.push(r);
        importedFromRemote += 1;
      } else if (JSON.stringify(l) === JSON.stringify(r)) {
        merged.push(r);
      } else {
        // True simultaneous edit conflict! Surface to user while temporarily keeping latest timestamp
        const lt = Date.parse(l.updatedAt) || 0;
        const rt = Date.parse(r.updatedAt) || 0;
        merged.push(lt >= rt ? l : r);
        conflicts.push({
          id: `${entityType}:${id}`,
          entityType,
          label: getLabel(l),
          localRecord: l,
          remoteRecord: r,
          detectedAt: new Date().toISOString(),
        });
      }
    } else if (r && !r.deleted) {
      merged.push(r);
    } else if (l && !l.deleted && !b) {
      merged.push(l);
      needsPush = true;
    }
  }

  return { merged, conflicts, needsPush, importedFromRemote };
}

export function reconcileDatasets(
  base: VisionDataset | null,
  local: VisionDataset,
  remote: VisionDataset
): {
  merged: VisionDataset;
  conflicts: SyncConflict[];
  needsPush: boolean;
  importedFromRemote: number;
} {
  // First sync: Sheet is the authoritative source of truth
  if (!base) {
    return {
      merged: remote,
      conflicts: [],
      needsPush: false,
      importedFromRemote:
        remote.goals.length + remote.areas.length + remote.reviews.length,
    };
  }

  const g = mergeCollection<GoalRecord>(
    'goal',
    (x) => x.title,
    base.goals,
    local.goals,
    remote.goals
  );
  const a = mergeCollection<FocusAreaRecord>(
    'area',
    (x) => x.name,
    base.areas,
    local.areas,
    remote.areas
  );
  const r = mergeCollection<QuarterReviewRecord>(
    'review',
    (x) => `${x.year} ${x.quarter} Review`,
    base.reviews,
    local.reviews,
    remote.reviews
  );

  // Merge config records by latest updatedAt
  const cfgMap = new Map<string, ConfigRecord>();
  let cfgNeedsPush = false;
  const remoteCfgKeys = new Set(remote.config.map((c) => c.key));
  for (const rc of remote.config) cfgMap.set(rc.key, rc);
  for (const lc of local.config) {
    const existing = cfgMap.get(lc.key);
    if (!existing || (Date.parse(lc.updatedAt) || 0) > (Date.parse(existing.updatedAt) || 0)) {
      if (JSON.stringify(lc) !== JSON.stringify(existing)) {
        cfgMap.set(lc.key, lc);
        cfgNeedsPush = true;
      }
    }
    if (!remoteCfgKeys.has(lc.key)) cfgNeedsPush = true;
  }

  return {
    merged: {
      goals: g.merged,
      areas: a.merged,
      reviews: r.merged,
      config: Array.from(cfgMap.values()),
    },
    conflicts: [...g.conflicts, ...a.conflicts, ...r.conflicts],
    needsPush: g.needsPush || a.needsPush || r.needsPush || cfgNeedsPush,
    importedFromRemote: g.importedFromRemote + a.importedFromRemote + r.importedFromRemote,
  };
}
