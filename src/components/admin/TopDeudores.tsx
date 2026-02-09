'use client'

import { useState, useEffect, useRef } from 'react'
import { useReactToPrint } from 'react-to-print'
import { supabase } from '@/lib/supabase'
import { obtenerDeudoresPaginados } from '@/actions/admin'
import { DocumentoRequerimiento } from './DocumentoRequerimiento'
import { calcularEstadoCuenta, TarifaConfig } from '@/lib/calculadora'
import { FileText, ChevronLeft, ChevronRight, Search, Loader2 } from 'lucide-react'

// --- HELPER: Redondeo Financiero a 2 decimales (Evita errores de centavos) ---
const money = (val: number) => {
    return Math.round((val + Number.EPSILON) * 100) / 100;
}

// --- HELPER VISUAL: Estimación rápida para la tabla (No es el cálculo final) ---
const estimarDeudaVisual = (ultimoAnio: number) => {
    const anioActual = 2026;
    const aniosDeuda = anioActual - (ultimoAnio || 2020);
    // Promedio simple solo para mostrar en la lista rápida
    return aniosDeuda * 1500;
}

export default function TopDeudores() {
    // Estados de Datos
    const [deudores, setDeudores] = useState<any[]>([])
    const [tarifasMap, setTarifasMap] = useState<Record<number, TarifaConfig>>({})

    // Estados de UI
    const [loading, setLoading] = useState(false)
    const [pagina, setPagina] = useState(0)
    const [total, setTotal] = useState(0)
    const [busqueda, setBusqueda] = useState('')

    // Estados de Impresión
    const [datosImpresion, setDatosImpresion] = useState<any>(null)
    const printRef = useRef<HTMLDivElement>(null)

    // Hook de impresión
    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `Requerimiento-${datosImpresion?.cuenta || 'Fiscal'}`,
    });

    // 1. CARGAR TARIFAS (Al iniciar)
    useEffect(() => {
        const cargarTarifas = async () => {
            const { data } = await supabase.from('tarifas_config').select('*')
            if (data) {
                const mapa: Record<number, TarifaConfig> = {}
                data.forEach((t: any) => mapa[t.anio] = t)
                setTarifasMap(mapa)
            }
        }
        cargarTarifas()
    }, [])

    // 2. CARGAR DEUDORES (Al cambiar página o búsqueda)
    const cargarDeudores = async () => {
        setLoading(true)
        // Llama a tu Server Action (que ahora usa la VISTA SQL)
        const res = await obtenerDeudoresPaginados(pagina, 10, busqueda)
        if (res.success) {
            setDeudores(res.data || [])
            setTotal(res.total || 0)
        }
        setLoading(false)
    }

    useEffect(() => { cargarDeudores() }, [pagina, busqueda])

    // 3. LÓGICA DE PREPARACIÓN DE DOCUMENTO (EL CÁLCULO REAL)
    const prepararImpresion = (item: any) => {
        // Validamos que tengamos tarifas cargadas
        if (Object.keys(tarifasMap).length === 0) {
            alert("Cargando tarifas... intenta de nuevo en un segundo.");
            return;
        }

        const fechaInicio = item.fecha_inicio_servicio || 2020;
        const ultimoAnio = item.ultimo_anio_pagado || 2020;
        const esPensionado = item.contribuyentes.es_pensionado;

        // A) EJECUTAMOS LA CALCULADORA REAL
        const estadoCuenta = calcularEstadoCuenta(
            fechaInicio,
            ultimoAnio,
            esPensionado,
            tarifasMap
        );

        // B) CLASIFICAMOS LOS MONTOS PARA EL PDF
        let sumaCuotas = 0;
        let sumaRecargos = 0;
        let sumaMultas = 0;
        let sumaGastos = 0;

        // Recorremos el detalle año por año
        estadoCuenta.detalle.forEach((anio: any) => {
            if (anio.estado === 'DEUDA' && anio.desglose) {
                anio.desglose.forEach((concepto: any) => {
                    const nombre = concepto.concepto.toLowerCase();
                    const monto = Number(concepto.monto);

                    if (nombre.includes('recargo')) {
                        sumaRecargos += monto;
                    } else if (nombre.includes('multa')) {
                        sumaMultas += monto;
                    } else if (nombre.includes('gasto') || nombre.includes('ejecucion')) {
                        sumaGastos += monto;
                    } else {
                        // Agua, Saneamiento, Infraestructura -> Todo esto es "CUOTA"
                        sumaCuotas += monto;
                    }
                });
            }
        });

        // C) REDONDEO FINAL (Para que cuadre al centavo)
        const cuotaFinal = money(sumaCuotas);
        const recargoFinal = money(sumaRecargos);
        const multaFinal = money(sumaMultas);
        const gastoFinal = money(sumaGastos);

        // Sumamos los redondeados para obtener el total del documento
        const totalDocumento = money(cuotaFinal + recargoFinal + multaFinal + gastoFinal);

        // D) SETEAMOS DATOS Y MANDAMOS IMPRIMIR
        setDatosImpresion({
            folio: Math.floor(Math.random() * 9000) + 1000, // Generar folio aleatorio o secuencial
            contribuyente: item.contribuyentes.nombre_completo,
            direccion: `${item.calle} #${item.numero_exterior}, ${item.colonia}`,
            cuenta: item.cuenta_catastral,
            periodo: `${ultimoAnio + 1}-2026`,
            desglose: {
                cuota: cuotaFinal,
                recargos: recargoFinal,
                multa: multaFinal,
                gastos: gastoFinal,
                total: totalDocumento
            }
        });

        // Esperamos un momento para que React renderice el componente oculto
        setTimeout(() => {
            handlePrint();
        }, 200);
    }

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

            {/* DOCUMENTO OCULTO PARA IMPRIMIR */}
            <div style={{ display: 'none' }}>
                {datosImpresion && <DocumentoRequerimiento ref={printRef} {...datosImpresion} />}
            </div>

            {/* HEADER DE LA TABLA */}
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50">
                <div>
                    <h3 className="font-bold text-slate-700">Padrón de Rezago</h3>
                    <p className="text-xs text-slate-500">Total detectado: {total} deudores</p>
                </div>

                {/* Buscador interno */}
                <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                        className="pl-9 pr-4 py-2 border rounded-lg text-sm w-64 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        placeholder="Buscar por nombre o cuenta..."
                        onChange={(e) => { setBusqueda(e.target.value); setPagina(0); }}
                    />
                </div>
            </div>

            {/* TABLA */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-xs">
                        <tr>
                            <th className="p-4">Cuenta</th>
                            <th className="p-4">Contribuyente</th>
                            <th className="p-4 text-center">Último Pago</th>
                            <th className="p-4 text-center">Deuda Aprox.</th>
                            <th className="p-4 text-center">Acción</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr><td colSpan={5} className="p-8 text-center"><Loader2 className="animate-spin mx-auto text-blue-500" /></td></tr>
                        ) : deudores.length > 0 ? (
                            deudores.map((d) => (
                                <tr key={d.id} className="hover:bg-blue-50 transition-colors group">
                                    <td className="p-4 font-mono font-bold text-slate-600">{d.cuenta_catastral}</td>
                                    <td className="p-4 font-bold text-slate-800">{d.contribuyentes.nombre_completo}</td>
                                    <td className="p-4 text-center">
                                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">
                                            {d.ultimo_anio_pagado || 'N/D'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-center font-mono text-slate-600">
                                        ${estimarDeudaVisual(d.ultimo_anio_pagado).toLocaleString()}
                                    </td>
                                    <td className="p-4 text-center">
                                        <button
                                            onClick={() => prepararImpresion(d)}
                                            className="flex items-center gap-2 mx-auto bg-white border border-red-200 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm"
                                        >
                                            <FileText className="w-3 h-3" /> REQUERIR
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan={5} className="p-8 text-center text-slate-400">No se encontraron deudores.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* PAGINACIÓN */}
            <div className="p-4 border-t border-slate-100 flex justify-between items-center bg-slate-50">
                <button
                    disabled={pagina === 0}
                    onClick={() => setPagina(p => p - 1)}
                    className="flex items-center gap-1 px-3 py-1 bg-white border rounded hover:bg-slate-100 disabled:opacity-50 text-xs font-bold transition-colors"
                >
                    <ChevronLeft className="w-3 h-3" /> Anterior
                </button>
                <span className="text-xs text-slate-500">Página {pagina + 1}</span>
                <button
                    disabled={(pagina + 1) * 10 >= total}
                    onClick={() => setPagina(p => p + 1)}
                    className="flex items-center gap-1 px-3 py-1 bg-white border rounded hover:bg-slate-100 disabled:opacity-50 text-xs font-bold transition-colors"
                >
                    Siguiente <ChevronRight className="w-3 h-3" />
                </button>
            </div>
        </div>
    )
}