export const currency = (n: number) =>
  new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 3 }).format(n)

export const formatNumber = (n: number) =>
  new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 3 }).format(n)

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-TN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

export const onlyDateKey = (d: Date | string) => {
  const dt = typeof d === 'string' ? new Date(d) : d
  return dt.toISOString().slice(0,10)
}
