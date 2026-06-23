import crypto from 'crypto'
import { getApps, initializeApp, cert } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

const MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID
const MERCHANT_SECRET = process.env.PAYHERE_MERCHANT_SECRET

function md5Upper(input) {
  return crypto.createHash('md5').update(input).digest('hex').toUpperCase()
}

function getDb() {
  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Vercel env vars store newlines as literal \n — convert back
        privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
      }),
    })
  }
  return getFirestore()
}

// PayHere sends this as application/x-www-form-urlencoded.
// Vercel's default body parser handles urlencoded automatically into req.body.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method not allowed')
  }

  const {
    merchant_id,
    order_id,
    payment_id,
    payhere_amount,
    payhere_currency,
    status_code,
    md5sig,
    custom_1: userId,
    custom_2: courseId,
  } = req.body || {}

  if (!merchant_id || !order_id || !md5sig) {
    return res.status(400).send('Missing required fields')
  }

  const hashedSecret = md5Upper(MERCHANT_SECRET)
  const localSig = md5Upper(
    merchant_id + order_id + payhere_amount + payhere_currency + status_code + hashedSecret
  )

  // Always 200 back to PayHere once we've processed it, even on failure,
  // so it doesn't endlessly retry — but only act on it if verified.
  if (localSig !== md5sig || merchant_id !== MERCHANT_ID) {
    console.warn('PayHere notify: signature mismatch', { order_id })
    return res.status(200).send('Signature mismatch, ignored')
  }

  try {
    const db = getDb()
    const purchaseRef = db.collection('purchases').doc(order_id)

    if (status_code === '2') {
      await purchaseRef.set(
        {
          status: 'completed',
          paymentId: payment_id || null,
          amount: payhere_amount,
          currency: payhere_currency,
          userId: userId || null,
          courseId: courseId || null,
          completedAt: new Date().toISOString(),
        },
        { merge: true }
      )
    } else {
      await purchaseRef.set({ status: 'failed', statusCode: status_code }, { merge: true })
    }

    return res.status(200).send('OK')
  } catch (err) {
    console.error('PayHere notify error:', err)
    return res.status(500).send('Internal error')
  }
}
