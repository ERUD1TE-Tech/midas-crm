export function quoteTotal(quote) {
  const subtotal = (quote.lines || []).reduce((sum, line) => sum + Number(line.qty || 0) * Number(line.unit || 0), 0);
  const vat = quote.vat ? subtotal * 0.15 : 0;
  return { sub: subtotal, vat, total: subtotal + vat };
}
