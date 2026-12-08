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

// El id interno no sigue el orden de los códigos (como en la base: PRD-00023 tiene el id 449).
const productos = [
  { idProducto: 449, codigoProducto: "PRD-00023", nombreProducto: "Válvula de bola" },
  { idProducto: 7, codigoProducto: "PRD-00001", nombreProducto: "Rodaje" },
  { idProducto: 2, codigoProducto: "PRD-00002", nombreProducto: "Bomba centrífuga" },
]

describe("Orden de productos", () => {
  it("por defecto es de menor a mayor y los valores son los del backend", () => {
    expect(ORDEN_PRODUCTOS_POR_DEFECTO).toBe("codigo-asc")
    expect(ORDENES_PRODUCTOS.map((o) => o.valor)).toEqual(["codigo-asc", "codigo-desc", "nombre-asc", "stock-desc"])
  })

  it("el catálogo público no ofrece ordenar por stock", () => {
    expect(ORDENES_CATALOGO_PUBLICO.map((o) => o.valor)).not.toContain("stock-desc")
  })

  it("ordena por código (no por id) de menor a mayor, de mayor a menor y por nombre sin modificar la lista original", () => {
    expect(ordenarProductos(productos, "codigo-asc").map((p) => p.codigoProducto)).toEqual([
      "PRD-00001",
      "PRD-00002",
      "PRD-00023",
    ])
    expect(ordenarProductos(productos, "codigo-desc").map((p) => p.codigoProducto)).toEqual([
      "PRD-00023",
      "PRD-00002",
      "PRD-00001",
    ])
    expect(ordenarProductos(productos, "nombre-asc").map((p) => p.nombreProducto)).toEqual([
      "Bomba centrífuga",
      "Rodaje",
      "Válvula de bola",
    ])
    expect(productos.map((p) => p.idProducto)).toEqual([449, 7, 2])
  })

  it("ordena bien aunque un código no tenga ceros a la izquierda", () => {
    const mezclados = [
      { idProducto: 1, codigoProducto: "PRD-10", nombreProducto: "A" },
      { idProducto: 2, codigoProducto: "PRD-9", nombreProducto: "B" },
    ]
    expect(ordenarProductos(mezclados, "codigo-asc").map((p) => p.codigoProducto)).toEqual(["PRD-9", "PRD-10"])
  })
})
