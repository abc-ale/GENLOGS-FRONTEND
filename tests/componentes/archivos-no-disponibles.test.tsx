// @vitest-environment jsdom
/**
 * Archivos no disponibles: los registros de prueba con dirección inventada
 * (cdn.genlogs.example) no muestran "Ver"; en su lugar se ofrece "Adjuntar".
 */
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { archivoDisponible } from "@/lib/archivos"
import { ArchivoOrdenCompra } from "@/features/ordenes-compra/components/ArchivoOrdenCompra"

describe("archivoDisponible", () => {
  it("rechaza direcciones vacías, inventadas o que no son http/https", () => {
    for (const url of [
      undefined,
      null,
      "",
      "   ",
      "https://cdn.genlogs.example/ordenes-compra/6226-10.pdf",
      "https://archivo.invalid/x.pdf",
      "http://algo.test/x.pdf",
      "https://example.com/x.pdf",
      "javascript:alert(1)",
      "ftp://servidor/x.pdf",
    ]) {
      expect(archivoDisponible(url), String(url)).toBe(false)
    }
  })

  it("acepta archivos reales del backend y de otros dominios", () => {
    for (const url of [
      "https://genlogs-backend-7fln.onrender.com/uploads/genlogs/ordenes-compra/a1b2.pdf",
      "/uploads/genlogs/archivos/a1b2.pdf",
      "http://localhost:8080/uploads/x.pdf",
    ]) {
      expect(archivoDisponible(url), url).toBe(true)
    }
  })
})

describe("Órdenes de compra: columna Archivo del cliente", () => {
  afterEach(() => cleanup())

  function celda(urlArchivo: string | null, soloLectura = false) {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ArchivoOrdenCompra idOrdenCompra={1} numero="6226-10" urlArchivo={urlArchivo} soloLectura={soloLectura} />
      </QueryClientProvider>,
    )
  }

  it("con un archivo de prueba inventado no muestra 'Ver' y ofrece 'Adjuntar'", () => {
    celda("https://cdn.genlogs.example/ordenes-compra/6226-10.pdf")
    expect(screen.queryByRole("link")).toBeNull()
    expect(screen.getByRole("button").textContent).toContain("Adjuntar")
  })

  it("con un archivo real muestra 'Ver' y 'Reemplazar'", () => {
    celda("/uploads/genlogs/ordenes-compra/a1b2.pdf")
    expect(screen.getByRole("link").getAttribute("href")).toBe("/uploads/genlogs/ordenes-compra/a1b2.pdf")
    expect(screen.getByRole("button").textContent).toContain("Reemplazar")
  })

  it("en solo lectura, un archivo inventado se muestra como '—'", () => {
    celda("https://cdn.genlogs.example/ordenes-compra/6226-10.pdf", true)
    expect(screen.queryByRole("link")).toBeNull()
    expect(screen.getByText("—")).toBeTruthy()
  })
})
