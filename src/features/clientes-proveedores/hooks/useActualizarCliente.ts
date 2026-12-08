import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clientesApi } from '../../../api/clientesApi';
import type { ClienteRequest } from '../../../types/cliente.types';
import { clientesKeys } from './useClientes';

/** Edita un cliente existente (PUT /api/clientes/{id}) y refresca la lista y el detalle. */
export const useActualizarCliente = (id: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ClienteRequest) => clientesApi.actualizar(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: clientesKeys.all }),
  });
};
