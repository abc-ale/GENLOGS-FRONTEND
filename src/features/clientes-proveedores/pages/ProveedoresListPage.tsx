import { useState } from 'react'
import { Truck } from 'lucide-react'
import { useProveedores, useCrearProveedor, useActualizarProveedor } from '../hooks/useProveedores'
import { ProveedorForm } from '../components/ProveedorForm'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { TableSkeletonRows } from '@/components/ui/TableSkeletonRows'
import { PaginationBar } from '@/components/ui/PaginationBar'
import { usePermisos } from '@/hooks/usePermisos'
import { aEdicionProveedor, aFormularioProveedor } from '@/lib/proveedorFormulario'
import type { Proveedor } from '@/types/proveedor.types'

export default function ProveedoresListPage() {
  const { data = [], isLoading, isError } = useProveedores()
  const crear = useCrearProveedor()
  const actualizar = useActualizarProveedor()
  // CU-08: solo el Jefe Administrativo registra y edita proveedores.
  const puedeGestionar = usePermisos().puede('proveedores.gestionar')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [enEdicion, setEnEdicion] = useState<Proveedor | null>(null)
  const [pagina, setPagina] = useState(0)
  const tamanoPagina = 10
  const proveedoresPagina = data.slice(pagina * tamanoPagina, (pagina + 1) * tamanoPagina)
  const columnas = puedeGestionar ? 5 : 4

  const abrirEdicion = (p: Proveedor) => {
    actualizar.reset()
    setMostrarForm(false)
    setEnEdicion(p)
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Proveedores</h1>
          <p className="text-sm text-muted-foreground">Los datos fiscales provienen de tercero.</p>
        </div>
        {puedeGestionar && (
        <button
          onClick={() => {
            setEnEdicion(null)
            setMostrarForm((v) => !v)
          }}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
        >
          {mostrarForm ? 'Cerrar' : 'Nuevo proveedor'}
        </button>
        )}
      </header>

      {mostrarForm && puedeGestionar && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <ProveedorForm
            isSubmitting={crear.isPending}
            serverError={crear.isError ? 'No se pudo guardar el proveedor.' : ''}
            onSubmit={(d) => crear.mutate(d, { onSuccess: () => setMostrarForm(false) })}
          />
        </div>
      )}

      {enEdicion && puedeGestionar && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Editar proveedor</h2>
            <button
              type="button"
              onClick={() => setEnEdicion(null)}
              className="text-sm text-muted-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            >
              Cancelar
            </button>
          </div>
          <ProveedorForm
            key={enEdicion.idProveedor}
            defaultValues={aFormularioProveedor(enEdicion)}
            bloquearDocumento
            textoBoton="Guardar cambios"
            isSubmitting={actualizar.isPending}
            serverError={actualizar.isError ? 'No se pudo guardar los cambios. Revisa los datos e intenta de nuevo.' : ''}
            onSubmit={(d) =>
              actualizar.mutate(
                { id: enEdicion.idProveedor, data: aEdicionProveedor(enEdicion, d) },
                { onSuccess: () => setEnEdicion(null) },
              )
            }
          />
        </div>
      )}

      {isError && <ErrorBanner message="No se pudo cargar la lista de proveedores." />}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th className="p-3 font-medium">Documento</th>
              <th className="p-3 font-medium">Razón social</th>
              <th className="p-3 font-medium">Dirección</th>
              <th className="p-3 font-medium">Correo</th>
              {puedeGestionar && <th className="p-3 font-medium"><span className="sr-only">Acciones</span></th>}
            </tr>
          </thead>
          <tbody>
            {isLoading && <TableSkeletonRows columns={columnas} />}
            {!isLoading && data.length === 0 && (
              <tr>
                <td colSpan={columnas} className="p-10 text-center text-muted-foreground">
                  <Truck className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
                  Aún no hay proveedores registrados.
                </td>
              </tr>
            )}
            {proveedoresPagina.map((p) => (
              <tr key={p.idProveedor} className="border-t border-border hover:bg-muted/50">
                <td className="p-3">{p.tercero.tipoDocumento} {p.tercero.numeroDocumento}</td>
                <td className="p-3 font-medium text-foreground">{p.tercero.razonSocial}</td>
                <td className="p-3">{p.tercero.direccion || '—'}</td>
                <td className="p-3">{p.tercero.email || '—'}</td>
                {puedeGestionar && (
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => abrirEdicion(p)}
                      aria-label={`Editar ${p.tercero.razonSocial}`}
                      className="rounded px-2 py-1 text-sm font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Editar
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
      <PaginationBar currentPage={pagina} totalPages={Math.ceil(data.length / tamanoPagina)} totalItems={data.length} pageSize={tamanoPagina} itemLabel="proveedores" onPageChange={setPagina} />
    </main>
  )
}
