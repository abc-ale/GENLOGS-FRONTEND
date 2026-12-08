/**
 * ¿Se puede abrir este archivo?
 *
 * Algunos registros de prueba guardan direcciones inventadas, por ejemplo
 * https://cdn.genlogs.example/ordenes-compra/6226-10.pdf. Los dominios .example,
 * .invalid y .test están reservados y nunca existen, así que el navegador muestra
 * "No se puede acceder a este sitio web". Para esos casos no se muestra "Ver".
 *
 * Una URL relativa (/uploads/...) o de un dominio real se considera disponible.
 */
const DOMINIOS_RESERVADOS = [".example", ".invalid", ".test"]
const HOSTS_DE_EJEMPLO = ["example.com", "example.org", "example.net"]

export function archivoDisponible(url: string | null | undefined): boolean {
  const texto = url?.trim()
  if (!texto) return false

  let direccion: URL
  try {
    direccion = new URL(texto, "http://localhost")
  } catch {
    return false
  }
  if (direccion.protocol !== "http:" && direccion.protocol !== "https:") return false

  const host = direccion.hostname.toLowerCase()
  if (DOMINIOS_RESERVADOS.some((d) => host === d.slice(1) || host.endsWith(d))) return false
  if (HOSTS_DE_EJEMPLO.some((h) => host === h || host.endsWith(`.${h}`))) return false
  return true
}
