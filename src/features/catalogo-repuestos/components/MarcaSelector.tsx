import { useId, useState } from "react"
import type { KeyboardEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Loader2, Plus } from "lucide-react"
import { crearMarca, listarMarcas } from "@/api/marcasApi"
import type { Marca, MarcaNueva } from "@/api/marcasApi"
import { mensajeErrorApi } from "@/api/productosApi"
import { ubigeoApi } from "@/api/ubigeoApi"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils/utils"

interface MarcaSelectorProps {
  id: string
  value?: number | null
  onChange: (idMarca: number | undefined) => void
  onBlur?: () => void
}

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"

/**
 * Marca del producto: se elige una de las que ya existen o se registra una nueva
 * (nombre y país). La marca nueva queda seleccionada al guardarla.
 * No usa un <form> propio porque vive dentro del formulario del producto.
 */
export function MarcaSelector({ id, value, onChange, onBlur }: MarcaSelectorProps) {
  const uid = useId()
  const queryClient = useQueryClient()
  const [creando, setCreando] = useState(false)
  const [nombre, setNombre] = useState("")
  const [idPais, setIdPais] = useState<number | undefined>()
  const [errorLocal, setErrorLocal] = useState<string | null>(null)

  const { data: marcas, isLoading } = useQuery({
    queryKey: ["marcas"],
    queryFn: listarMarcas,
    staleTime: 5 * 60_000,
  })
  const { data: paises, isLoading: cargandoPaises } = useQuery({
    queryKey: ["paises"],
    queryFn: ubigeoApi.paises,
    staleTime: 30 * 60_000,
    enabled: creando,
  })
  // Perú por defecto, si el usuario aún no eligió país.
  const paisElegido = idPais ?? paises?.find((p) => p.codigoIso === "PE")?.idPais ?? paises?.[0]?.idPais

  const guardar = useMutation({
    mutationFn: (marca: MarcaNueva) => crearMarca(marca),
    onSuccess: (marca) => {
      queryClient.setQueryData<Marca[]>(["marcas"], (actuales = []) =>
        [...actuales, marca].sort((a, b) => a.nombreMarca.localeCompare(b.nombreMarca, "es"))
      )
      void queryClient.invalidateQueries({ queryKey: ["marcas"] })
      onChange(marca.idMarca)
      cerrar()
    },
  })

  function cerrar() {
    setCreando(false)
    setNombre("")
    setIdPais(undefined)
    setErrorLocal(null)
    guardar.reset()
  }

  function registrar() {
    const limpio = nombre.trim()
    if (!limpio) {
      setErrorLocal("Escribe el nombre de la marca")
      return
    }
    const repetida = marcas?.find((m) => m.nombreMarca.trim().toLowerCase() === limpio.toLowerCase())
    if (repetida) {
      // Ya existe: se selecciona en lugar de crear otra igual.
      onChange(repetida.idMarca)
      cerrar()
      return
    }
    if (!paisElegido) {
      setErrorLocal("Selecciona el país de la marca")
      return
    }
    setErrorLocal(null)
    guardar.mutate({ nombreMarca: limpio, idPais: paisElegido })
  }

  // Enter dentro del cuadro de marca nueva no debe enviar el formulario del producto.
  function alPresionarTecla(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault()
      registrar()
    }
  }

  const error = errorLocal ?? (guardar.isError ? mensajeErrorApi(guardar.error, "No se pudo registrar la marca.") : null)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <select
          id={id}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
          onBlur={onBlur}
          disabled={isLoading}
          className={selectClass}
        >
          <option value="">{isLoading ? "Cargando…" : "Sin marca"}</option>
          {marcas?.map((m) => (
            <option key={m.idMarca} value={m.idMarca}>
              {m.nombreMarca}
            </option>
          ))}
        </select>
        {!creando && (
          <Button type="button" variant="outline" className="shrink-0" onClick={() => setCreando(true)}>
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
            Nueva marca
          </Button>
        )}
      </div>

      {creando && (
        <div
          role="group"
          aria-labelledby={`${uid}-titulo`}
          className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-3"
        >
          <p id={`${uid}-titulo`} className="text-sm font-medium">
            Registrar nueva marca
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${uid}-nombre`}>Nombre de la marca</Label>
              <Input
                id={`${uid}-nombre`}
                autoComplete="off"
                autoFocus
                maxLength={100}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                onKeyDown={alPresionarTecla}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${uid}-pais`}>País</Label>
              <select
                id={`${uid}-pais`}
                value={paisElegido ?? ""}
                onChange={(e) => setIdPais(e.target.value ? Number(e.target.value) : undefined)}
                disabled={cargandoPaises}
                className={selectClass}
              >
                {cargandoPaises && <option value="">Cargando…</option>}
                {paises?.map((p) => (
                  <option key={p.idPais} value={p.idPais}>
                    {p.nombrePais}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="button" onClick={registrar} disabled={guardar.isPending}>
              {guardar.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar marca
            </Button>
            <Button type="button" variant="ghost" onClick={cerrar} className={cn(guardar.isPending && "opacity-50")}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
