import crypto from 'crypto'

const MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID
const MERCHANT_SECRET = process.env.PAYHERE_MERCHANT_SECRET

function md5Upper(input) {
  return crypto.createHash('md5').update(input).digest('hex').toUpperCase()
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const { orderId, amount, currency } = req.body || {}

    if (!orderId || !amount || !currency) {
      return res.status(400).json({ error: 'orderId, amount and currency are required' })
    }
    if (!MERCHANT_ID || !MERCHANT_SECRET) {
      return res.status(500).json({ error: 'Server is missing PayHere configuration' })
    }

    // amount must be formatted exactly like "1000.00" to match what PayHere will checksum
    const amountFormatted = Number(amount).toFixed(2)

    const hashedSecret = md5Upper(MERCHANT_SECRET)
    const hash = md5Upper(MERCHANT_ID + orderId + amountFormatted + currency + hashedSecret)

    return res.status(200).json({ hash, amount: amountFormatted })
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate payment hash' })
  }
}
