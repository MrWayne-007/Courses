import { useEffect, useState } from 'react'
import NavBar from '../components/NavBar.jsx'
import {
  listCourses, createCourse, updateCourse, deleteCourse,
  uploadCoursePdf, uploadCourseBanner, deleteStorageFile,
  getSiteBanner, setSiteBanner,
} from '../lib/store.js'

const emptyForm = { title: '', code: '', description: '', price: '', currency: 'LKR', published: true }

export default function AdminPage() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [pdfFile, setPdfFile] = useState(null)
  const [bannerFile, setBannerFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)

  const [siteBanner, setSiteBannerState] = useState({ eyebrow: '', title: '', subtitle: '', imageUrl: '' })
  const [siteBannerFile, setSiteBannerFile] = useState(null)
  const [savingBanner, setSavingBanner] = useState(false)

  useEffect(() => { refresh() }, [])

  async function refresh() {
    setLoading(true)
    const [list, banner] = await Promise.all([listCourses(), getSiteBanner()])
    setCourses(list)
    if (banner) setSiteBannerState(banner)
    setLoading(false)
  }

  function startEdit(course) {
    setEditingId(course.id)
    setForm({
      title: course.title || '', code: course.code || '', description: course.description || '',
      price: course.price ?? '', currency: course.currency || 'LKR', published: course.published !== false,
    })
    setPdfFile(null)
    setBannerFile(null)
  }

  function startNew() {
    setEditingId('new')
    setForm(emptyForm)
    setPdfFile(null)
    setBannerFile(null)
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function handleSave() {
    if (!form.title.trim() || form.price === '') {
      setNotice({ type: 'error', text: 'Title and price are required.' })
      return
    }
    setSaving(true)
    setNotice(null)
    try {
      let courseId = editingId === 'new' ? null : editingId
      const payload = {
        title: form.title.trim(),
        code: form.code.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        currency: form.currency,
        published: form.published,
      }

      if (!courseId) {
        const ref = await createCourse(payload)
        courseId = ref.id
      } else {
        await updateCourse(courseId, payload)
      }

      if (pdfFile) {
        const { path, url } = await uploadCoursePdf(courseId, pdfFile)
        await updateCourse(courseId, { pdfPath: path, pdfUrl: url })
      }
      if (bannerFile) {
        const { path, url } = await uploadCourseBanner(courseId, bannerFile)
        await updateCourse(courseId, { bannerPath: path, bannerUrl: url })
      }

      setNotice({ type: 'success', text: 'Saved.' })
      cancelEdit()
      await refresh()
    } catch (e) {
      setNotice({ type: 'error', text: 'Could not save. ' + (e.message || '') })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(course) {
    if (!confirm(`Delete "${course.title}"? This can't be undone.`)) return
    await deleteStorageFile(course.pdfPath)
    await deleteStorageFile(course.bannerPath)
    await deleteCourse(course.id)
    await refresh()
  }

  async function handleSaveBanner() {
    setSavingBanner(true)
    try {
      let imageUrl = siteBanner.imageUrl
      if (siteBannerFile) {
        const { url } = await uploadCourseBanner('site-home', siteBannerFile)
        imageUrl = url
      }
      await setSiteBanner({ ...siteBanner, imageUrl })
      setNotice({ type: 'success', text: 'Homepage banner saved.' })
    } catch (e) {
      setNotice({ type: 'error', text: 'Could not save banner.' })
    } finally {
      setSavingBanner(false)
    }
  }

  return (
    <div>
      <NavBar />
      <main className="container" style={styles.main}>
        <h1 style={styles.h1}>Admin</h1>

        {notice && (
          <p style={{ ...styles.notice, ...(notice.type === 'error' ? styles.noticeError : styles.noticeOk) }}>
            {notice.text}
          </p>
        )}

        {/* Homepage banner editor */}
        <section style={styles.section}>
          <h2 style={styles.h2}>Homepage banner</h2>
          <div style={styles.formGrid}>
            <label style={styles.label}>
              Eyebrow text
              <input style={styles.input} value={siteBanner.eyebrow || ''}
                onChange={e => setSiteBannerState(s => ({ ...s, eyebrow: e.target.value }))} />
            </label>
            <label style={styles.label}>
              Headline
              <input style={styles.input} value={siteBanner.title || ''}
                onChange={e => setSiteBannerState(s => ({ ...s, title: e.target.value }))} />
            </label>
            <label style={{ ...styles.label, gridColumn: '1 / -1' }}>
              Subtitle
              <textarea style={styles.textarea} value={siteBanner.subtitle || ''}
                onChange={e => setSiteBannerState(s => ({ ...s, subtitle: e.target.value }))} />
            </label>
            <label style={styles.label}>
              Banner image
              <input type="file" accept="image/*" onChange={e => setSiteBannerFile(e.target.files?.[0] || null)} />
            </label>
          </div>
          <button onClick={handleSaveBanner} disabled={savingBanner} style={styles.primaryBtn}>
            {savingBanner ? 'Saving…' : 'Save banner'}
          </button>
        </section>

        {/* Course list / editor */}
        <section style={styles.section}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.h2}>Courses</h2>
            <button onClick={startNew} style={styles.primaryBtn}>+ New course</button>
          </div>

          {editingId && (
            <div style={styles.editor}>
              <div style={styles.formGrid}>
                <label style={styles.label}>
                  Title
                  <input style={styles.input} value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                </label>
                <label style={styles.label}>
                  Course code
                  <input style={styles.input} placeholder="e.g. CS-101" value={form.code}
                    onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
                </label>
                <label style={{ ...styles.label, gridColumn: '1 / -1' }}>
                  Description
                  <textarea style={styles.textarea} value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </label>
                <label style={styles.label}>
                  Price (LKR)
                  <input style={styles.input} type="number" min="0" value={form.price}
                    onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
                </label>
                <label style={styles.label}>
                  Published
                  <select style={styles.input} value={form.published ? 'yes' : 'no'}
                    onChange={e => setForm(f => ({ ...f, published: e.target.value === 'yes' }))}>
                    <option value="yes">Visible to students</option>
                    <option value="no">Hidden (draft)</option>
                  </select>
                </label>
                <label style={styles.label}>
                  Course PDF
                  <input type="file" accept="application/pdf" onChange={e => setPdfFile(e.target.files?.[0] || null)} />
                </label>
                <label style={styles.label}>
                  Course banner image
                  <input type="file" accept="image/*" onChange={e => setBannerFile(e.target.files?.[0] || null)} />
                </label>
              </div>
              <div style={styles.editorActions}>
                <button onClick={handleSave} disabled={saving} style={styles.primaryBtn}>
                  {saving ? 'Saving…' : 'Save course'}
                </button>
                <button onClick={cancelEdit} style={styles.ghostBtn}>Cancel</button>
              </div>
            </div>
          )}

          {loading ? (
            <p style={styles.muted}>Loading…</p>
          ) : courses.length === 0 ? (
            <p style={styles.muted}>No courses yet. Click "New course" to add one.</p>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Title</th>
                  <th style={styles.th}>Code</th>
                  <th style={styles.th}>Price</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>PDF</th>
                  <th style={styles.th}></th>
                </tr>
              </thead>
              <tbody>
                {courses.map(c => (
                  <tr key={c.id} style={styles.tr}>
                    <td style={styles.td}>{c.title}</td>
                    <td style={{ ...styles.td, fontFamily: 'var(--font-mono)' }}>{c.code}</td>
                    <td style={{ ...styles.td, fontFamily: 'var(--font-mono)' }}>LKR {Number(c.price).toLocaleString()}</td>
                    <td style={styles.td}>{c.published === false ? 'Draft' : 'Live'}</td>
                    <td style={styles.td}>{c.pdfUrl ? 'Uploaded' : '—'}</td>
                    <td style={{ ...styles.td, textAlign: 'right' }}>
                      <button onClick={() => startEdit(c)} style={styles.linkBtn}>Edit</button>
                      <button onClick={() => handleDelete(c)} style={{ ...styles.linkBtn, color: 'var(--brick)' }}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  )
}

const styles = {
  main: { padding: '40px 24px 100px', maxWidth: 920 },
  h1: { fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 600, marginBottom: 32 },
  h2: { fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600, margin: 0 },
  section: { marginBottom: 48, paddingBottom: 40, borderBottom: '1px solid var(--line)' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 },
  label: { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: 'rgba(11,15,14,0.7)' },
  input: { padding: '10px 12px', border: '1px solid var(--line-strong)', borderRadius: 3, fontSize: 14, fontFamily: 'var(--font-body)' },
  textarea: { padding: '10px 12px', border: '1px solid var(--line-strong)', borderRadius: 3, fontSize: 14, fontFamily: 'var(--font-body)', minHeight: 80, resize: 'vertical' },
  primaryBtn: { background: 'var(--forest)', color: 'var(--paper)', border: 'none', padding: '11px 20px', borderRadius: 3, fontSize: 14, fontWeight: 700 },
  ghostBtn: { background: 'none', border: '1px solid var(--line-strong)', padding: '11px 20px', borderRadius: 3, fontSize: 14, fontWeight: 600 },
  editor: { background: 'var(--paper-dim)', border: '1px solid var(--line)', borderRadius: 4, padding: 24, marginBottom: 24 },
  editorActions: { display: 'flex', gap: 10 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: { textAlign: 'left', fontSize: 12, letterSpacing: '0.06em', color: 'rgba(11,15,14,0.5)', padding: '8px 8px', borderBottom: '1px solid var(--line-strong)' },
  tr: { borderBottom: '1px solid var(--line)' },
  td: { padding: '12px 8px' },
  linkBtn: { background: 'none', border: 'none', color: 'var(--forest)', fontWeight: 600, fontSize: 13, marginLeft: 12, padding: 0 },
  muted: { color: 'rgba(11,15,14,0.5)', fontSize: 14 },
  notice: { padding: '10px 14px', borderRadius: 3, fontSize: 14, marginBottom: 24 },
  noticeOk: { background: 'rgba(61,90,69,0.1)', color: 'var(--forest)' },
  noticeError: { background: 'rgba(139,58,58,0.1)', color: 'var(--brick)' },
}
