export function inrFromPaise(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value / 100);
}
export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}
