import type { Cliente, ClienteRequest } from '@/types/cliente.types'
import type { ClienteFormValues } from '@/lib/validators/rucDni.schema'

/** Datos del cliente guardado → valores iniciales del formulario de edición. */
export function aFormularioCliente(cliente: Cliente): ClienteFormValues {
  const t = cliente.tercero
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
    idSectorEconomico: cliente.idSectorEconomico,
    situacion: cliente.situacion,
  }
}

/**
 * Datos a enviar al editar. El backend rechaza cualquier cambio en el tipo o el número
 * de documento, así que siempre se mandan los que el cliente ya tiene guardados.
 */
export function aEdicionCliente(cliente: Cliente, datos: ClienteRequest): ClienteRequest {
  return {
    ...datos,
    tercero: {
      ...datos.tercero,
      idTipoDocumento: cliente.tercero.idTipoDocumento,
      numeroDocumento: cliente.tercero.numeroDocumento,
    },
  }
}
