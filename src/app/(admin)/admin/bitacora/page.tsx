'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, History, Search, User } from 'lucide-react'

export default function BitacoraPage() {
    const [logs, setLogs] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    const cargarLogs = async () => {
        setLoading(true)
        // Traemos la bitácora + el nombre del usuario que hizo la acción
        // Usamos un join implícito si tienes la relación definida, o select simple
        const { data, error } = await supabase
            .from('bitacora')
            .select(`
        *,
        perfiles_usuarios ( nombre_completo, rol )
      `)
            .order('created_at', { ascending: false })
            .limit(100)

        if (error) console.error("Error cargando bitácora:", error.message)
        setLogs(data || [])
        setLoading(false)
    }

    useEffect(() => { cargarLogs() }, [])

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-800">

            <div className="max-w-6xl mx-auto mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <History className="w-8 h-8 text-blue-600" /> Bitácora de Movimientos
                    </h1>
                    <p className="text-slate-500 text-sm">Registro de auditoría y seguridad</p>
                </div>
                <Link href="/admin" className="text-slate-500 hover:text-blue-700 flex items-center gap-1 text-sm font-bold">
                    <ArrowLeft className="w-4 h-4" /> Volver al Dashboard
                </Link>
            </div>

            <div className="max-w-6xl mx-auto bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-100 text-slate-600 uppercase font-bold text-xs">
                        <tr>
                            <th className="p-4">Fecha / Hora</th>
                            <th className="p-4">Usuario</th>
                            <th className="p-4">Acción</th>
                            <th className="p-4">Detalle</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {logs.map(log => (
                            <tr key={log.id} className="hover:bg-slate-50">
                                <td className="p-4 text-slate-500 whitespace-nowrap">
                                    {new Date(log.created_at).toLocaleDateString()} <br />
                                    <span className="text-xs">{new Date(log.created_at).toLocaleTimeString()}</span>
                                </td>
                                <td className="p-4">
                                    <div className="font-bold text-slate-700 flex items-center gap-2">
                                        <User className="w-3 h-3 text-slate-400" />
                                        {/* Si no encuentra el perfil (ej. usuario borrado), muestra 'Usuario' */}
                                        {log.perfiles_usuarios?.nombre_completo || 'Usuario'}
                                    </div>
                                    <span className="text-[10px] bg-slate-100 px-1 rounded uppercase text-slate-500">
                                        {log.perfiles_usuarios?.rol || '-'}
                                    </span>
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded text-[10px] font-bold border ${log.accion === 'PAGO' ? 'bg-green-50 text-green-700 border-green-200' :
                                            log.accion === 'ALTA' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                log.accion === 'BAJA' ? 'bg-red-50 text-red-700 border-red-200' :
                                                    'bg-gray-50 text-gray-700 border-gray-200'
                                        }`}>
                                        {log.accion}
                                    </span>
                                    <div className="text-[10px] text-gray-400 mt-1 uppercase">{log.tabla}</div>
                                </td>
                                <td className="p-4 text-slate-600">
                                    {log.detalle}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {logs.length === 0 && !loading && (
                    <div className="p-8 text-center text-gray-400">No hay movimientos registrados aún.</div>
                )}
                {loading && <div className="p-8 text-center text-gray-400">Cargando historial...</div>}
            </div>
        </div>
    )
}