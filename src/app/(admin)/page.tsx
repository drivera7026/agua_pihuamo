'use client'
import { ArrowLeft } from 'lucide-react'
import { useCajero } from '@/hooks/useCajero'

// Componentes
import HeaderCajero from '@/components/cajero/HeaderCajero'
import ModalCorte from '@/components/cajero/ModalCorte'
import Buscador from '@/components/cajero/Buscador'
import ListaResultados from '@/components/cajero/ListaResultados'
import VistaExito from '@/components/cajero/VistaExito'
import InfoCliente from '@/components/cajero/InfoCliente'
import FormularioPago from '@/components/cajero/FormularioPago'
import HistorialPagos from '@/components/cajero/HistorialPagos' // Ya actualizado con checkboxes
import EstadoVacio from '@/components/cajero/EstadoVacio'

// Tickets
import { TicketPago } from '@/components/TicketPago'
import { ReporteCorte } from '@/components/ReporteCorte'

export default function CajeroPage() {
  const logic = useCajero()

  const mostrarBienvenida = !logic.predio && logic.resultados.length === 0 && !logic.datosTicket;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">

      {/* --- IMPRESIÓN (Invisible) --- */}
      <div style={{ display: 'none' }}>
        {logic.datosTicket && <TicketPago ref={logic.ticketRef} {...logic.datosTicket} />}
        {logic.resumenCorte && (
          <ReporteCorte
            ref={logic.ticketCorteRef}
            resumen={logic.resumenCorte}
            cajera="Cajera en Turno"
            folioSesion={logic.sesionId}
            fechaInicio={new Date().toLocaleDateString()}
            fechaFin={new Date().toLocaleString()}
          />
        )}
      </div>

      <HeaderCajero
        rol={logic.rol}
        onCorte={logic.abrirCorte}
        onSalir={logic.cerrarSesionTotal}
      />

      <main className="max-w-[1600px] mx-auto px-6 pb-20"> {/* Hice más ancho el contenedor para que quepan las 3 columnas */}

        {/* ZONA DE BÚSQUEDA */}
        {!logic.predio && !logic.datosTicket && (
          <div className="bg-white p-8 rounded-2xl shadow-xl shadow-slate-200 border border-slate-100 mb-8 max-w-4xl mx-auto transition-all">
            <h2 className="text-center text-slate-400 font-bold text-xs uppercase tracking-widest mb-4">
              Búsqueda General del Padrón
            </h2>
            <Buscador
              busqueda={logic.busqueda}
              setBusqueda={logic.setBusqueda}
              buscar={logic.buscarContribuyente}
              loading={logic.loading}
            />
          </div>
        )}

        {mostrarBienvenida && <EstadoVacio />}

        {!logic.predio && logic.resultados.length > 0 && (
          <ListaResultados resultados={logic.resultados} seleccionar={logic.seleccionarPredio} />
        )}

        {logic.datosTicket && !logic.predio && (
          <div className="max-w-xl mx-auto mt-10">
            <VistaExito
              folio={logic.datosTicket.folio}
              onImprimir={logic.handlePrintTicket}
              onNuevo={() => { logic.setDatosTicket(null); logic.setBusqueda('') }}
            />
          </div>
        )}

        {/* --- PANTALLA PRINCIPAL DE COBRO --- */}
        {logic.predio && logic.estadoCuenta && (
          <div className="animate-in fade-in zoom-in-95 duration-300">

            <button
              onClick={() => logic.setPredio(null)}
              className="mb-6 px-4 py-2 bg-white border border-slate-200 rounded-full text-sm font-bold text-slate-500 hover:text-blue-600 hover:border-blue-300 transition-all flex items-center gap-2 shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" /> Cancelar y Volver
            </button>

            {/* --- LAYOUT DE 3 COLUMNAS --- */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

              {/* COLUMNA 1: DATOS CLIENTE (Ancho 3/12) */}
              <div className="lg:col-span-3 space-y-6">
                <InfoCliente
                  predio={logic.predio}
                  subiendoIne={logic.subiendoIne}
                  onSubirIne={logic.handleSubirIne}
                  onEliminarIne={logic.handleEliminarIne}
                />
              </div>

              {/* COLUMNA 2: TABLA DE ADEUDOS (Ancho 6/12 - La más ancha) */}
              <div className="lg:col-span-6">
                <HistorialPagos
                  detalle={logic.estadoCuenta.detalle}
                  foliosPorAnio={logic.foliosPorAnio}
                  // --- PASAMOS LOS CHECKBOXES ---
                  aniosSeleccionados={logic.aniosSeleccionados}
                  toggleAnioPago={logic.toggleAnioPago}
                />
              </div>

              {/* COLUMNA 3: TARJETA DE COBRO (Ancho 3/12 - Fija a la derecha) */}
              <div className="lg:col-span-3 sticky top-6">
                {/* Tarjeta de Resumen Rápido antes del Formulario */}
                <div className="bg-blue-600 text-white p-6 rounded-t-xl shadow-lg mb-0 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <ArrowLeft className="w-24 h-24 rotate-180" />
                  </div>
                  <p className="text-blue-100 text-xs font-bold uppercase mb-1">Total a Pagar</p>
                  <h2 className="text-4xl font-black tracking-tight">
                    ${logic.totalSeleccionado.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </h2>
                  <p className="text-sm text-blue-200 mt-2 font-medium">
                    {logic.aniosSeleccionados.length} año(s) seleccionados
                  </p>
                </div>

                {/* Formulario de Pago (Ahora debajo del resumen azul) */}
                <div className="bg-white rounded-b-xl shadow-lg border-x border-b border-slate-200 p-6 pt-6">
                  <FormularioPago
                    metodoPago={logic.metodoPago} setMetodoPago={logic.setMetodoPago}
                    requiereFactura={logic.requiereFactura} setRequiereFactura={logic.setRequiereFactura}
                    datosFiscales={logic.datosFiscales} setDatosFiscales={logic.setDatosFiscales}
                    // OJO: AQUÍ PASAMOS EL TOTAL PARCIAL, NO EL GRAN TOTAL
                    total={logic.totalSeleccionado}
                    pagando={logic.pagando}
                    onCobrar={logic.handleCobrar}
                    cliente={logic.predio.contribuyentes.nombre_completo}
                    cuenta={logic.predio.cuenta_catastral}
                    // Pasamos solo items seleccionados para mostrar en el modal de confirmación si quieres
                    items={logic.estadoCuenta.detalle.filter((d: any) => logic.aniosSeleccionados.includes(d.anio))}
                  />
                </div>
              </div>

            </div>
          </div>
        )}
      </main>

      <ModalCorte
        open={logic.modalCorteOpen}
        resumen={logic.resumenCorte}
        onClose={() => logic.setModalCorteOpen(false)}
        onPrint={logic.handlePrintCorte}
        onConfirm={() => {
          if (confirm("¿Seguro que deseas cerrar el turno?")) logic.cerrarSesionTotal();
        }}
      />
    </div>
  )
}