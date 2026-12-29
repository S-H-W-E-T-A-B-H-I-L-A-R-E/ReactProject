// All amounts are stored as whole minor units (paise, cents) so that
// adding and splitting never picks up floating point errors.

export const CURRENCIES = {
  INR: { label: 'Indian rupee (₹)', symbol: '₹', locale: 'en-IN' },
  USD: { label: 'US dollar ($)', symbol: '$', locale: 'en-US' },
  EUR: { label: 'Euro (€)', symbol: '€', locale: 'en-IE' },
  GBP: { label: 'British pound (£)', symbol: '£', locale: 'en-GB' },
}

/** Parses "1,250.50" to 125050. Returns null when the text is not a valid amount. */
export function parseAmount(text) {
  const clean = String(text).replace(/[,\s]/g, '')
  if (!/^(\d{1,9}(\.\d{0,2})?|\.\d{1,2})$/.test(clean)) return null
  const [whole, fraction = ''] = clean.split('.')
  return Number(whole || 0) * 100 + Number(fraction.padEnd(2, '0'))
}

export function formatMoney(minor, currency = 'INR') {
  return new Intl.NumberFormat(CURRENCIES[currency].locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(minor / 100)
}

/** 125050 to "1250.50", for prefilling text inputs. */
export function toInput(minor) {
  return minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2)
}
