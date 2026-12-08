/**
 * Conversión del formulario de cotización al formato del backend (crear y editar)
 * y de una cotización guardada a los valores del formulario (pantalla de edición).
 */
import { describe, expect, it } from "vitest"
import { aFormularioCotizacion, aSolicitudCotizacion, condicionDesdeCatalogo } from "@/lib/cotizacionRequest"
import type { CrearCotizacionFormData } from "@/lib/validators/cotizacion.schema"
import type { Cotizacion } from "@/types/cotizacion.types"

const monedas = [
  { idMoneda: 1, codigoMoneda: "PEN", nombreMoneda: "Sol", simbolo: "S/" },
  { idMoneda: 2, codigoMoneda: "USD ", nombreMoneda: "Dólar", simbolo: "$" },
]
const condiciones = [
  { idCondicionPago: 10, nombreCondicion: "Contado", diasCredito: 0 },
  { idCondicionPago: 30, nombreCondicion: "Crédito 30 días", diasCredito: 30 },
]

const formulario: CrearCotizacionFormData = {
  clienteId: 7,
  moneda: "USD",
  condicionPago: "CREDITO_30",
  observaciones: "  Entrega en mina  ",
  detalles: [
    { idProducto: 5, idUnidadMedida: 1, cantidad: 2, precioUnitario: 100, margenPorcentaje: 10, subtotal: 200, descripcion: "Bomba" },
    { idServicio: 9, idUnidadMedida: 3, cantidad: 1, precioUnitario: 50, margenPorcentaje: 0, subtotal: 50 },
  ],
}

describe("Formulario → backend", () => {
  it("convierte códigos en ids y 'detalles' en 'lineas', aplicando el margen al precio", () => {
    const r = aSolicitudCotizacion(formulario, monedas, condiciones)

    expect(r.idCliente).toBe(7)
    expect(r.idMoneda).toBe(2)
    expect(r.idCondicionPago).toBe(30)
    expect(r.observaciones).toBe("Entrega en mina")
    expect(r.lineas).toEqual([
      { idProducto: 5, idServicio: undefined, idUnidadMedida: 1, descripcionPersonalizada: "Bomba", cantidad: 2, precioUnitario: 110, descuentoUnitario: 0 },
      { idProducto: undefined, idServicio: 9, idUnidadMedida: 3, descripcionPersonalizada: undefined, cantidad: 1, precioUnitario: 50, descuentoUnitario: 0 },
    ])
    expect(r).not.toHaveProperty("clienteId")
    expect(r).not.toHaveProperty("detalles")
  })

  it("avisa con un mensaje claro si la moneda o la condición no existen en los catálogos", () => {
    expect(() => aSolicitudCotizacion({ ...formulario, moneda: "EUR" }, monedas, condiciones)).toThrow("EUR")
    expect(() => aSolicitudCotizacion({ ...formulario, condicionPago: "CREDITO_60" }, monedas, condiciones)).toThrow(
      "60 días",
    )
  })

  it("conserva el contacto y el sector que se le pasen (edición)", () => {
    const r = aSolicitudCotizacion(formulario, monedas, condiciones, { idContacto: 4, idSectorEconomico: 2 })
    expect(r.idContacto).toBe(4)
    expect(r.idSectorEconomico).toBe(2)
  })
})

describe("Cotización guardada → formulario (edición)", () => {
  it("carga cliente, moneda, condición y líneas; el descuento se resta del precio", () => {
    const cotizacion = {
      idCliente: 7,
      idMoneda: 2,
      idCondicionPago: 30,
      moneda: "USD",
      observaciones: "Obs",
      detalles: [
        { idCotizacionDetalle: 1, idProducto: 5, idServicio: null, idUnidadMedida: 1, producto: "Bomba", cantidad: 2, precioUnitario: 100, descuentoUnitario: 5, subtotal: 190 },
      ],
    } as unknown as Cotizacion

    const f = aFormularioCotizacion(cotizacion, condiciones)

    expect(f.clienteId).toBe(7)
    expect(f.moneda).toBe("USD")
    expect(f.condicionPago).toBe("CREDITO_30")
    expect(f.detalles[0]).toMatchObject({ idProducto: 5, idUnidadMedida: 1, producto: "Bomba", cantidad: 2, precioUnitario: 95, margenPorcentaje: 0 })
  })

  it("la condición guardada se reconoce por sus días de crédito", () => {
    expect(condicionDesdeCatalogo(10, condiciones)).toBe("CONTADO")
    expect(condicionDesdeCatalogo(30, condiciones)).toBe("CREDITO_30")
    expect(condicionDesdeCatalogo(99, condiciones)).toBeUndefined()
  })
})
