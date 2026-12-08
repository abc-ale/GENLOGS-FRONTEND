import { useQuery } from '@tanstack/react-query';
import { facturacionApi } from '@/api/facturacionApi';

/**
 * Monedas y condiciones de pago, para convertir los códigos del formulario de
 * cotización en los ids que espera el backend. Usa las mismas claves de caché
 * que facturación (['monedas'] y ['condiciones-pago']).
 */
export function useCatalogosCotizacion() {
  const monedas = useQuery({ queryKey: ['monedas'], queryFn: facturacionApi.listarMonedas, staleTime: 1000 * 60 * 30 });
  const condiciones = useQuery({
    queryKey: ['condiciones-pago'],
    queryFn: facturacionApi.listarCondicionesPago,
    staleTime: 1000 * 60 * 30,
  });

  return {
    monedas: monedas.data ?? [],
    condiciones: condiciones.data ?? [],
    cargando: monedas.isLoading || condiciones.isLoading,
    error: monedas.isError || condiciones.isError,
  };
}
