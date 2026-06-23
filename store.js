import {
  collection, doc, getDoc, getDocs, setDoc, addDoc,
  updateDoc, deleteDoc, query, where, orderBy, serverTimestamp
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { db, storage } from './firebase'

/* ---------- Courses ---------- */
// course doc shape: { title, code, description, price, currency, pdfPath, pdfUrl, bannerUrl, published, createdAt }

export async function listCourses() {
  const snap = await getDocs(query(collection(db, 'courses'), orderBy('createdAt', 'desc')))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function getCourse(id) {
  const snap = await getDoc(doc(db, 'courses', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function createCourse(data) {
  return addDoc(collection(db, 'courses'), {
    ...data,
    createdAt: serverTimestamp(),
  })
}

export async function updateCourse(id, data) {
  return updateDoc(doc(db, 'courses', id), data)
}

export async function deleteCourse(id) {
  return deleteDoc(doc(db, 'courses', id))
}

export async function uploadCoursePdf(courseId, file) {
  const path = `course-pdfs/${courseId}/${file.name}`
  const fileRef = ref(storage, path)
  await uploadBytes(fileRef, file)
  const url = await getDownloadURL(fileRef)
  return { path, url }
}

export async function uploadCourseBanner(courseId, file) {
  const path = `course-banners/${courseId}/${file.name}`
  const fileRef = ref(storage, path)
  await uploadBytes(fileRef, file)
  const url = await getDownloadURL(fileRef)
  return { path, url }
}

export async function deleteStorageFile(path) {
  if (!path) return
  try {
    await deleteObject(ref(storage, path))
  } catch (e) {
    // ignore if already gone
  }
}

/* ---------- Site banner (homepage hero) ---------- */

export async function getSiteBanner() {
  const snap = await getDoc(doc(db, 'settings', 'banner'))
  return snap.exists() ? snap.data() : null
}

export async function setSiteBanner(data) {
  return setDoc(doc(db, 'settings', 'banner'), data, { merge: true })
}

/* ---------- Purchases ---------- */
// purchase doc shape: { userId, userEmail, courseId, orderId, amount, currency, status, createdAt }

export async function createPendingPurchase({ userId, userEmail, courseId, orderId, amount, currency }) {
  const ref = doc(db, 'purchases', orderId)
  await setDoc(ref, {
    userId, userEmail, courseId, orderId, amount, currency,
    status: 'pending',
    createdAt: serverTimestamp(),
  })
  return orderId
}

export async function getUserPurchases(userId) {
  const snap = await getDocs(query(
    collection(db, 'purchases'),
    where('userId', '==', userId),
    where('status', '==', 'completed')
  ))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function getPurchaseByOrderId(orderId) {
  const snap = await getDoc(doc(db, 'purchases', orderId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}
