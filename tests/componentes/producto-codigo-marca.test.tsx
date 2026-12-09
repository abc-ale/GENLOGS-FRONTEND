// @vitest-environment jsdom
/**
 * Formulario de producto:
 *  - Las categorías se muestran sin flechas (solo con sangría).
 *  - Producto nuevo: el código no se escribe; se muestra el que le tocará y el
 *    backend lo asigna al guardar (se envía vacío).
 *  - Marca: se elige una existente o se registra una nueva, que queda seleccionada.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

const api = vi.hoisted(() => ({
  listarCategoriasProducto: vi.fn(),
  listarUnidadesMedida: vi.fn(),
  listarMarcas: vi.fn(),
  crearMarca: vi.fn(),
  paises: vi.fn(),
  obtenerSiguienteCodigo: vi.fn(),
}))
vi.mock("@/api/categoriasApi", () => ({ listarCategoriasProducto: api.listarCategoriasProducto }))
vi.mock("@/api/unidadesMedidaApi", () => ({ listarUnidadesMedida: api.listarUnidadesMedida }))
vi.mock("@/api/marcasApi", () => ({ listarMarcas: api.listarMarcas, crearMarca: api.crearMarca }))
vi.mock("@/api/ubigeoApi", () => ({ ubigeoApi: { paises: api.paises } }))
vi.mock("@/api/productosApi", async (original) => ({
  ...(await original<typeof import("@/api/productosApi")>()),
  obtenerSiguienteCodigo: api.obtenerSiguienteCodigo,
}))

import { ProductoForm } from "@/features/catalogo-repuestos/components/ProductoForm"
import { CategoriaSelector } from "@/features/catalogo-repuestos/components/CategoriaSelector"
import { productoNuevoSchema, productoSchema } from "@/lib/validators/producto.schema"

function conQuery(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  api.listarCategoriasProducto.mockResolvedValue([
    { idCategoriaProducto: 1, nombreCategoria: "Abrasivos y herramientas", slugWeb: "a", nivel: 1 },
    { idCategoriaProducto: 2, idCategoriaPadre: 1, nombreCategoria: "Abrasivos", slugWeb: "b", nivel: 2 },
    { idCategoriaProducto: 3, idCategoriaPadre: 2, nombreCategoria: "Discos de desbaste", slugWeb: "c", nivel: 3 },
  ])
  api.listarUnidadesMedida.mockResolvedValue([{ idUnidadMedida: 1, codigoUnidad: "UND", nombreUnidad: "Unidad" }])
  api.listarMarcas.mockResolvedValue([
    { idMarca: 10, nombreMarca: "Fenner" },
    { idMarca: 11, nombreMarca: "SKF" },
  ])
  api.paises.mockResolvedValue([
    { idPais: 2, codigoIso: "US", nombrePais: "Estados Unidos" },
    { idPais: 1, codigoIso: "PE", nombrePais: "Perú" },
  ])
  api.obtenerSiguienteCodigo.mockResolvedValue("PRD-00431")
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("Categorías sin flechas", () => {
  it("las subcategorías se muestran con sangría y sin el símbolo ↳", async () => {
    conQuery(<CategoriaSelector id="cat" value={undefined} onChange={vi.fn()} />)
    const opcion = await screen.findByRole("option", { name: /Discos de desbaste/ })
    expect(opcion.textContent).not.toContain("↳")
    expect(opcion.textContent?.trim()).toBe("Discos de desbaste")
    expect(screen.getByRole("combobox").textContent).not.toContain("↳")
  })
})

describe("Código automático del producto nuevo", () => {
  it("muestra el código que le tocará, no se puede editar y se envía vacío para que lo asigne el backend", async () => {
    const onSubmit = vi.fn()
    conQuery(<ProductoForm codigoAutomatico onSubmit={onSubmit} submitLabel="Crear producto" />)

    const codigo = screen.getByLabelText("Código") as HTMLInputElement
    await waitFor(() => expect(codigo.value).toBe("PRD-00431"))
    expect(codigo.readOnly).toBe(true)
    expect(screen.getByText("Se genera automáticamente al guardar.")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Rodamiento 6205" } })
    await screen.findByRole("option", { name: /Discos de desbaste/ })
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "3" } })
    await screen.findByRole("option", { name: "Unidad (UND)" })
    fireEvent.change(screen.getByLabelText("Unidad de medida"), { target: { value: "1" } })
    fireEvent.click(screen.getByRole("button", { name: "Crear producto" }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ codigoProducto: "", nombreProducto: "Rodamiento 6205" })
  })

  it("al editar, el código sigue siendo obligatorio y editable", async () => {
    conQuery(<ProductoForm defaultValues={{ codigoProducto: "PRD-00023" }} onSubmit={vi.fn()} />)
    const codigo = screen.getByLabelText("Código") as HTMLInputElement
    expect(codigo.value).toBe("PRD-00023")
    expect(codigo.readOnly).toBe(false)
    expect(api.obtenerSiguienteCodigo).not.toHaveBeenCalled()
  })

  it("el código vacío solo es válido al crear", () => {
    const base = {
      idCategoriaProducto: 3,
      idUnidadMedida: 1,
      nombreProducto: "Rodamiento 6205",
      stock: 0,
      visibleWeb: true,
      caracteristicas: [],
    }
    const nuevo = productoNuevoSchema.safeParse({ ...base, codigoProducto: "" })
    expect(nuevo.error?.issues ?? []).toEqual([])
    expect(productoSchema.safeParse({ ...base, codigoProducto: "" }).success).toBe(false)
  })
})

describe("Marca: elegir o registrar una nueva", () => {
  it("se puede elegir una marca existente", async () => {
    conQuery(<ProductoForm codigoAutomatico onSubmit={vi.fn()} />)
    await screen.findByRole("option", { name: "SKF" })
    fireEvent.change(screen.getByLabelText("Marca (opcional)"), { target: { value: "11" } })
    expect((screen.getByLabelText("Marca (opcional)") as HTMLSelectElement).value).toBe("11")
  })

  it("registra una marca nueva (Perú por defecto) y queda seleccionada", async () => {
    api.crearMarca.mockImplementation(async () => {
      // Como en el backend: desde ahora la lista de marcas incluye la nueva.
      api.listarMarcas.mockResolvedValue([
        { idMarca: 10, nombreMarca: "Fenner" },
        { idMarca: 11, nombreMarca: "SKF" },
        { idMarca: 77, nombreMarca: "Timken" },
      ])
      return { idMarca: 77, nombreMarca: "Timken" }
    })
    conQuery(<ProductoForm codigoAutomatico onSubmit={vi.fn()} />)

    fireEvent.click(screen.getByRole("button", { name: "Nueva marca" }))
    const grupo = screen.getByRole("group", { name: "Registrar nueva marca" })
    fireEvent.change(within(grupo).getByLabelText("Nombre de la marca"), { target: { value: "Timken" } })
    await waitFor(() => expect((within(grupo).getByLabelText("País") as HTMLSelectElement).value).toBe("1"))
    fireEvent.click(within(grupo).getByRole("button", { name: "Guardar marca" }))

    await waitFor(() => expect(api.crearMarca).toHaveBeenCalledWith({ nombreMarca: "Timken", idPais: 1 }))
    await waitFor(() =>
      expect((screen.getByLabelText("Marca (opcional)") as HTMLSelectElement).value).toBe("77"),
    )
    expect(screen.queryByRole("group", { name: "Registrar nueva marca" })).toBeNull()
  })

  it("si la marca ya existe, la selecciona en vez de crear otra", async () => {
    conQuery(<ProductoForm codigoAutomatico onSubmit={vi.fn()} />)
    await screen.findByRole("option", { name: "SKF" })

    fireEvent.click(screen.getByRole("button", { name: "Nueva marca" }))
    fireEvent.change(screen.getByLabelText("Nombre de la marca"), { target: { value: "skf" } })
    fireEvent.click(screen.getByRole("button", { name: "Guardar marca" }))

    expect(api.crearMarca).not.toHaveBeenCalled()
    expect((screen.getByLabelText("Marca (opcional)") as HTMLSelectElement).value).toBe("11")
  })

  it("pide el nombre y Enter no envía el formulario del producto", async () => {
    const onSubmit = vi.fn()
    conQuery(<ProductoForm codigoAutomatico onSubmit={onSubmit} />)

    fireEvent.click(screen.getByRole("button", { name: "Nueva marca" }))
    fireEvent.keyDown(screen.getByLabelText("Nombre de la marca"), { key: "Enter" })

    expect(await screen.findByText("Escribe el nombre de la marca")).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(api.crearMarca).not.toHaveBeenCalled()
  })

  it("muestra el error del servidor y deja el cuadro abierto", async () => {
    api.crearMarca.mockRejectedValue(new Error("fallo"))
    conQuery(<ProductoForm codigoAutomatico onSubmit={vi.fn()} />)

    fireEvent.click(screen.getByRole("button", { name: "Nueva marca" }))
    fireEvent.change(screen.getByLabelText("Nombre de la marca"), { target: { value: "Timken" } })
    await waitFor(() => expect((screen.getByLabelText("País") as HTMLSelectElement).value).toBe("1"))
    fireEvent.click(screen.getByRole("button", { name: "Guardar marca" }))

    expect(await screen.findByText("No se pudo registrar la marca.")).toBeTruthy()
    expect(screen.getByRole("group", { name: "Registrar nueva marca" })).toBeTruthy()
  })
})
