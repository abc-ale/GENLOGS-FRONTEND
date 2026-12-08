/**
 * Selector "Ordenar por" de los productos.
 * - Los valores coinciden con los que acepta el backend (GET /api/productos?orden=...).
 * - El catálogo público ordena en el navegador y no ofrece ordenar por stock.
 */
import { describe, expect, it } from "vitest"
import {
  ORDEN_PRODUCTOS_POR_DEFECTO,
  ORDENES_CATALOGO_PUBLICO,
  ORDENES_PRODUCTOS,
  ordenarProductos,
} from "@/lib/ordenProductos"

const productos = [
  { idProducto: 3, nombreProducto: "Válvula de bola" },
  { idProducto: 1, nombreProducto: "Rodaje" },
  { idProducto: 2, nombreProducto: "Bomba centrífuga" },
]

describe("Orden de productos", () => {
  it("por defecto es de menor a mayor y los valores son los del backend", () => {
    expect(ORDEN_PRODUCTOS_POR_DEFECTO).toBe("codigo-asc")
    expect(ORDENES_PRODUCTOS.map((o) => o.valor)).toEqual(["codigo-asc", "codigo-desc", "nombre-asc", "stock-desc"])
  })

  it("el catálogo público no ofrece ordenar por stock", () => {
    expect(ORDENES_CATALOGO_PUBLICO.map((o) => o.valor)).not.toContain("stock-desc")
  })

  it("ordena de menor a mayor, de mayor a menor y por nombre sin modificar la lista original", () => {
    expect(ordenarProductos(productos, "codigo-asc").map((p) => p.idProducto)).toEqual([1, 2, 3])
    expect(ordenarProductos(productos, "codigo-desc").map((p) => p.idProducto)).toEqual([3, 2, 1])
    expect(ordenarProductos(productos, "nombre-asc").map((p) => p.nombreProducto)).toEqual([
      "Bomba centrífuga",
      "Rodaje",
      "Válvula de bola",
    ])
    expect(productos.map((p) => p.idProducto)).toEqual([3, 1, 2])
  })
})
