import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { privacyNotice } from '../data/recruit'
import { ApiError, applicationApi } from '../lib/api'
import type { ApplicationInput } from '../lib/api'
import './ApplicationForm.css'

type Fields = Omit<ApplicationInput, 'agreePrivacy'>

const EMPTY: Fields = { name: '', studentId: '', major: '', contact: '', motivation: '' }
const MOTIVATION_MAX = 2000

/** 부원 모집 지원서 — 로그인 없이 제출. 검증 규칙은 백엔드(new_backend applications)와 같습니다 */
function ApplicationForm() {
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const update = (key: keyof Fields) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setFields((prev) => ({ ...prev, [key]: e.target.value }))

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await applicationApi.submit({ ...fields, agreePrivacy: agreed })
      setDone(true)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '문제가 발생했어요. 다시 시도해 주세요.')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="apply-card apply-done" role="status">
        <p className="apply-done-title">지원서가 접수됐어요.</p>
        <p>
          {fields.name}님, 세미콜론에 관심 가져 주셔서 고마워요. 남겨 주신 연락처({fields.contact})로 다음 일정을
          안내드릴게요.
        </p>
      </div>
    )
  }

  return (
    <form className="apply-card apply-form" onSubmit={onSubmit}>
      <div className="apply-row">
        <label className="apply-field">
          <span>이름</span>
          <input
            className="text-input"
            value={fields.name}
            onChange={update('name')}
            required
            maxLength={50}
            autoComplete="name"
          />
        </label>
        <label className="apply-field">
          <span>학번</span>
          <input
            className="text-input"
            value={fields.studentId}
            onChange={update('studentId')}
            placeholder="숫자만"
            required
            inputMode="numeric"
            pattern="\d{6,12}"
            title="학번은 숫자 6~12자리로 입력해 주세요."
            maxLength={12}
          />
        </label>
      </div>

      <div className="apply-row">
        <label className="apply-field">
          <span>전공(학과)</span>
          <input
            className="text-input"
            value={fields.major}
            onChange={update('major')}
            placeholder="예: 컴퓨터공학과"
            required
            maxLength={50}
          />
        </label>
        <label className="apply-field">
          <span>연락처</span>
          <input
            className="text-input"
            value={fields.contact}
            onChange={update('contact')}
            placeholder="010-1234-5678 또는 이메일"
            required
            maxLength={100}
            autoComplete="tel"
          />
        </label>
      </div>

      <label className="apply-field">
        <span>자기소개 · 지원 동기</span>
        <textarea
          className="text-input apply-textarea"
          value={fields.motivation}
          onChange={update('motivation')}
          placeholder="나를 소개하는 이야기를 편하게 들려주세요. 해보고 싶은 것, 관심 있는 분야 무엇이든 좋아요."
          required
          maxLength={MOTIVATION_MAX}
          rows={7}
        />
        <small className="apply-count" aria-live="polite">
          {fields.motivation.length} / {MOTIVATION_MAX}
        </small>
      </label>

      <fieldset className="apply-privacy">
        <legend>개인정보 수집·이용 동의 (필수)</legend>
        <dl>
          <dt>목적</dt>
          <dd>{privacyNotice.purpose}</dd>
          <dt>항목</dt>
          <dd>{privacyNotice.items}</dd>
          <dt>보유 기간</dt>
          <dd>{privacyNotice.retention}</dd>
        </dl>
        <p>{privacyNotice.refusal}</p>
        <label className="apply-check">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required />
          <span>위 내용을 확인했고, 개인정보 수집·이용에 동의합니다.</span>
        </label>
      </fieldset>

      {error && (
        <p className="apply-error" role="alert">
          {error}
        </p>
      )}

      <button className="btn btn-primary apply-submit" type="submit" disabled={submitting}>
        {submitting ? '보내는 중…' : '지원서 제출하기'}
      </button>
    </form>
  )
}

export default ApplicationForm
