// @vitest-environment jsdom
/**
 * Formulario de usuario: la contraseña temporal tiene el botón "ojito" para
 * mostrarla u ocultarla, igual que en el login y en el cambio de contraseña.
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { UsuarioFormModal } from "@/features/usuarios/components/UsuarioFormModal"

describe("Formulario de usuario: ver contraseña", () => {
  afterEach(() => cleanup())

  function abrirFormulario() {
    render(
      <UsuarioFormModal
        roles={[{ idRol: 4, nombreRol: "JEFE_ADMINISTRATIVO" } as never]}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    )
    return screen.getByLabelText("Contraseña temporal") as HTMLInputElement
  }

  it("la contraseña empieza oculta y se puede mostrar y volver a ocultar con el ojito", () => {
    const campo = abrirFormulario()
    fireEvent.change(campo, { target: { value: "ClaveTemporal2026" } })
    expect(campo.type).toBe("password")

    const ojo = screen.getByRole("button", { name: "Mostrar contraseña" })
    expect(ojo.getAttribute("aria-pressed")).toBe("false")

    fireEvent.click(ojo)
    expect(campo.type).toBe("text")
    expect(campo.value).toBe("ClaveTemporal2026")
    const ocultar = screen.getByRole("button", { name: "Ocultar contraseña" })
    expect(ocultar.getAttribute("aria-pressed")).toBe("true")

    fireEvent.click(ocultar)
    expect(campo.type).toBe("password")
  })

  it("el ojito no envía el formulario y el campo sigue exigiendo 8 caracteres", () => {
    const campo = abrirFormulario()
    const ojo = screen.getByRole("button", { name: "Mostrar contraseña" })

    expect(ojo.getAttribute("type")).toBe("button")
    expect(campo.minLength).toBe(8)
    expect(campo.required).toBe(true)
    expect(campo.autocomplete).toBe("new-password")
  })
})
