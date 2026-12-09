// @vitest-environment jsdom
/**
 * Editar proveedor: botón "Editar" en cada fila de la lista, con el formulario
 * cargado con los datos del proveedor. Usa PUT /api/proveedores/{id}.
 * Solo el Jefe Administrativo. El tipo y número de documento no se cambian.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { Proveedor } from "@/types/proveedor.types"

const { listar, actualizar } = vi.hoisted(() => ({ listar: vi.fn(), actualizar: vi.fn() }))
vi.mock("@/api/proveedoresApi", () => ({ proveedoresApi: { listar, actualizar, crear: vi.fn(), obtener: vi.fn() } }))

import ProveedoresListPage from "@/features/clientes-proveedores/pages/ProveedoresListPage"
import { useAuthStore } from "@/features/auth/store/authStore"
import { aEdicionProveedor, aFormularioProveedor } from "@/lib/proveedorFormulario"

const proveedor: Proveedor = {
  idProveedor: 12,
  id: 12,
  idTercero: 30,
  situacion: "ACTIVO",
  status: "A",
  tercero: {
    idTercero: 30,
    idTipoDocumento: 1,
    idDistrito: 3,
    numeroDocumento: "20555666777",
    razonSocial: "Repuestos del Sur SRL",
    direccion: "Av. Antigua 1",
    telefono: "999111222",
    correo: "ventas@sur.pe",
    status: "A",
    tipoDocumento: "RUC",
    tipoDocumentoCodigo: "RUC",
    nombreComercial: null,
    email: "ventas@sur.pe",
  },
  contactos: [],
}

function abrirLista(rol: string) {
  useAuthStore.setState({ token: "t", nombreUsuario: "u", nombreRol: rol })
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <ProveedoresListPage />
    </QueryClientProvider>,
  )
}

describe("Editar proveedor", () => {
  beforeEach(() => {
    listar.mockResolvedValue([proveedor])
    actualizar.mockResolvedValue(proveedor)
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("el Jefe Administrativo edita: el formulario viene cargado y se envía al PUT con el mismo documento", async () => {
    abrirLista("JEFE_ADMINISTRATIVO")
    fireEvent.click(await screen.findByRole("button", { name: "Editar Repuestos del Sur SRL" }))

    expect(screen.getByRole("heading", { name: "Editar proveedor" })).toBeTruthy()
    const razonSocial = screen.getByLabelText("Razón social") as HTMLInputElement
    expect(razonSocial.value).toBe("Repuestos del Sur SRL")
    expect((screen.getByLabelText("Dirección") as HTMLInputElement).value).toBe("Av. Antigua 1")
    expect((screen.getByLabelText("Teléfono") as HTMLInputElement).value).toBe("999111222")
    expect((screen.getByLabelText("Correo") as HTMLInputElement).value).toBe("ventas@sur.pe")

    const documento = screen.getByLabelText(/RUC\/DNI/) as HTMLInputElement
    expect(documento.value).toBe("20555666777")
    expect(documento.readOnly).toBe(true)

    fireEvent.change(razonSocial, { target: { value: "Repuestos del Sur SAC" } })
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }))

    await waitFor(() => expect(actualizar).toHaveBeenCalledTimes(1))
    const [id, datos] = actualizar.mock.calls[0]
    expect(id).toBe(12)
    expect(datos.tercero).toMatchObject({
      idTipoDocumento: 1,
      numeroDocumento: "20555666777",
      razonSocial: "Repuestos del Sur SAC",
      idDistrito: 3,
    })
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Editar proveedor" })).toBeNull())
  })

  it("Cancelar cierra el formulario sin guardar", async () => {
    abrirLista("JEFE_ADMINISTRATIVO")
    fireEvent.click(await screen.findByRole("button", { name: "Editar Repuestos del Sur SRL" }))
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }))

    expect(screen.queryByRole("heading", { name: "Editar proveedor" })).toBeNull()
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("si el guardado falla, muestra el error y deja el formulario abierto", async () => {
    actualizar.mockRejectedValueOnce(new Error("400"))
    abrirLista("JEFE_ADMINISTRATIVO")
    fireEvent.click(await screen.findByRole("button", { name: "Editar Repuestos del Sur SRL" }))
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }))

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Editar proveedor" })).toBeTruthy()
  })

  it.each(["ASESOR_COMERCIAL", "CONTADOR_GENERAL"])("%s ve la lista pero no el botón Editar", async (rol) => {
    abrirLista(rol)
    await screen.findByText("Repuestos del Sur SRL")
    expect(screen.queryByRole("button", { name: /Editar/ })).toBeNull()
  })

  it("siempre manda el tipo y número de documento guardados (el backend no permite cambiarlos)", () => {
    const valores = aFormularioProveedor(proveedor)
    const enviado = aEdicionProveedor(proveedor, {
      ...valores,
      tercero: { ...valores.tercero, idTipoDocumento: 2, numeroDocumento: "12345678" },
    })
    expect(enviado.tercero.idTipoDocumento).toBe(1)
    expect(enviado.tercero.numeroDocumento).toBe("20555666777")
  })
})
