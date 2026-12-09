import {axiosClient} from "./axiosClient"

export interface Marca {
  idMarca: number
  nombreMarca: string
}

export interface MarcaNueva {
  nombreMarca: string
  idPais: number
  sitioWeb?: string
}

/** Marcas activas, ordenadas por nombre para encontrarlas fácil en el selector. */
export async function listarMarcas(): Promise<Marca[]> {
  const { data } = await axiosClient.get<Marca[]>("/marcas")
  return [...data].sort((a, b) => a.nombreMarca.localeCompare(b.nombreMarca, "es"))
}

/** Registra una marca nueva (solo Jefe Administrativo). */
export async function crearMarca(marca: MarcaNueva): Promise<Marca> {
  const { data } = await axiosClient.post<Marca>("/catalogo-productos/marcas", {
    nombreMarca: marca.nombreMarca.trim(),
    idPais: marca.idPais,
    sitioWeb: marca.sitioWeb?.trim() || undefined,
  })
  return data
}
