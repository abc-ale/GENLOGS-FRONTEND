import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Loader2, Plus, Receipt } from 'lucide-react'
import { useCambiarEstadoFactura, useFacturas } from '../hooks/useFacturacion'
import { RegistrarFacturacionModal } from '../components/RegistrarFacturacionModal'
import { EstadoEditable, type OpcionEstado } from '@/components/ui/EstadoEditable'
import { facturacionApi } from '@/api/facturacionApi'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { TableSkeletonRows } from '@/components/ui/TableSkeletonRows'
import { PaginationBar } from '@/components/ui/PaginationBar'
import { EstadoFacturacion } from '@/types/facturacion.types'
import type { Factura } from '@/types/facturacion.types'
import { usePermisos } from '@/hooks/usePermisos'
import { mensajeErrorApi } from '@/api/productosApi'

/** Guarda un PDF recibido del backend con el nombre indicado. */
function guardarPdf(pdf: Blob, nombreArchivo: string) {
  const url = window.URL.createObjectURL(pdf)
  const link = document.createElement('a')
  link.href = url
  link.download = nombreArchivo
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1500)
}

/** facturacion-B001-00000037.pdf (mismo nombre que antes). */
function nombrePdfFacturacion(factura: Pick<Factura, 'codigoComprobante' | 'idFacturacion'>): string {
  const codigo = String(factura.codigoComprobante || factura.idFacturacion).replace(/[^a-zA-Z0-9_-]/g, '_')
  return `facturacion-${codigo}.pdf`
}

const OPCIONES_ESTADO: OpcionEstado[] = [
  { value: EstadoFacturacion.EMITIDA, label: 'Emitida' },
  { value: EstadoFacturacion.PARCIAL, label: 'Pago parcial' },
  { value: EstadoFacturacion.PAGADA, label: 'Pagada' },
  { value: EstadoFacturacion.VENCIDA, label: 'Vencida' },
  { value: EstadoFacturacion.ANULADA, label: 'Anulada' },
]

export function FacturacionPage() {
  const [pagina, setPagina] = useState(0)
  const [estadoCodigo, setEstadoCodigo] = useState<EstadoFacturacion | ''>('')
  const [descargandoId, setDescargandoId] = useState<number | null>(null)
  const [registrando, setRegistrando] = useState(false)
  const [mensajeExito, setMensajeExito] = useState<string | null>(null)
  const TAMANO_PAGINA = 10
  const { data, isLoading, isError, refetch } = useFacturas({ estadoCodigo: estadoCodigo || undefined, page: pagina, size: TAMANO_PAGINA })
  const facturas = data?.content ?? []
  const cambiarEstado = useCambiarEstadoFactura()
  // CU-23 y CU-24: solo el Contador General registra facturación y cambia su estado.
  const puedeGestionar = usePermisos().puede('facturacion.gestionar')

  // El PDF lo genera el backend, con el mismo formato que el de la cotización.
  const descargarPdf = async (factura: Factura) => {
    try {
      setDescargandoId(factura.idFacturacion)
      const pdf = await facturacionApi.descargarPdf(factura.idFacturacion)
      guardarPdf(pdf, nombrePdfFacturacion(factura))
    } catch (error) {
      console.error('No se pudo descargar el PDF de facturación:', error)
      window.alert(mensajeErrorApi(error, 'No se pudo descargar el PDF. Verifica tu conexión e inténtalo nuevamente.'))
    } finally {
      setDescargandoId(null)
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Facturación</h1>
          <p className="text-sm text-muted-foreground">Comprobantes, tipos y estados de emisión.</p>
        </div>
        {puedeGestionar && (
          <button
            type="button"
            onClick={() => {
              setMensajeExito(null)
              setRegistrando(true)
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#203f68] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#203f68]/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Registrar facturación
          </button>
        )}
      </header>

      {mensajeExito && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {mensajeExito}
        </p>
      )}

      {registrando && (
        <RegistrarFacturacionModal
          onClose={() => setRegistrando(false)}
          onRegistrada={(comprobante) => setMensajeExito(`Comprobante ${comprobante} registrado en estado Emitida.`)}
        />
      )}

      <div role="group" aria-label="Filtrar facturas por estado" className="flex gap-2 overflow-x-auto pb-1">
        {[
          { value: '', label: 'Todas' },
          { value: EstadoFacturacion.EMITIDA, label: 'Emitidas' },
          { value: EstadoFacturacion.PARCIAL, label: 'Pago parcial' },
          { value: EstadoFacturacion.PAGADA, label: 'Pagadas' },
          { value: EstadoFacturacion.VENCIDA, label: 'Vencidas' },
          { value: EstadoFacturacion.ANULADA, label: 'Anuladas' },
        ].map((opcion) => {
          const activo = estadoCodigo === opcion.value
          return <button key={opcion.value || 'todas'} type="button" aria-pressed={activo} onClick={() => { setEstadoCodigo(opcion.value as EstadoFacturacion | ''); setPagina(0) }} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${activo ? 'border-[#203f68] bg-[#203f68] text-white shadow-sm' : 'border-border bg-card text-foreground hover:border-[#203f68]/40 hover:bg-muted'}`}>
            {opcion.label}{!opcion.value && !estadoCodigo && data ? ` ${data.totalElements}` : ''}
          </button>
        })}
      </div>
      {isError && <ErrorBanner message="No se pudieron cargar los comprobantes." onRetry={() => refetch()} />}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-muted"><tr>
              <th className="p-3 font-medium text-muted-foreground">Comprobante</th><th className="p-3 font-medium text-muted-foreground">Cliente</th><th className="p-3 font-medium text-muted-foreground">Origen</th><th className="p-3 font-medium text-muted-foreground">Emisión</th><th className="p-3 font-medium text-muted-foreground">Estado</th><th className="p-3 text-center font-medium text-muted-foreground">PDF</th>
            </tr></thead>
            <tbody>
              {isLoading && <TableSkeletonRows columns={6} />}
              {!isLoading && !isError && facturas.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-muted-foreground"><Receipt className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />No hay comprobantes registrados.</td></tr>}
              {facturas.map((factura) => <tr key={factura.idFacturacion} className="border-t border-border hover:bg-muted/50">
                <td className="p-3 font-medium text-foreground">{factura.codigoComprobante}</td><td className="p-3">{factura.cliente ?? '—'}</td><td className="p-3"><Link to="/ordenes-compra" className="rounded text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Orden #{factura.idOrdenCompra}</Link></td><td className="p-3">{factura.fechaEmision}</td><td className="p-3">
                  {puedeGestionar ? (
                    <EstadoEditable
                      valor={factura.estadoCodigo}
                      opciones={OPCIONES_ESTADO}
                      descripcionItem={`el comprobante ${factura.codigoComprobante}`}
                      onCambiar={(nuevo) => cambiarEstado.mutateAsync({ id: factura.idFacturacion, estado: nuevo as EstadoFacturacion })}
                    />
                  ) : (
                    <span className="font-medium text-foreground">
                      {OPCIONES_ESTADO.find((o) => o.value === factura.estadoCodigo)?.label ?? factura.estadoCodigo ?? '—'}
                    </span>
                  )}
                </td>
                <td className="p-3 text-center"><button type="button" onClick={() => void descargarPdf(factura)} disabled={descargandoId === factura.idFacturacion} title="Descargar reporte PDF" aria-label={`Descargar PDF ${factura.codigoComprobante}`} className="inline-flex rounded-lg p-2 text-accent transition hover:bg-accent/10 disabled:cursor-wait disabled:opacity-50">{descargandoId === factura.idFacturacion ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}</button></td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>
      <PaginationBar currentPage={pagina} totalPages={data?.totalPages ?? 0} totalItems={data?.totalElements ?? 0} pageSize={TAMANO_PAGINA} itemLabel="facturas" onPageChange={setPagina} />
    </section>
  )
}