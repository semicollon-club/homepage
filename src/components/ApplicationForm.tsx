import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { privacy, privacyNotice } from '../data/recruit'
import { ApiError, applicationApi } from '../lib/api'
import type { ApplicationInput } from '../lib/api'
import Arrow from './Arrow'
import './ApplicationForm.css'

type Fields = Omit<ApplicationInput, 'agreePrivacy'>

const EMPTY: Fields = { name: '', studentId: '', major: '', contact: '', motivation: '' }
const MOTIVATION_MAX = 2000

/** 부원 모집 지원서 — 로그인 없이 제출. 검증 규칙은 백엔드(new_backend applications)와 같습니다 */
export default function ApplicationForm({ onClosed }: { onClosed: () => void }) {
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const update = (key: keyof Fields) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setFields((prev) => ({ ...prev, [key]: e.target.value }))

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting) return
    setError(null)
    if (!fields.major.trim() || !fields.name.trim() || !fields.motivation.trim()) {
      setError('Please complete all fields.')
      return
    }
    const contact = fields.contact.trim()
    if (!/^01[016789]-?\d{3,4}-?\d{4}$/.test(contact) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
      setError('Use an email address or Korean mobile number.')
      return
    }
    setSubmitting(true)
    try {
      const result = await applicationApi.submit({ ...fields, agreePrivacy: agreed })
      if (!result.ok) throw new Error('Submission failed.')
      setDone(true)
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0
      if (status === 409) onClosed()
      else if (status === 429) setError('Too many attempts. Please wait ten minutes before trying again.')
      else if (status === 400) setError('Check your student ID and contact details, then try again.')
      else setError('We couldn’t confirm receipt. Your answers are still on this page.')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) return <div className="prose" role="status">
    <h2>Application received</h2>
    <p>We’ll send the next steps to {fields.contact}.</p>
  </div>

  return <form className="fields application" onSubmit={onSubmit}>
    <div className="form-pair">
      <label>Full name
        <input value={fields.name} onChange={update('name')} required maxLength={50} autoComplete="name" />
      </label>
      <label>Student ID
        <input value={fields.studentId} onChange={update('studentId')} required inputMode="numeric"
          pattern="\d{6,12}" maxLength={12} title="6–12 digits" placeholder="6–12 digits" />
      </label>
    </div>
    <div className="form-pair">
      <label>Major
        <input value={fields.major} onChange={update('major')} required maxLength={50} />
      </label>
      <label>Email or mobile number
        <input value={fields.contact} onChange={update('contact')} required maxLength={100} />
      </label>
    </div>
    <label>Introduction
      <textarea rows={4} maxLength={MOTIVATION_MAX} value={fields.motivation} onChange={update('motivation')}
        placeholder="What would you like to study or build?" required />
      <small>{fields.motivation.length} / {MOTIVATION_MAX}</small>
    </label>
    <div className="privacy">
      {privacy.map(text => <p key={text}>{text}</p>)}
      <details lang="ko">
        <summary>개인정보 수집·이용 안내</summary>
        <p>목적 — {privacyNotice.purpose}</p>
        <p>항목 — {privacyNotice.items}</p>
        <p>보유 기간 — {privacyNotice.retention}</p>
        <p>{privacyNotice.refusal}</p>
      </details>
    </div>
    <label className="consent">
      <input type="checkbox" required checked={agreed} onChange={event => setAgreed(event.target.checked)} />
      I agree to the collection and use of my personal information as described above.
    </label>
    {error && <p role="alert" className="error">{error}</p>}
    <button className="primary" type="submit" disabled={submitting}>
      {submitting ? 'Submitting…' : 'Submit application'} <Arrow direction="next" />
    </button>
  </form>
}
