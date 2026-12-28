// 조직도(/organization) 콘텐츠. 임원·부원이 바뀌면 이 파일만 수정하면 됩니다.

export interface Officer {
  name: string
  role: string
  major: string
}

export interface Member {
  name: string
  major: string
}

/** 회장·부회장 */
export const leaders: Officer[] = [
  { name: '우성현', role: 'President', major: 'Computer Engineering' },
  { name: '엄준호', role: 'Vice President', major: 'Computer Engineering' },
]

/** 임원진 */
export const staff: Officer[] = [
  { name: '민현호', role: 'Public Relations', major: 'Computer Engineering' },
  { name: '노승균', role: 'Treasurer', major: 'Computer Engineering' },
  { name: '이준혁', role: 'Secretary', major: 'Computer Engineering' },
]

/** 부원 */
export const members: Member[] = [
  { name: '김동준', major: 'Computer Engineering' },
  { name: '윤교준', major: 'Computer Engineering' },
  { name: '안성훈', major: 'Computer Engineering' },
  { name: '김아린', major: 'Computer Engineering' },
  { name: '이환희', major: 'Computer Engineering' },
  { name: '원현빈', major: 'Advertising & Public Relations' },
  { name: '정정환', major: 'Multimedia' },
  { name: '조수아', major: 'Computer Engineering' },
]
