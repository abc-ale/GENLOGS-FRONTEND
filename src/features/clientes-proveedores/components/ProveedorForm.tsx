import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { proveedorSchema, type ProveedorFormValues } from '../../../lib/validators/rucDni.schema'

interface Props {
  /** Datos del proveedor para editar. Sin esto, el formulario sirve para crear. */
  defaultValues?: Partial<ProveedorFormValues>
  onSubmit: (data: ProveedorFormValues) => void
  isSubmitting?: boolean
  serverError?: string
  /**
   * Al editar, el backend no permite cambiar el tipo ni el número de documento:
   * se muestran sin poder modificarlos.
   */
  bloquearDocumento?: boolean
  textoBoton?: string
}

const input = 'w-full rounded border border-border p-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent'
const soloLectura = 'w-full rounded border border-border bg-muted p-2 text-sm text-muted-foreground'

const TIPOS_DOCUMENTO = [
  { id: 1, etiqueta: 'RUC' },
  { id: 2, etiqueta: 'DNI' },
  { id: 3, etiqueta: 'CE' },
  { id: 4, etiqueta: 'Pasaporte' },
]

const VALORES_NUEVO: ProveedorFormValues = {
  tercero: { idTipoDocumento: 1, idDistrito: 1, numeroDocumento: '', razonSocial: '', direccion: '', telefono: '', correo: '' },
  situacion: 'ACTIVO',
}

export function ProveedorForm({ defaultValues, onSubmit, isSubmitting, serverError, bloquearDocumento, textoBoton }: Props) {
  const valoresIniciales: ProveedorFormValues = { ...VALORES_NUEVO, ...defaultValues }
  const { register, handleSubmit, formState: { errors } } = useForm<ProveedorFormValues>({
    resolver: zodResolver(proveedorSchema),
    defaultValues: valoresIniciales,
  })
  const etiquetaTipo =
    TIPOS_DOCUMENTO.find((t) => t.id === valoresIniciales.tercero.idTipoDocumento)?.etiqueta ?? '—'

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          Tipo
          {bloquearDocumento ? (
            <input value={etiquetaTipo} readOnly aria-readonly className={soloLectura} />
          ) : (
            <select {...register('tercero.idTipoDocumento', { valueAsNumber: true })} className={input}>
              {TIPOS_DOCUMENTO.map((t) => (
                <option key={t.id} value={t.id}>{t.etiqueta}</option>
              ))}
            </select>
          )}
        </label>
        <label className="text-sm">
          ID distrito
          <input {...register('tercero.idDistrito', { valueAsNumber: true })} type="number" min={1} className={input} />
          {errors.tercero?.idDistrito && <span className="text-xs text-destructive">{errors.tercero.idDistrito.message}</span>}
        </label>
      </div>
      <label className="block text-sm">
        RUC/DNI
        <input
          {...register('tercero.numeroDocumento')}
          readOnly={bloquearDocumento}
          aria-readonly={bloquearDocumento}
          className={bloquearDocumento ? soloLectura : input}
        />
        {errors.tercero?.numeroDocumento && <span className="text-xs text-destructive">{errors.tercero.numeroDocumento.message}</span>}
        {bloquearDocumento && <span className="block text-xs text-muted-foreground">El tipo y número de documento no se pueden cambiar.</span>}
      </label>
      <label className="block text-sm">
        Razón social
        <input {...register('tercero.razonSocial')} className={input} />
        {errors.tercero?.razonSocial && <span className="text-xs text-destructive">{errors.tercero.razonSocial.message}</span>}
      </label>
      <label className="block text-sm">
        Dirección
        <input {...register('tercero.direccion')} className={input} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          Teléfono
          <input {...register('tercero.telefono')} className={input} />
        </label>
        <label className="text-sm">
          Correo
          <input {...register('tercero.correo')} className={input} />
          {errors.tercero?.correo && <span className="text-xs text-destructive">{errors.tercero.correo.message}</span>}
        </label>
      </div>
      {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
      <button type="submit" disabled={isSubmitting} className="rounded bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {isSubmitting ? 'Guardando…' : (textoBoton ?? 'Guardar proveedor')}
      </button>
    </form>
  )
}
