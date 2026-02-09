'use client'

import { useState, useRef, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation' // <--- NECESARIO PARA STRIPE
import { Search, CreditCard, Loader2, CheckCircle, ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { calcularEstadoCuenta } from '@/lib/calculadora'
import { procesarPagoLinea } from '@/actions/pagoLinea'
import { crearSesionStripe } from '@/actions/stripe' // <--- TU NUEVA ACCIÓN
import { useReactToPrint } from 'react-to-print'
import { ReciboOficial } from '@/components/publico/ReciboOficial'
import HistorialPagos from '@/components/cajero/HistorialPagos'

// Helper simple para números a letras
import { numeroALetras } from '@/lib/numeroALetras'; // <--- NUEVO IMPORT

export default function PagosPage() {
    const searchParams = useSearchParams()
    const router = useRouter()

    // ESTADOS
    const [busqueda, setBusqueda] = useState('')
    const [loading, setLoading] = useState(false)
    const [predio, setPredio] = useState<any>(null)
    const [estadoCuenta, setEstadoCuenta] = useState<any>(null)
    const [foliosPorAnio, setFoliosPorAnio] = useState<Record<number, string>>({})

    // SELECCIÓN
    const [aniosSeleccionados, setAniosSeleccionados] = useState<number[]>([])
    const [totalPagar, setTotalPagar] = useState(0)

    // ESTADO DE PAGO
    const [pagoExitoso, setPagoExitoso] = useState(false)
    const [folioGenerado, setFolioGenerado] = useState('')
    const reciboRef = useRef<HTMLDivElement>(null)

    const handlePrint = useReactToPrint({
        contentRef: reciboRef,
        documentTitle: `Recibo-Agua-${folioGenerado}`
    })

    // --- 1. DETECTAR REGRESO DE STRIPE (IMPORTANTE) ---
    useEffect(() => {
        const procesarRegresoStripe = async () => {
            const exito = searchParams.get('exito');
            const sessionId = searchParams.get('session_id');

            // Si venimos de Stripe con éxito y no hemos procesado aún
            if (exito === 'true' && sessionId && !pagoExitoso) {
                setLoading(true);

                // A) Recuperar datos temporales del navegador
                const folioGuardado = localStorage.getItem('temp_pago_folio');
                const predioGuardado = JSON.parse(localStorage.getItem('temp_pago_predio') || '{}');
                const itemsGuardados = JSON.parse(localStorage.getItem('temp_pago_items') || '[]');
                const totalGuardado = Number(localStorage.getItem('temp_pago_total') || '0');

                if (folioGuardado && predioGuardado.id) {
                    // B) Guardar el pago oficialmente en Supabase
                    const res = await procesarPagoLinea(
                        predioGuardado.id,
                        totalGuardado,
                        itemsGuardados,
                        folioGuardado,
                        sessionId
                    );

                    if (res.success) {
                        // C) Restaurar estados para mostrar el recibo
                        setPredio(predioGuardado);
                        setFolioGenerado(folioGuardado);
                        setTotalPagar(totalGuardado);

                        // Reconstruimos un estadoCuenta mínimo para que el recibo funcione
                        setEstadoCuenta({ detalle: itemsGuardados });
                        setAniosSeleccionados(itemsGuardados.map((i: any) => i.anio));

                        setPagoExitoso(true);

                        // D) Limpiar memoria
                        localStorage.removeItem('temp_pago_folio');
                        localStorage.removeItem('temp_pago_predio');
                        localStorage.removeItem('temp_pago_items');
                        localStorage.removeItem('temp_pago_total');
                    } else {
                        alert("Hubo un error guardando su pago en el sistema: " + res.message);
                    }
                }
                setLoading(false);
            }
        }
        procesarRegresoStripe();
    }, [searchParams, pagoExitoso])

    // --- 2. BUSCAR ---
    const buscar = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setPredio(null); setPagoExitoso(false); setFoliosPorAnio({});

        const { data } = await supabase.from('predios')
            .select('*, contribuyentes(*), pagos(anio_fiscal_pagado, folio_contpaq)')
            .eq('cuenta_catastral', busqueda.trim().toUpperCase())
            .single()

        if (data) {
            const mapaFolios: Record<number, string> = {}
            if (data.pagos) {
                data.pagos.forEach((p: any) => {
                    if (p.folio_contpaq) mapaFolios[p.anio_fiscal_pagado] = p.folio_contpaq
                })
            }
            setFoliosPorAnio(mapaFolios)

            const tarifasRes = await supabase.from('tarifas_config').select('*');
            const tarifasMap: any = {};
            if (tarifasRes.data) tarifasRes.data.forEach((t: any) => tarifasMap[t.anio] = t);

            const ultimoAnio = data.pagos?.length > 0
                ? Math.max(...data.pagos.map((p: any) => p.anio_fiscal_pagado))
                : (data.ultimo_anio_pagado || 2020);

            const calculo = calcularEstadoCuenta(
                data.fecha_inicio_servicio,
                ultimoAnio,
                data.contribuyentes.es_pensionado,
                tarifasMap,
                false
            )

            setPredio(data)
            setEstadoCuenta(calculo)

            const deudas = calculo.detalle.filter((d: any) => d.estado === 'DEUDA').map((d: any) => d.anio);
            setAniosSeleccionados(deudas)
            setTotalPagar(calculo.granTotal)
        } else {
            alert("Cuenta no encontrada. Verifique sus datos.")
        }
        setLoading(false)
    }

    // --- 3. SELECCIÓN ---
    const toggleAnio = (anio: number) => {
        const listaDeuda = estadoCuenta.detalle.filter((d: any) => d.estado === 'DEUDA').sort((a: any, b: any) => a.anio - b.anio);
        const estaba = aniosSeleccionados.includes(anio);
        let nuevos = [];
        if (estaba) {
            nuevos = listaDeuda.filter((d: any) => d.anio < anio).map((d: any) => d.anio);
        } else {
            nuevos = listaDeuda.filter((d: any) => d.anio <= anio).map((d: any) => d.anio);
        }
        setAniosSeleccionados(nuevos);

        const nuevoTotal = estadoCuenta.detalle
            .filter((d: any) => nuevos.includes(d.anio))
            .reduce((acc: number, curr: any) => acc + curr.total, 0);

        setTotalPagar(Math.round((nuevoTotal + Number.EPSILON) * 100) / 100);
    }

    // --- 4. PAGAR CON STRIPE ---
    const handlePagar = async () => {
        if (!confirm(`¿Ir a pasarela de pago segura para pagar $${totalPagar.toLocaleString('es-MX')}?`)) return;

        setLoading(true)
        const folioWeb = `WEB-${Date.now()}`;
        const items = estadoCuenta.detalle.filter((d: any) => aniosSeleccionados.includes(d.anio));

        // A) Crear sesión en Stripe
        const res = await crearSesionStripe(
            items,
            totalPagar,
            predio.id,
            predio.cuenta_catastral,
            folioWeb
        );

        if (res.url) {
            // B) Guardar datos temporalmente antes de salir
            localStorage.setItem('temp_pago_folio', folioWeb);
            localStorage.setItem('temp_pago_predio', JSON.stringify(predio));
            localStorage.setItem('temp_pago_items', JSON.stringify(items));
            localStorage.setItem('temp_pago_total', totalPagar.toString());

            // C) Redirigir a Stripe
            window.location.href = res.url;
        } else {
            alert("Error al conectar con pasarela de pagos: " + res.error);
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center pt-10 px-4 font-sans pb-20">

            <div className="text-center mb-10">
                <h1 className="text-3xl font-bold text-blue-900">Pago en Línea de Agua Potable</h1>
                <p className="text-gray-500 mt-2">Consulta y paga tu servicio de manera segura y rápida</p>
            </div>

            {/* --- PASO 1: BUSCADOR --- */}
            {!predio && !pagoExitoso && (
                <form onSubmit={buscar} className="bg-white p-8 rounded-2xl shadow-xl max-w-lg w-full border border-gray-100">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Cuenta Catastral</label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Ej: U000123"
                            className="flex-1 border border-gray-300 rounded-lg px-4 py-3 text-lg uppercase outline-blue-500 font-bold text-gray-700"
                            required
                        />
                        <button disabled={loading} className="bg-blue-600 text-white px-6 rounded-lg font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-900/20">
                            {loading ? <Loader2 className="animate-spin" /> : <Search />}
                        </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-4 text-center">
                        Ingrese su número de cuenta tal como aparece en su recibo anterior.
                    </p>
                </form>
            )}

            {/* --- PASO 2: SELECCIÓN Y PAGO --- */}
            {predio && !pagoExitoso && (
                <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4">

                    {/* Izquierda: Datos y Lista */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                            <h2 className="text-xs font-bold text-gray-400 uppercase mb-1">Contribuyente</h2>
                            <p className="text-xl font-bold text-gray-800">{predio.contribuyentes.nombre_completo}</p>
                            <p className="text-gray-500 text-sm mt-1">{predio.calle} #{predio.numero_exterior}</p>
                            <div className="mt-3 inline-block bg-gray-100 px-3 py-1 rounded text-xs font-bold text-gray-600">
                                Cuenta: {predio.cuenta_catastral}
                            </div>
                        </div>

                        <HistorialPagos
                            detalle={estadoCuenta.detalle}
                            foliosPorAnio={foliosPorAnio}
                            aniosSeleccionados={aniosSeleccionados}
                            toggleAnioPago={toggleAnio}
                        />
                    </div>

                    {/* Derecha: Resumen Flotante */}
                    <div className="lg:col-span-1">
                        <div className="bg-white p-6 rounded-xl shadow-lg border border-blue-100 sticky top-10">
                            <h3 className="text-xs font-bold text-gray-400 uppercase mb-4">Resumen de Pago</h3>

                            <div className="flex justify-between items-end mb-2">
                                <span className="text-gray-600 font-medium">Total:</span>
                                <span className="text-4xl font-black text-blue-900">
                                    ${totalPagar.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                </span>
                            </div>

                            <p className="text-sm text-gray-500 mb-6 text-right">
                                {aniosSeleccionados.length} años seleccionados
                            </p>

                            <button
                                onClick={handlePagar}
                                disabled={loading || aniosSeleccionados.length === 0}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold shadow-lg shadow-blue-900/20 transition flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? <Loader2 className="animate-spin" /> : <CreditCard />}
                                Pagar con Tarjeta
                            </button>

                            <p className="text-[10px] text-gray-400 text-center mt-4 leading-tight">
                                Serás redirigido a una pasarela segura (Stripe).
                            </p>

                            <button onClick={() => setPredio(null)} className="w-full mt-4 flex items-center justify-center gap-2 text-sm text-red-500 hover:bg-red-50 py-2 rounded-lg transition">
                                <ArrowLeft className="w-4 h-4" /> Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- PASO 3: ÉXITO Y RECIBO --- */}
            {pagoExitoso && (
                <div className="max-w-lg w-full bg-white p-8 rounded-2xl shadow-xl text-center animate-in zoom-in border border-green-100">
                    <div className="mx-auto w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6 shadow-sm">
                        <CheckCircle className="w-10 h-10" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">¡Pago Exitoso!</h2>
                    <p className="text-gray-500 mb-8">Su pago ha sido procesado correctamente. Guarde su recibo.</p>

                    <button
                        onClick={() => handlePrint()}
                        className="w-full bg-slate-800 text-white py-4 rounded-xl font-bold hover:bg-slate-900 transition mb-4 shadow-lg flex items-center justify-center gap-2"
                    >
                        Descargar Recibo Oficial
                    </button>

                    <button
                        onClick={() => { setPredio(null); setPagoExitoso(false); router.replace('/pagos') }}
                        className="text-blue-600 text-sm hover:underline mt-2"
                    >
                        Volver al inicio
                    </button>

                    {/* Componente oculto para impresión */}
                    <div className="hidden">
                        <ReciboOficial
                            ref={reciboRef}
                            folio={folioGenerado}
                            fecha={new Date().toLocaleDateString()}
                            contribuyente={predio.contribuyentes.nombre_completo}
                            direccion={`${predio.calle} #${predio.numero_exterior}`}
                            cuenta={predio.cuenta_catastral}
                            items={estadoCuenta.detalle.filter((d: any) => aniosSeleccionados.includes(d.anio))}
                            total={totalPagar}
                            totalLetra={numeroALetras(totalPagar)}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}