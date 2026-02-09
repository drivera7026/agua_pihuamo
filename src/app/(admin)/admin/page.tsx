// src/app/admin/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase' // Asegúrate que esta ruta sea correcta según tu proyecto
import {
    ArrowLeft, DollarSign, CreditCard, Banknote, RefreshCcw,
    Calendar, LogOut, PlusCircle, History, AlertTriangle, TrendingUp
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DashboardCharts from '@/components/admin/DashboardCharts' // <--- TU COMPONENTE NUEVO

export default function AdminPage() {
    const router = useRouter()

    // --- ESTADOS PARA CORTE DE CAJA (TU CÓDIGO ORIGINAL) ---
    const [pagosHoy, setPagosHoy] = useState<any[]>([])
    const [totalesHoy, setTotalesHoy] = useState({ efectivo: 0, tarjeta: 0, transferencia: 0, total: 0 })

    // --- ESTADOS PARA EL DASHBOARD GLOBAL (NUEVO) ---
    const [dataPadron, setDataPadron] = useState<any[]>([])
    const [topMorosos, setTopMorosos] = useState<any[]>([])
    const [ingresosChart, setIngresosChart] = useState<any[]>([])

    const [loading, setLoading] = useState(true)

    // 1. CARGAR TODO (Función Maestra)
    const cargarDatos = async () => {
        setLoading(true)

        // A. CALCULAR RANGOS DE FECHA PARA HOY
        const hoy = new Date()
        const inicioDia = new Date(hoy.setHours(0, 0, 0, 0)).toISOString()
        const finDia = new Date(hoy.setHours(23, 59, 59, 999)).toISOString()

        // B. EJECUTAR CONSULTAS EN PARALELO (Más rápido)
        const [
            resPagosHoy,
            resPadron,
            resMorosos,
            resIngresosHistoricos
        ] = await Promise.all([
            // 1. Pagos de HOY (Tu lógica original)
            supabase.from('pagos')
                .select(`*, predios ( cuenta_catastral, contribuyentes (nombre_completo) )`)
                .gte('fecha_pago', inicioDia)
                .lte('fecha_pago', finDia)
                .order('fecha_pago', { ascending: false }),

            // 2. Vista de Estatus del Padrón (Pastel)
            supabase.from('vista_resumen_adeudos').select('*'),

            // 3. Vista de Top Morosos
            supabase.from('vista_top_morosos').select('*').limit(20),

            // 4. Ingresos Históricos para gráfica de barras
            supabase.from('pagos')
                .select('total_pagado, metodo_pago')
                .gte('fecha_pago', '2026-01-01T00:00:00') // <--- ESTO ES LA CLAVE
                .lte('fecha_pago', '2026-12-31T23:59:59'),
        ])

        // --- PROCESAR PAGOS DE HOY ---
        if (resPagosHoy.data) {
            setPagosHoy(resPagosHoy.data)
            const t = { efectivo: 0, tarjeta: 0, transferencia: 0, total: 0 }
            resPagosHoy.data.forEach((p: any) => {
                const monto = Number(p.total_pagado)
                t.total += monto
                const metodo = p.metodo_pago?.toLowerCase() || 'efectivo'
                if (metodo.includes('efectivo')) t.efectivo += monto
                else if (metodo.includes('tarjeta')) t.tarjeta += monto
                else if (metodo.includes('transferencia')) t.transferencia += monto
            })
            setTotalesHoy(t)
        }

        // --- PROCESAR DASHBOARD GLOBAL ---
        if (resPadron.data) setDataPadron(resPadron.data)
        if (resMorosos.data) setTopMorosos(resMorosos.data)

        // --- AQUÍ ESTÁ LA CORRECCIÓN DE DEBUSEO ---
        if (resIngresosHistoricos.error) {
            console.error("❌ Error cargando ingresos:", resIngresosHistoricos.error)
            // Esto te mostrará si hay un error de permisos o nombres de columna
            alert("Error cargando gráficas: " + resIngresosHistoricos.error.message)
        }

        // ... más abajo en cargarDatos ...

        if (resIngresosHistoricos.data) {
            const chartData = resIngresosHistoricos.data
                .reduce((acc: any[], curr: any) => {
                    // Normalizar texto: "Efectivo", "efectivo " -> "efectivo"
                    const metodo = (curr.metodo_pago || 'otros').toLowerCase().trim();
                    const monto = Number(curr.total_pagado) || 0;

                    // Filtro de seguridad (opcional si ya filtramos por fecha, pero bueno dejarlo)
                    if (metodo.includes('migracion') || metodo.includes('excel')) return acc;

                    const existing = acc.find(i => i.metodo_pago === metodo)
                    if (existing) {
                        existing.total += monto
                    } else {
                        acc.push({ metodo_pago: metodo, total: monto })
                    }
                    return acc
                }, [])

            setIngresosChart(chartData)
        }

        setLoading(false)
    }

    const cerrarSesion = async () => {
        await supabase.auth.signOut()
        router.push('/login')
    }

    useEffect(() => {
        cargarDatos()
    }, [])

    // Calcular deuda total estimada para mostrarla arriba
    const deudaTotalEstimada = dataPadron.reduce((acc, curr) => acc + (curr.deuda_estimada || 0), 0);

    return (
        <div className="min-h-screen bg-slate-50 p-6 md:p-10 font-sans text-slate-800">

            {/* --- ENCABEZADO Y NAVEGACIÓN (TU CÓDIGO ORIGINAL) --- */}
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
                        <Calendar className="w-8 h-8 text-blue-600" /> Panel de Administración
                    </h1>
                    <p className="text-slate-500">
                        {new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </p>
                </div>

                <div className="flex flex-wrap gap-3 justify-center md:justify-end">
                    <Link href="/admin/altas" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium transition shadow-sm">
                        <PlusCircle className="w-4 h-4" /> Altas / Registros
                    </Link>
                    <Link href="/admin/bitacora" className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-800 text-sm font-medium transition shadow-sm">
                        <History className="w-4 h-4" /> Bitácora
                    </Link>
                    <button onClick={cargarDatos} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-sm font-medium transition shadow-sm">
                        <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Actualizar
                    </button>
                    <Link href="/" className="flex items-center gap-2 bg-blue-900 text-white px-5 py-2 rounded-lg font-medium hover:bg-blue-800 transition shadow-sm">
                        <ArrowLeft className="w-4 h-4" /> Ir a Caja
                    </Link>
                    <button onClick={cerrarSesion} className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 text-sm font-medium transition">
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <main className="max-w-7xl mx-auto space-y-8">

                {/* --- SECCIÓN 1: KPI DIARIOS (LO DE HOY) --- */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Tarjeta 1: Ingreso HOY */}
                    <div className="bg-blue-600 text-white p-6 rounded-2xl shadow-lg shadow-blue-200">
                        <div className="flex items-center gap-2 mb-2 opacity-90 text-sm font-medium uppercase">
                            <DollarSign className="w-4 h-4" /> Ingreso Hoy
                        </div>
                        <p className="text-3xl font-bold">${totalesHoy.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</p>
                    </div>

                    {/* Tarjeta 2: Cartera Vencida (NUEVO KPI) */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="flex items-center gap-2 mb-2 text-red-600 font-bold text-sm uppercase">
                            <AlertTriangle className="w-4 h-4" /> Deuda Total (Est.)
                        </div>
                        <p className="text-2xl font-bold text-slate-700">${deudaTotalEstimada.toLocaleString('es-MX')}</p>
                        <p className="text-xs text-slate-400 mt-1">Regla 5 años aplicada</p>
                    </div>

                    {/* Tarjeta 3: Efectivo Hoy */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="flex items-center gap-2 mb-2 text-green-600 font-bold text-sm uppercase"><Banknote className="w-4 h-4" /> Efectivo Hoy</div>
                        <p className="text-2xl font-bold text-slate-700">${totalesHoy.efectivo.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</p>
                    </div>

                    {/* Tarjeta 4: Tarjeta/Transf Hoy */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="flex items-center gap-2 mb-2 text-indigo-600 font-bold text-sm uppercase"><CreditCard className="w-4 h-4" /> Digital Hoy</div>
                        <p className="text-2xl font-bold text-slate-700">${(totalesHoy.tarjeta + totalesHoy.transferencia).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</p>
                    </div>
                </div>

                {/* --- SECCIÓN 2: GRÁFICAS Y ANÁLISIS (EL COMPONENTE NUEVO) --- */}
                <div>
                    <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-indigo-600" /> Estadísticas Generales del Padrón
                    </h2>
                    {/* Aquí insertamos el componente que creamos antes */}
                    <DashboardCharts
                        dataPadron={dataPadron}
                        dataIngresos={ingresosChart}
                        topMorosos={topMorosos}
                    />
                </div>

                {/* --- SECCIÓN 3: TABLA DE DETALLE DIARIO (TU CÓDIGO ORIGINAL) --- */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                        <h3 className="font-bold text-slate-700">Operaciones del Día (Detalle)</h3>
                        <span className="text-xs font-mono bg-slate-200 text-slate-600 px-2 py-1 rounded">{pagosHoy.length} movimientos</span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold text-xs">
                                <tr>
                                    <th className="px-6 py-4">Hora</th>
                                    <th className="px-6 py-4">Folio</th>
                                    <th className="px-6 py-4">Cuenta</th>
                                    <th className="px-6 py-4">Contribuyente</th>
                                    <th className="px-6 py-4">Método</th>
                                    <th className="px-6 py-4 text-right">Monto</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {pagosHoy.map((p) => (
                                    <tr key={p.id} className="hover:bg-blue-50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-slate-600 font-medium">
                                            {new Date(p.fecha_pago).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </td>
                                        <td className="px-6 py-4 font-mono text-xs text-slate-400">
                                            {p.folio_contpaq ? p.folio_contpaq.substring(0, 15) + '...' : 'PENDIENTE'}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="bg-slate-100 text-slate-700 font-mono text-xs px-2 py-1 rounded border">
                                                {p.predios?.cuenta_catastral}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-medium text-slate-800 truncate max-w-[200px]">
                                            {p.predios?.contribuyentes?.nombre_completo}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`text-xs font-bold px-2 py-1 rounded-full uppercase ${p.metodo_pago === 'efectivo' ? 'bg-green-100 text-green-700' :
                                                p.metodo_pago === 'tarjeta' ? 'bg-indigo-100 text-indigo-700' :
                                                    'bg-purple-100 text-purple-700'
                                                }`}>
                                                {p.metodo_pago}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right font-bold text-slate-700">
                                            ${Number(p.total_pagado).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                        </td>
                                    </tr>
                                ))}
                                {pagosHoy.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                                            No hay cobros registrados el día de hoy.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    )
}