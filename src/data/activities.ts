/** 글에 붙일 수 있는 그림. 모양은 components/Artwork.tsx에 있고, 이름은 관리 화면에 쓴다 */
export const artworks = {
  mark: 'Semicolon', matrix: 'Grid', sun: 'Sun', bars: 'Bars', letters: 'Letters', checks: 'Check marks',
}
export type Artwork = keyof typeof artworks
export type ActivityType = 'project' | 'study' | 'research'

export interface WorkLink {
  label: string
  /** https 주소이거나 이 사이트 안의 경로 */
  url: string
}

export interface Activity {
  slug: string
  title: string
  topic: string
  type: ActivityType
  author: string
  artwork: Artwork
  tags: string[]
  aliases: string[]
  summary: string
  notes: string
  featured?: boolean
  destination?: WorkLink | null
  resources?: WorkLink[]
  related?: string[]
}

export const types = { project: 'Projects', research: 'Research', study: 'Study groups' }

// 글은 /manage에서 쓰고 백엔드 DB에 저장된다. 여기에 추가해도 평소 화면에는 나오지 않는다.
// 이 목록은 서버에 연결하지 못했을 때 대신 보여 주는 사본이다.
export const savedActivities: Activity[] = [
  {
    slug: 'gpu-inference', title: 'GeulPU', topic: 'GPU inference', type: 'project',
    author: 'wwoosshh', artwork: 'matrix', featured: true,
    tags: ['GPU', 'LLM', 'GGUF', 'CUDA', 'Vulkan', 'Geul'],
    aliases: ['GeulPUv2', 'GPU Inference Engine', '글피유', '추론 엔진', '인공지능', '언어 모델', '지피유'],
    summary: 'A local language model engine and debugger written in Geul.',
    notes: 'Run a GGUF model on your GPU and record the tokens it produces. Replay the run, branch at a particular token or compare two quantizations to see where their outputs diverge.',
    destination: { label: 'View GeulPU on GitHub', url: 'https://github.com/wwoosshh/GeulPUv2' },
    resources: [
      { label: 'Releases', url: 'https://github.com/wwoosshh/GeulPUv2/releases' },
      { label: 'Original engine and research', url: 'https://github.com/wwoosshh/GeulPU' },
    ],
    related: ['geul', 'entail'],
  },
  {
    slug: 'asahi', title: 'Asahi', topic: 'Discord bot', type: 'project',
    author: 'Semicolon', artwork: 'sun', featured: true,
    tags: ['Discord', 'AI', 'TypeScript'], aliases: ['아사히', '디스코드', '봇', '챗봇', '질문', 'Q&A'],
    summary: 'A Discord assistant for Semicolon.',
    notes: 'Members talk to Asahi on Discord. The web edition searches public club information about projects, meetings and applications. It has no access to Discord conversations.',
    destination: { label: 'Search club answers', url: '/asahi' },
    resources: [{ label: 'Asahi on GitHub', url: 'https://github.com/semicollon-club/asahi' }],
    related: ['semicolon'],
  },
  {
    slug: 'algorithms', title: 'Sorting Lab', topic: 'Algorithms study', type: 'study',
    author: 'Semicolon', artwork: 'bars', featured: true,
    tags: ['Algorithms', 'Study', 'Sorting'], aliases: ['Algorithms Study Group', '삽입 정렬', '선택 정렬', '알고리즘', '스터디', '정렬', '문제 풀이', '코딩 테스트'],
    summary: 'An interactive comparison of insertion sort and selection sort.',
    notes: 'Both methods start with the same sequence. Insertion sort moves a value left until it fits. Selection sort scans the unsorted values for the smallest one and swaps it into place. Try a nearly sorted input and compare the number of comparisons.',
    destination: { label: 'Open Sorting Lab', url: '/activities/algorithms/demo' },
    resources: [{ label: 'Meeting schedule', url: '/schedule' }],
  },
  {
    slug: 'geul', title: 'Geul', topic: 'Programming language', type: 'project',
    author: 'wwoosshh', artwork: 'letters',
    tags: ['Compiler', 'Geul', 'Korean'], aliases: ['글', '프로그래밍 언어', '한국어', '한글', '컴파일러'],
    summary: 'A systems programming language with Korean syntax.',
    notes: 'Korean particles identify the roles of function arguments. Geul’s compiler is itself written in Geul and produces native executables for Windows and Linux.',
    destination: { label: 'View Geul on GitHub', url: 'https://github.com/wwoosshh/geul-lang' },
    related: ['gpu-inference'],
  },
  {
    slug: 'entail', title: 'Entail', topic: 'Model verification', type: 'research',
    author: 'wwoosshh', artwork: 'checks',
    tags: ['LLM', 'Python', 'Inference'], aliases: ['언어 모델', '검증', '추론', '연구', '모델 설정'],
    summary: 'A tool for comparing model configuration files with the settings used at inference time.',
    notes: 'A model can declare a setting that a runtime silently ignores. Entail checks how those settings reach the running model, including its attention window and chat template.',
    destination: { label: 'View Entail on GitHub', url: 'https://github.com/wwoosshh/Entail' },
    resources: [{ label: 'Research notes', url: 'https://github.com/wwoosshh/entail-research' }],
    related: ['gpu-inference'],
  },
  {
    slug: 'semicolon', title: 'Semicolon Website', topic: 'Web development', type: 'project',
    author: 'Semicolon', artwork: 'mark',
    tags: ['React', 'TypeScript', 'Express', 'PostgreSQL'], aliases: ['홈페이지', '웹', '세미콜론', '사이트', '백엔드', '프론트엔드'],
    summary: 'The club’s project archive, calendar and membership site.',
    notes: 'The front end runs on Vercel. A club mini PC serves the API for accounts and applications, with PostgreSQL on Supabase. Public project pages can load even when the API is offline.',
    destination: { label: 'Visit the homepage', url: '/' },
    resources: [
      { label: 'Frontend', url: 'https://github.com/semicollon-club/homepage' },
      { label: 'Backend', url: 'https://github.com/semicollon-club/new_backend' },
    ],
    related: ['asahi'],
  },
]
