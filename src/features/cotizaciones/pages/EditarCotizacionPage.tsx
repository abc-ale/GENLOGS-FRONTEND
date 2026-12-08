// src/features/cotizaciones/pages/EditarCotizacionPage.tsx

import React, { useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock, Save } from 'lucide-react';
import { crearCotizacionSchema, type CrearCotizacionFormData } from '@/lib/validators/cotizacion.schema';
import { aFormularioCotizacion, aSolicitudCotizacion } from '@/lib/cotizacionRequest';
import { mensajeErrorApi } from '@/api/productosApi';
import { useClientes } from '@/features/clientes-proveedores/hooks/useClientes';
import type { Cotizacion } from '@/types/cotizacion.types';
import type { CondicionPagoCatalogo, MonedaCatalogo } from '@/types/facturacion.types';
import { useCotizacion } from '../hooks/useCotizaciones';
import { useEditarCotizacion } from '../hooks/useCrearCotizacion';
import { useCatalogosCotizacion } from '../hooks/useCatalogosCotizacion';
import { CotizacionForm } from '../components/CotizacionForm';
import { CotizacionDetalleForm } from '../components/CotizacionDetalleForm';

/**
 * Editar una cotización (solo en Borrador, solo el Asesor Comercial).
 * Reutiliza los dos pasos del formulario de "Nueva cotización" con los datos cargados.
 */
export const EditarCotizacionPage: React.FC = () => {
  const { id } = useParams();
  const idCotizacion = Number(id);
  const { data: cotizacion, isLoading, isError } = useCotizacion(idCotizacion || null);
  const catalogos = useCatalogosCotizacion();

  if (isLoading || catalogos.cargando) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
        Cargando cotización…
      </div>
    );
  }

  if (isError || !cotizacion || catalogos.error) {
    return (
      <Aviso titulo="No se pudo cargar la cotización" idCotizacion={idCotizacion}>
        Vuelve a intentarlo en unos segundos.
      </Aviso>
    );
  }

  if (cotizacion.estadoCotizacion !== 'BORRADOR') {
    return (
      <Aviso titulo="Esta cotización ya no se puede editar" idCotizacion={idCotizacion}>
        Solo se pueden editar las cotizaciones en <strong>Borrador</strong>, antes de enviarlas al cliente.
        Si necesitas corregirla, anúlala y crea una nueva.
      </Aviso>
    );
  }

  // Se monta el formulario solo cuando ya están la cotización y los catálogos, para
  // que los valores iniciales se carguen una sola vez.
  return (
    <FormularioEdicion
      cotizacion={cotizacion}
      monedas={catalogos.monedas}
      condiciones={catalogos.condiciones}
    />
  );
};

interface FormularioProps {
  cotizacion: Cotizacion;
  monedas: MonedaCatalogo[];
  condiciones: CondicionPagoCatalogo[];
}

const FormularioEdicion: React.FC<FormularioProps> = ({ cotizacion, monedas, condiciones }) => {
  const navigate = useNavigate();
  const idCotizacion = cotizacion.idCotizacion ?? cotizacion.id ?? 0;
  const [step, setStep] = useState<'info' | 'detalles'>('info');
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const { data: clientes = [], isLoading: cargandoClientes, refetch: refetchClientes } = useClientes({});
  const { mutate: editar, isPending } = useEditarCotizacion(idCotizacion);

  const methods = useForm<CrearCotizacionFormData>({
    resolver: zodResolver(crearCotizacionSchema),
    mode: 'onChange',
    defaultValues: aFormularioCotizacion(cotizacion, condiciones),
  });
  const moneda = useWatch({ control: methods.control, name: 'moneda' });

  const handlePrimerPaso = async () => {
    const valido = await methods.trigger(['clienteId', 'condicionPago', 'moneda'] as const);
    if (valido) setStep('detalles');
  };

  const onSubmit = (data: CrearCotizacionFormData) => {
    setErrorEnvio(null);
    let solicitud;
    try {
      solicitud = aSolicitudCotizacion(data, monedas, condiciones, {
        // El contacto y el sector no están en el formulario: se conservan los que tenía.
        // Si se cambia de cliente, el contacto anterior ya no aplica.
        idContacto: data.clienteId === cotizacion.idCliente ? cotizacion.idContacto : null,
        idSectorEconomico: data.clienteId === cotizacion.idCliente ? cotizacion.idSectorEconomico : null,
      });
    } catch (e) {
      setErrorEnvio(e instanceof Error ? e.message : 'No se pudo preparar la cotización.');
      return;
    }
    editar(solicitud, {
      onSuccess: () => navigate(`/cotizaciones/${idCotizacion}`),
      onError: (e) => setErrorEnvio(mensajeErrorApi(e, 'No se pudo guardar la cotización.')),
    });
  };

  return (
    <div className="min-h-screen bg-muted px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate(`/cotizaciones/${idCotizacion}`)}
            aria-label="Volver al detalle de la cotización"
            className="rounded-lg p-2 transition hover:bg-muted"
          >
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Editar cotización {cotizacion.codigo}</h1>
            <p className="mt-1 text-muted-foreground">
              {step === 'info' ? 'Paso 1: Información general' : 'Paso 2: Productos y servicios'}
            </p>
          </div>
        </div>

        <div className="mb-8 flex gap-4">
          <div className="h-2 flex-1 rounded-full bg-accent" />
          <div className={`h-2 flex-1 rounded-full transition ${step === 'detalles' ? 'bg-accent' : 'bg-muted-foreground/20'}`} />
        </div>

        <FormProvider<CrearCotizacionFormData> {...methods}>
          <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-6">
            {step === 'info' && (
              <CotizacionForm clientes={clientes} isLoadingClientes={cargandoClientes} onClienteCreado={() => void refetchClientes()} />
            )}
            {step === 'detalles' && <CotizacionDetalleForm moneda={moneda || 'PEN'} />}

            {errorEnvio && (
              <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                {errorEnvio}
              </p>
            )}

            <div className="flex gap-4 pt-6">
              {step === 'detalles' && (
                <button
                  type="button"
                  onClick={() => setStep('info')}
                  className="rounded-lg border border-border px-6 py-3 font-medium text-foreground transition hover:bg-muted"
                >
                  Atrás
                </button>
              )}
              {step === 'info' && (
                <button
                  type="button"
                  onClick={handlePrimerPaso}
                  className="flex-1 rounded-lg bg-accent px-6 py-3 font-medium text-white transition hover:bg-accent/90"
                >
                  Siguiente
                </button>
              )}
              {step === 'detalles' && (
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex flex-1 items-center justify-center rounded-lg bg-success px-6 py-3 font-medium text-white transition hover:bg-success/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Guardando…
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-5 w-5" />
                      Guardar cambios
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
};

const Aviso: React.FC<{ titulo: string; idCotizacion: number; children: React.ReactNode }> = ({
  titulo,
  idCotizacion,
  children,
}) => (
  <div className="mx-auto mt-16 max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
    <Lock className="mx-auto mb-3 h-8 w-8 text-muted-foreground" aria-hidden="true" />
    <h1 className="text-lg font-semibold text-foreground">{titulo}</h1>
    <p className="mt-2 text-sm text-muted-foreground">{children}</p>
    <Link
      to={idCotizacion ? `/cotizaciones/${idCotizacion}` : '/cotizaciones'}
      className="mt-6 inline-flex rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
    >
      Volver a la cotización
    </Link>
  </div>
);
