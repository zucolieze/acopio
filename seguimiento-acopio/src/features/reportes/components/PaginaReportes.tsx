import { useState } from 'react'
import { Aviso } from '@/shared/ui/Aviso'
import { Boton } from '@/shared/ui/Boton'
import { Marca } from '@/shared/ui/Marca'
import { Pestanas } from '@/shared/ui/Pestanas'
import { Sobretitulo } from '@/shared/ui/Sobretitulo'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import {
  FILTROS_DESTINOS_VACIOS,
  FILTROS_PESADAS_VACIOS,
  pestanasReportes,
  type DestinoReporte,
  type FiltrosDestinos,
  type FiltrosPesadas,
  type PestanaReportes,
  type PesadaReporte,
} from '../tipos'
import { SeccionDestinos } from './SeccionDestinos'
import { SeccionPesadas } from './SeccionPesadas'
import estilos from './PaginaReportes.module.css'

type PropsPaginaReportes = {
  pesadas: PesadaReporte[]
  destinos: DestinoReporte[]
  cargando: boolean
  actualizando: boolean
  error: string
  /** Trabajo elegido al entrar (por ejemplo, desde el tablero de un trabajo). */
  trabajoInicialId: string
  etiquetaVolver: string
  alVolver: () => void
  alActualizar: () => void
}

export function PaginaReportes({
  pesadas,
  destinos,
  cargando,
  actualizando,
  error,
  trabajoInicialId,
  etiquetaVolver,
  alVolver,
  alActualizar,
}: PropsPaginaReportes) {
  const [pestana, establecerPestana] = useState<PestanaReportes>('pesadas')
  const [filtrosPesadas, establecerFiltrosPesadas] = useState<FiltrosPesadas>({
    ...FILTROS_PESADAS_VACIOS,
    trabajoId: trabajoInicialId,
  })
  const [filtrosDestinos, establecerFiltrosDestinos] = useState<FiltrosDestinos>({
    ...FILTROS_DESTINOS_VACIOS,
    trabajoId: trabajoInicialId,
  })

  return (
    <main className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <Marca soloIcono />
        <div className={estilos.acciones}>
          <Boton variante="silenciosa" tamano="chico" type="button" disabled={actualizando} onClick={alActualizar}>
            {actualizando ? 'Actualizando…' : 'Actualizar'}
          </Boton>
          <Boton variante="silenciosa" tamano="chico" type="button" onClick={alVolver}>
            {etiquetaVolver}
          </Boton>
        </div>
      </header>

      <section className={estilos.contenido}>
        <Sobretitulo>Reportes</Sobretitulo>
        <h1>Todo lo cargado</h1>
        <TextoSuave className={estilos.introduccion}>
          Las pesadas y los destinos de los trabajos donde participás. Filtrá, ordená tocando cada columna y
          descargá lo que ves para abrirlo en Excel.
        </TextoSuave>
        {error && <Aviso variante="error">{error}</Aviso>}

        <Pestanas
          etiqueta="Qué ver"
          opciones={pestanasReportes}
          activa={pestana}
          alElegir={establecerPestana}
        />

        {cargando ? (
          <p className={estilos.cargando} role="status">
            Cargando reportes…
          </p>
        ) : pestana === 'pesadas' ? (
          <SeccionPesadas
            pesadas={pesadas}
            filtros={filtrosPesadas}
            alCambiarFiltros={establecerFiltrosPesadas}
          />
        ) : (
          <SeccionDestinos
            destinos={destinos}
            filtros={filtrosDestinos}
            alCambiarFiltros={establecerFiltrosDestinos}
          />
        )}
      </section>
    </main>
  )
}
