import { NextResponse } from 'next/server';
import { EXPORT_TABLES, getAdminContext, type ExportTable } from '@/utils/admin';

type Row = Record<string, unknown>;

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let s = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Cegah formula injection saat dibuka di Excel/Sheets.
  if (typeof value === 'string' && /^([=+@]|-[^0-9.])/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows: Row[]): string {
  if (rows.length === 0) return '';
  const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  return [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\r\n');
}

const json = (body: unknown, status: number) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(request: Request) {
  const { supabase, user, isAdmin } = await getAdminContext();
  if (!user) return json({ error: 'Belum masuk.' }, 401);
  if (!isAdmin) return json({ error: 'Khusus admin.' }, 403);

  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format') === 'csv' ? 'csv' : 'json';
  const tableParam = searchParams.get('table');

  let tables: readonly ExportTable[] = EXPORT_TABLES;
  if (tableParam) {
    if (!(EXPORT_TABLES as readonly string[]).includes(tableParam)) {
      return json({ error: 'Tabel tidak dikenal.' }, 400);
    }
    tables = [tableParam as ExportTable];
  }

  // RLS membatasi hasil ke data milik user ini. Paginasi agar tidak terpotong 1000 baris.
  const data: Record<string, Row[]> = {};
  for (const table of tables) {
    const rows: Row[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: page, error } = await supabase
        .from(table)
        .select('*')
        .order('id')
        .range(from, from + 999);
      if (error) return json({ error: `Gagal membaca ${table}: ${error.message}` }, 500);
      rows.push(...((page ?? []) as Row[]));
      if (!page || page.length < 1000) break;
    }
    data[table] = rows;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const base = `ut-study-os-${tableParam ?? 'backup'}-${stamp}`;
  const headers = {
    'Cache-Control': 'no-store',
    'Content-Disposition': `attachment; filename="${base}.${format}"`,
  };

  if (format === 'json') {
    const body = JSON.stringify({ app: 'ut-study-os', version: 2, exported_at: new Date().toISOString(), tables: data }, null, 2);
    return new NextResponse(body, { headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
  }

  const sections = tables.map((t) => (tables.length > 1 ? `# ${t}\r\n${toCsv(data[t])}` : toCsv(data[t])));
  return new NextResponse('\uFEFF' + sections.join('\r\n\r\n'), {
    headers: { ...headers, 'Content-Type': 'text/csv; charset=utf-8' },
  });
}
