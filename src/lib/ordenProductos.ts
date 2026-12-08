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
  codigoProducto: string
  nombreProducto: string
}

/**
 * Compara por código (PRD-00001, PRD-00002…). Se ordena por el código y no por el id
 * interno, porque el id no sigue el orden de los códigos (PRD-00023 tiene el id 449).
 * La comparación "numeric" ordena bien aunque algún código no tenga ceros a la izquierda.
 */
function compararCodigo(a: ProductoOrdenable, b: ProductoOrdenable): number {
  return (
    (a.codigoProducto ?? "").localeCompare(b.codigoProducto ?? "", "es", { numeric: true }) ||
    a.idProducto - b.idProducto
  )
}

/**
 * Ordena en el navegador una lista que ya está completa (catálogo público).
 * Devuelve una copia: no modifica la lista original.
 */
export function ordenarProductos<T extends ProductoOrdenable>(productos: T[], orden: OrdenProductos): T[] {
  const copia = [...productos]
  switch (orden) {
    case "codigo-desc":
      return copia.sort((a, b) => compararCodigo(b, a))
    case "nombre-asc":
      return copia.sort((a, b) => a.nombreProducto.localeCompare(b.nombreProducto, "es") || compararCodigo(a, b))
    default:
      return copia.sort(compararCodigo)
  }
}
