import { leaders, members, staff, type Member, type Officer } from '../data/organization'
import './OrganizationPage.css'

function Roster({ heading, people }: { heading: string; people: (Member | Officer)[] }) {
  return <section className="split">
    <h2>{heading}</h2>
    <ul className="roster">
      {people.map(person => <li key={person.name}>
        <span lang="ko">{person.name}</span>
        <span>{'role' in person ? person.role : 'Member'}</span>
        <span className="quiet">{person.major}</span>
      </li>)}
    </ul>
  </section>
}

export default function OrganizationPage() {
  return <>
    <h1 className="page-title">People</h1>
    <Roster heading="Officers" people={[...leaders, ...staff]} />
    <Roster heading="Members" people={members} />
  </>
}
