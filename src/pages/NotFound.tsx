import { Btn } from '../components/ui'
import Stage from '../three/Stage'

export default function NotFound() {
  return (
    <section className="window deep closing notfound">
      <Stage model="molar" priority className="closing-stage" label="A ceramic-white molar" />
      <h1 className="h-page">This page is missing.</h1>
      <p className="lead">The address may have changed.</p>
      <div className="actions">
        <Btn to="/">Return home</Btn>
        <Btn to="/treatments" kind="line">View treatments</Btn>
      </div>
    </section>
  )
}
