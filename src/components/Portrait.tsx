import { doctor } from '../content/doctor'
import Stage from '../three/Stage'

/** A real, authorised photograph or an honest stand-in. Never a stock person. */
export default function Portrait() {
  if (doctor.portrait) return <img className="portrait" src={doctor.portrait} alt={`${doctor.name}, ${doctor.role}`} width="800" height="1000" loading="lazy" />
  return (
    <figure className="portrait">
      <Stage model="monogram" label="Dr. Sona Bhatia monogram" drag />
      <figcaption>A photograph of Dr. Bhatia has not been supplied yet, so her monogram stands in.</figcaption>
    </figure>
  )
}
