/**
 * Conversión entre el formulario de cotización y el formato del backend.
 *
 * El formulario trabaja con códigos (moneda "PEN", condición "CREDITO_30"), pero el
 * backend (CotizacionRequest) espera ids: idCliente, idMoneda, idCondicionPago y
 * "lineas". Se usa al crear y al editar una cotización.
 */
import type { CrearCotizacionFormData } from "@/lib/validators/cotizacion.schema"
import { Moneda, type CondicionPago, type Cotizacion } from "@/types/cotizacion.types"
import type { CondicionPagoCatalogo, MonedaCatalogo } from "@/types/facturacion.types"

/** Días de crédito de cada opción del formulario. */
export const DIAS_POR_CONDICION: Record<CondicionPago, number> = {
  CONTADO: 0,
  CREDITO_15: 15,
  CREDITO_30: 30,
  CREDITO_45: 45,
  CREDITO_60: 60,
}

export interface LineaCotizacionBackend {
  idProducto?: number
  idServicio?: number
  idUnidadMedida: number
  descripcionPersonalizada?: string
  cantidad: number
  precioUnitario: number
  descuentoUnitario: number
}

/** Cuerpo que esperan POST /api/cotizaciones y PUT /api/cotizaciones/{id}. */
export interface CotizacionBackendRequest {
  idCliente: number
  idContacto?: number | null
  idMoneda: number
  idCondicionPago: number
  idSectorEconomico?: number | null
  observaciones?: string
  lineas: LineaCotizacionBackend[]
}

const redondear = (n: number) => Math.round(n * 100) / 100

/**
 * Arma el cuerpo para el backend. El margen se aplica al precio unitario, igual que
 * el "Importe" que ve el usuario en el formulario.
 * Lanza un Error con un mensaje claro si la moneda o la condición no existen en los catálogos.
 */
export function aSolicitudCotizacion(
  form: CrearCotizacionFormData,
  monedas: MonedaCatalogo[],
  condiciones: CondicionPagoCatalogo[],
  extra: { idContacto?: number | null; idSectorEconomico?: number | null } = {},
): CotizacionBackendRequest {
  const moneda = monedas.find((m) => m.codigoMoneda.trim().toUpperCase() === form.moneda)
  if (!moneda) throw new Error(`La moneda ${form.moneda} no está registrada en los catálogos.`)

  const dias = DIAS_POR_CONDICION[form.condicionPago]
  const condicion = condiciones.find((c) => (c.diasCredito ?? 0) === dias)
  if (!condicion) throw new Error(`No hay una condición de pago de ${dias} días en los catálogos.`)

  return {
    idCliente: form.clienteId,
    idContacto: extra.idContacto ?? null,
    idMoneda: moneda.idMoneda,
    idCondicionPago: condicion.idCondicionPago,
    idSectorEconomico: extra.idSectorEconomico ?? null,
    observaciones: form.observaciones?.trim() || undefined,
    lineas: form.detalles.map((d) => ({
      idProducto: d.idProducto || undefined,
      idServicio: d.idServicio || undefined,
      idUnidadMedida: d.idUnidadMedida ?? 0,
      descripcionPersonalizada: d.descripcion?.trim() || undefined,
      cantidad: d.cantidad,
      precioUnitario: redondear(d.precioUnitario * (1 + (d.margenPorcentaje || 0) / 100)),
      descuentoUnitario: 0,
    })),
  }
}

/** Opción del formulario que corresponde a la condición guardada (por sus días de crédito). */
export function condicionDesdeCatalogo(
  idCondicionPago: number | undefined,
  condiciones: CondicionPagoCatalogo[],
): CondicionPago | undefined {
  const condicion = condiciones.find((c) => c.idCondicionPago === idCondicionPago)
  if (!condicion) return undefined
  const dias = condicion.diasCredito ?? 0
  return (Object.keys(DIAS_POR_CONDICION) as CondicionPago[]).find((c) => DIAS_POR_CONDICION[c] === dias)
}

/** Valores iniciales del formulario a partir de una cotización guardada (pantalla de edición). */
export function aFormularioCotizacion(
  cotizacion: Cotizacion,
  condiciones: CondicionPagoCatalogo[],
): CrearCotizacionFormData {
  const moneda = (Object.values(Moneda) as string[]).includes(cotizacion.moneda) ? cotizacion.moneda : undefined
  return {
    clienteId: cotizacion.idCliente,
    moneda: moneda as Moneda,
    condicionPago: condicionDesdeCatalogo(cotizacion.idCondicionPago, condiciones) as CondicionPago,
    observaciones: cotizacion.observaciones ?? "",
    detalles: (cotizacion.detalles ?? []).map((d) => ({
      id: d.idCotizacionDetalle,
      idProducto: d.idProducto ?? undefined,
      idServicio: d.idServicio ?? undefined,
      idUnidadMedida: d.idUnidadMedida || undefined,
      producto: d.producto ?? undefined,
      servicio: d.servicio ?? undefined,
      descripcion: d.descripcionPersonalizada ?? d.producto ?? d.servicio ?? undefined,
      cantidad: Number(d.cantidad),
      // El formulario no maneja descuentos: el descuento guardado se resta del precio.
      precioUnitario: redondear(Number(d.precioUnitario) - Number(d.descuentoUnitario || 0)),
      margenPorcentaje: 0,
      subtotal: Number(d.subtotal ?? 0),
    })),
  }
}
