// src/features/cotizaciones/hooks/useCrearCotizacion.ts

import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { cotizacionesApi } from '@/api/cotizacionesApi';
import type { CotizacionBackendRequest } from '@/lib/cotizacionRequest';
import type { Cotizacion } from '@/types/cotizacion.types';
import type { AxiosError } from 'axios';

interface ErrorResponse {
  message: string;
  status?: number;
}

/**
 * Hook para crear una nueva cotización
 */
export function useCrearCotizacion(): UseMutationResult<
  Cotizacion,
  AxiosError<ErrorResponse>,
  CotizacionBackendRequest
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CotizacionBackendRequest) =>
      cotizacionesApi.crearCotizacion(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['cotizaciones'] });
      queryClient.setQueryData(['cotizaciones', data.id], data);
    },
    onError: (error) => {
      console.error('Error al crear cotización:', error);
    },
  });
}

/**
 * Hook para editar una cotización en Borrador (PUT /api/cotizaciones/{id}).
 */
export function useEditarCotizacion(
  id: number
): UseMutationResult<Cotizacion, AxiosError<ErrorResponse>, CotizacionBackendRequest> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CotizacionBackendRequest) => cotizacionesApi.editarCotizacion(id, data),
    onSuccess: () => {
      // Se recarga el detalle completo (líneas y seguimiento) y el listado.
      queryClient.invalidateQueries({ queryKey: ['cotizaciones'] });
    },
  });
}
