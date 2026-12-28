import { introduction, meeting } from './about.ts'
import { faqs } from './recruit.ts'

export const suggestions = ['When do we meet?', 'How do I join?', 'What is GeulPU?']

export const answers = [
  {
    keywords: ['meet', 'meetings', 'meeting', 'schedule', 'calendar', 'wednesday', 'what time', '모임', '모여', '모이', '몇 시', '정모', '일정', '정기 모임', '수요일', '시간'],
    text: meeting, source: 'Calendar', path: '/schedule',
  },
  {
    fallback: true,
    keywords: ['how do i join', 'how can i apply', 'how do i apply', 'how to join', 'how can i join', 'apply', 'application', 'sign up', 'join', '입부', '지원', '가입', '신청'],
    text: 'Submit the application form, then meet with the club for a short conversation. No account is required.',
    source: 'Application form', path: '/recruit#apply',
  },
  {
    keywords: ['beginner', 'experience', 'new to coding', '초보', '경험', '처음', '실력'],
    text: faqs[0].answer, source: 'FAQ', path: '/recruit#faq',
  },
  {
    keywords: ['비전공', 'eligible', 'eligibility', 'major', 'who can', 'who may', '전공', '학년', '자격', '누구'],
    text: faqs[1].answer, source: 'Eligibility', path: '/recruit',
  },
  {
    keywords: ['what do you do', 'what does the club do', 'activities', 'projects', '활동', '프로젝트', '뭐해'],
    text: faqs[2].answer, source: 'Work', path: '/activities',
  },
  {
    keywords: ['when can i apply', 'when to apply', 'when do i apply', 'when can i join', 'deadline', 'recruitment', 'when do applications', '모집', '언제 입부', '언제 가입', '마감', '지원 기간', '언제 지원'],
    text: faqs[3].answer, source: 'Applications', path: '/recruit#apply',
  },
  {
    keywords: ['cost', 'fee', 'dues', '회비', '비용'],
    text: faqs[4].answer, source: 'FAQ', path: '/recruit#faq',
  },
  {
    keywords: ['what is semicolon', 'where is', 'campus', 'about the club', '세미콜론이', '어디', '소개', '캠퍼스'],
    text: introduction, source: 'About', path: '/about',
  },
  {
    keywords: ['president', 'officers', 'members', 'people', '회장', '임원', '부원', '조직도'],
    text: 'The People page lists the club officers and members by department.', source: 'People', path: '/organization',
  },
]
