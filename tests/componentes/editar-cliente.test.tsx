// @vitest-environment jsdom
/**
 * Editar cliente: botón "Editar" en el detalle, con el formulario cargado con los
 * datos del cliente. Usa PUT /api/clientes/{id}. Solo Asesor Comercial y Jefe
 * Administrativo (igual que para crear). El tipo y número de documento no se cambian.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import type { Cliente } from "@/types/cliente.types"

const { obtener, actualizar } = vi.hoisted(() => ({ obtener: vi.fn(), actualizar: vi.fn() }))
vi.mock("@/api/clientesApi", () => ({ clientesApi: { obtener, actualizar, listar: vi.fn(), crear: vi.fn() } }))

import ClienteDetallePage from "@/features/clientes-proveedores/pages/ClienteDetallePage"
import { useAuthStore } from "@/features/auth/store/authStore"
import { aEdicionCliente, aFormularioCliente } from "@/lib/clienteFormulario"

const cliente: Cliente = {
  idCliente: 5,
  id: 5,
  idTercero: 9,
  idSectorEconomico: 2,
  situacion: "ACTIVO",
  status: "A",
  tercero: {
    idTercero: 9,
    idTipoDocumento: 1,
    idDistrito: 3,
    numeroDocumento: "20123456789",
    razonSocial: "Minera Andina SAC",
    direccion: "Av. Principal 123",
    telefono: "999888777",
    correo: "compras@andina.pe",
    status: "A",
    tipoDocumento: "RUC",
    tipoDocumentoCodigo: "RUC",
    nombreComercial: null,
    email: "compras@andina.pe",
  },
  contactos: [],
  empresasMineras: [],
}

function abrirDetalle(rol: string) {
  useAuthStore.setState({ token: "t", nombreUsuario: "u", nombreRol: rol })
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={["/clientes/5"]}>
        <Routes>
          <Route path="/clientes/:id" element={<ClienteDetallePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe("Editar cliente", () => {
  beforeEach(() => {
    obtener.mockResolvedValue(cliente)
    actualizar.mockResolvedValue(cliente)
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("el Asesor Comercial edita: el formulario viene cargado y se envía al PUT con el mismo documento", async () => {
    abrirDetalle("ASESOR_COMERCIAL")
    fireEvent.click(await screen.findByRole("button", { name: "Editar" }))

    const razonSocial = screen.getByLabelText("Razón social") as HTMLInputElement
    expect(razonSocial.value).toBe("Minera Andina SAC")
    expect((screen.getByLabelText("Dirección") as HTMLInputElement).value).toBe("Av. Principal 123")
    expect((screen.getByLabelText("Correo") as HTMLInputElement).value).toBe("compras@andina.pe")
    expect((screen.getByLabelText("ID sector") as HTMLInputElement).value).toBe("2")

    const documento = screen.getByLabelText(/Número de documento/) as HTMLInputElement
    expect(documento.value).toBe("20123456789")
    expect(documento.readOnly).toBe(true)

    fireEvent.change(razonSocial, { target: { value: "Minera Andina SAA" } })
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }))

    await waitFor(() => expect(actualizar).toHaveBeenCalledTimes(1))
    const [id, datos] = actualizar.mock.calls[0]
    expect(id).toBe(5)
    expect(datos.tercero).toMatchObject({
      idTipoDocumento: 1,
      numeroDocumento: "20123456789",
      razonSocial: "Minera Andina SAA",
      idDistrito: 3,
    })
    expect(datos.idSectorEconomico).toBe(2)
    await waitFor(() => expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull())
  })

  it("el Jefe Administrativo también ve el botón Editar", async () => {
    abrirDetalle("JEFE_ADMINISTRATIVO")
    expect(await screen.findByRole("button", { name: "Editar" })).toBeTruthy()
  })

  it("el Contador General no ve el botón Editar", async () => {
    abrirDetalle("CONTADOR_GENERAL")
    await screen.findByRole("heading", { name: "Minera Andina SAC" })
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull()
  })

  it("si el guardado falla, muestra el error y deja el formulario abierto", async () => {
    actualizar.mockRejectedValueOnce(new Error("400"))
    abrirDetalle("ASESOR_COMERCIAL")
    fireEvent.click(await screen.findByRole("button", { name: "Editar" }))
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }))

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeTruthy()
  })

  it("siempre manda el tipo y número de documento guardados (el backend no permite cambiarlos)", () => {
    const valores = aFormularioCliente(cliente)
    const enviado = aEdicionCliente(cliente, {
      ...valores,
      situacion: "ACTIVO",
      tercero: { ...valores.tercero, idTipoDocumento: 2, numeroDocumento: "12345678" },
    })
    expect(enviado.tercero.idTipoDocumento).toBe(1)
    expect(enviado.tercero.numeroDocumento).toBe("20123456789")
  })
})
