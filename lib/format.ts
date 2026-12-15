const idr = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatRupiah(n: number): string {
  return idr.format(Number.isFinite(n) ? n : 0);
}
