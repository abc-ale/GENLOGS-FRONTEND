/**
 * Opciones del selector "Ordenar por" de los productos.
 * Los valores son los mismos que acepta el backend en GET /api/productos?orden=...
 * Por defecto, de menor a mayor (PRD-00001 primero).
 */
export const ORDEN_PRODUCTOS_POR_DEFECTO = "codigo-asc"

export const ORDENES_PRODUCTOS = [
  { valor: "codigo-asc", etiqueta: "Código: menor a mayor" },
  { valor: "codigo-desc", etiqueta: "Código: mayor a menor" },
  { valor: "nombre-asc", etiqueta: "Nombre: A a la Z" },
  { valor: "stock-desc", etiqueta: "Stock: mayor a menor" },
] as const

export type OrdenProductos = (typeof ORDENES_PRODUCTOS)[number]["valor"]

/** El catálogo público no muestra stock, así que no ofrece ordenar por stock. */
export const ORDENES_CATALOGO_PUBLICO = ORDENES_PRODUCTOS.filter((o) => o.valor !== "stock-desc")

interface ProductoOrdenable {
  idProducto: number
  nombreProducto: string
}

/**
 * Ordena en el navegador una lista que ya está completa (catálogo público).
 * Devuelve una copia: no modifica la lista original.
 */
export function ordenarProductos<T extends ProductoOrdenable>(productos: T[], orden: OrdenProductos): T[] {
  const copia = [...productos]
  switch (orden) {
    case "codigo-desc":
      return copia.sort((a, b) => b.idProducto - a.idProducto)
    case "nombre-asc":
      return copia.sort(
        (a, b) => a.nombreProducto.localeCompare(b.nombreProducto, "es") || a.idProducto - b.idProducto,
      )
    default:
      return copia.sort((a, b) => a.idProducto - b.idProducto)
  }
}
