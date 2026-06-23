// Talks to our one Vercel serverless function to get a server-generated hash,
// then opens the PayHere popup. Never holds the merchant secret in the browser.

const SANDBOX = import.meta.env.VITE_PAYHERE_SANDBOX === 'true'
const MERCHANT_ID = import.meta.env.VITE_PAYHERE_MERCHANT_ID

export async function startCoursePayment({ course, orderId, user, onCompleted, onDismissed, onError }) {
  if (!window.payhere) {
    onError?.('Payment library failed to load. Check your connection and try again.')
    return
  }

  const amount = Number(course.price).toFixed(2)

  let hashRes
  try {
    const resp = await fetch('/api/payhere-hash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, amount, currency: course.currency || 'LKR' }),
    })
    if (!resp.ok) throw new Error('Could not prepare payment. Please try again.')
    hashRes = await resp.json()
  } catch (e) {
    onError?.(e.message || 'Could not prepare payment.')
    return
  }

  const [firstName, ...rest] = (user.displayName || user.email || 'Student').split(' ')

  const payment = {
    sandbox: SANDBOX,
    merchant_id: MERCHANT_ID,
    return_url: undefined,
    cancel_url: undefined,
    notify_url: `${window.location.origin}/api/payhere-notify`,
    order_id: orderId,
    items: course.title,
    amount,
    currency: course.currency || 'LKR',
    hash: hashRes.hash,
    first_name: firstName || 'Student',
    last_name: rest.join(' ') || '-',
    email: user.email,
    phone: '0000000000',
    address: '-',
    city: '-',
    country: 'Sri Lanka',
    custom_1: user.uid,
    custom_2: course.id,
  }

  window.payhere.onCompleted = (id) => onCompleted?.(id)
  window.payhere.onDismissed = () => onDismissed?.()
  window.payhere.onError = (err) => onError?.(err)

  window.payhere.startPayment(payment)
}
