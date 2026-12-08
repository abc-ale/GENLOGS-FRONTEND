// @vitest-environment jsdom
/**
 * PS-09 · XSS en formularios (prueba de seguridad del frontend).
 *
 * Objetivo: comprobar que el texto que un usuario guarda en un formulario
 * (nombre de producto, descripción, características, procedencia, documentos…)
 * se muestra como texto y nunca se ejecuta como código en el navegador de quien
 * lo ve (XSS almacenado).
 *
 *  1. El código no usa ninguna vía que inserte HTML crudo (dangerouslySetInnerHTML,
 *     innerHTML, document.write, eval…): todo se muestra con JSX, que React escapa.
 *  2. Se dibuja la ficha real de un producto (ProductoDetalle) con ataques típicos en
 *     todos sus campos y se verifica que no se crea ningún <script>, <img onerror>
 *     ni <svg onload>, que no se ejecuta nada y que el texto aparece literal.
 *  3. Un enlace guardado como "javascript:alert(1)" queda bloqueado por React.
 */
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { ProductoDetalle } from "@/features/catalogo-repuestos/components/ProductoDetalle"
import type { Producto } from "@/types/producto.types"

const ATAQUES = {
  script: "<script>alert('XSS')</script>",
  img: '<img src=x onerror="alert(\'XSS\')">',
  svg: "<svg onload=alert('XSS')></svg>",
  iframe: '<iframe src="javascript:alert(\'XSS\')"></iframe>',
  cierre: '"><script>alert(document.cookie)</script>',
}

function productoConAtaques(): Producto {
  return {
    idProducto: 1,
    idCategoriaProducto: 1,
    categoriaNombre: ATAQUES.svg,
    idMarca: 1,
    marcaNombre: ATAQUES.img,
    idUnidadMedida: 1,
    codigoProducto: ATAQUES.cierre,
    nombreProducto: ATAQUES.script,
    procedencia: ATAQUES.iframe,
    stock: 1,
    visibleWeb: true,
    descripcion: ATAQUES.img,
    caracteristicas: [
      { idCaracteristica: 1, nombreCaracteristica: "Material", valorCaracteristica: ATAQUES.script },
      { idCaracteristica: 2, nombreCaracteristica: ATAQUES.svg, valorCaracteristica: ATAQUES.cierre },
    ],
    imagenes: [],
    documentos: [
      { idDocumento: 1, tipoDocumento: "MANUAL", nombreDocumento: ATAQUES.script, urlDocumento: "javascript:alert('XSS')" },
    ],
    userCreate: "asesor1",
    processCreate: "PRUEBA",
    dateCreate: "2026-11-28T00:00:00",
    status: "A",
  }
}

/** Todos los .ts/.tsx de una carpeta, recorriendo subcarpetas. */
function archivosFuente(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre)
    if (statSync(ruta).isDirectory()) return archivosFuente(ruta)
    return /\.(ts|tsx)$/.test(nombre) ? [ruta] : []
  })
}

describe("PS-09 XSS en formularios", () => {
  const alerta = vi.fn()

  beforeEach(() => {
    alerta.mockClear()
    window.alert = alerta
  })

  afterEach(() => cleanup())

  it("PS-09.1 El código no inserta HTML crudo (sin dangerouslySetInnerHTML, innerHTML, eval…)", () => {
    const riesgos = [
      "dangerouslySetInnerHTML",
      ".innerHTML",
      ".outerHTML",
      "insertAdjacentHTML",
      "document.write",
      "eval(",
      "new Function(",
      "srcdoc",
    ]
    const hallazgos = archivosFuente(join(process.cwd(), "src")).flatMap((archivo) => {
      const codigo = readFileSync(archivo, "utf8")
      return riesgos.filter((r) => codigo.includes(r)).map((r) => `${archivo}: ${r}`)
    })
    expect(hallazgos).toEqual([])
  })

  it("PS-09.2 La ficha del producto no crea elementos ejecutables a partir de lo que escribió el usuario", () => {
    const { container } = render(<ProductoDetalle producto={productoConAtaques()} />)

    expect(container.querySelector("script")).toBeNull()
    expect(container.querySelector("iframe")).toBeNull()
    expect(container.querySelector("[onerror], [onload], [onclick]")).toBeNull()
    // Las únicas imágenes o svg son los íconos propios de la aplicación (lucide), sin manejadores.
    container.querySelectorAll("img, svg").forEach((el) => {
      expect(el.getAttributeNames().filter((a) => a.startsWith("on"))).toEqual([])
    })
    expect(alerta).not.toHaveBeenCalled()
  })

  it("PS-09.3 Los ataques se muestran como texto literal", () => {
    render(<ProductoDetalle producto={productoConAtaques()} />)

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(ATAQUES.script)
    expect(screen.getAllByText(ATAQUES.img).length).toBeGreaterThanOrEqual(2) // marca y descripción
    expect(screen.getByText(ATAQUES.cierre, { selector: "p" })).toBeTruthy() // código del producto
    expect(screen.getByText(ATAQUES.iframe)).toBeTruthy() // procedencia
    expect(screen.getAllByText(ATAQUES.svg).length).toBeGreaterThanOrEqual(2) // categoría y característica
  })

  it("PS-09.4 Un documento guardado con un enlace javascript: no se muestra como enlace", () => {
    const { container } = render(<ProductoDetalle producto={productoConAtaques()} />)

    // lib/archivos.ts solo acepta enlaces http/https: el documento con "javascript:" se omite.
    const enlaces = Array.from(container.querySelectorAll("a"))
    expect(enlaces.some((a) => (a.getAttribute("href") ?? "").toLowerCase().startsWith("javascript:"))).toBe(false)
    expect(enlaces.some((a) => (a.getAttribute("href") ?? "").includes("alert"))).toBe(false)

    enlaces.forEach((a) => a.click())
    expect(alerta).not.toHaveBeenCalled()
  })

  it("PS-09.5 Si llegara a mostrarse, React igual bloquea un enlace javascript:", () => {
    const { container } = render(<a href={"javascript:alert('XSS')"} rel="noreferrer">enlace</a>)
    const href = container.querySelector("a")!.getAttribute("href") ?? ""

    // React reemplaza la dirección por una que solo lanza un error de seguridad.
    expect(href).not.toContain("alert")
    expect(href).toContain("React has blocked a javascript: URL")
    expect(alerta).not.toHaveBeenCalled()
  })
})
