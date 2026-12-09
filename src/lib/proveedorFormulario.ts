import type { Proveedor, ProveedorRequest } from '@/types/proveedor.types'
import type { ProveedorFormValues } from '@/lib/validators/rucDni.schema'

/** Datos del proveedor guardado → valores iniciales del formulario de edición. */
export function aFormularioProveedor(proveedor: Proveedor): ProveedorFormValues {
  const t = proveedor.tercero
  return {
    tercero: {
      idTipoDocumento: t.idTipoDocumento,
      idDistrito: t.idDistrito,
      numeroDocumento: t.numeroDocumento,
      razonSocial: t.razonSocial,
      direccion: t.direccion ?? '',
      telefono: t.telefono ?? '',
      correo: t.correo ?? '',
    },
    situacion: proveedor.situacion,
  }
}

/**
 * Datos a enviar al editar. El backend rechaza cualquier cambio en el tipo o el número
 * de documento, así que siempre se mandan los que el proveedor ya tiene guardados.
 */
export function aEdicionProveedor(proveedor: Proveedor, datos: ProveedorRequest): ProveedorRequest {
  return {
    ...datos,
    tercero: {
      ...datos.tercero,
      idTipoDocumento: proveedor.tercero.idTipoDocumento,
      numeroDocumento: proveedor.tercero.numeroDocumento,
    },
  }
}
