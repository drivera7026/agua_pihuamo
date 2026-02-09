'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase' // <--- AQUÍ USAMOS TU ARCHIVO EXISTENTE
import { ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react'

export default function SwitchDecreto() {
    const [activo, setActivo] = useState(false)
    const [loading, setLoading] = useState(true)

    // Ya no necesitamos inicializar "createClient()" porque importamos "supabase" directo

    useEffect(() => {
        const load = async () => {
            const { data } = await supabase
                .from('configuracion')
                .select('valor_booleano')
                .eq('clave', 'decreto_activo')
                .single()

            if (data) setActivo(data.valor_booleano)
            setLoading(false)
        }
        load()
    }, [])

    const toggle = async () => {
        const nuevoEstado = !activo
        if (!confirm(`¿Estás seguro de ${nuevoEstado ? 'ACTIVAR' : 'DESACTIVAR'} el decreto de condonación?`)) return;

        setLoading(true)
        const { error } = await supabase
            .from('configuracion')
            .update({ valor_booleano: nuevoEstado })
            .eq('clave', 'decreto_activo')

        if (!error) {
            setActivo(nuevoEstado)
            alert(`Decreto ${nuevoEstado ? 'ACTIVADO' : 'DESACTIVADO'}. Los cajeros deben recargar la página para ver los cambios.`)
        } else {
            console.error(error)
            alert("Error al cambiar configuración")
        }
        setLoading(false)
    }

    if (loading) return <Loader2 className="w-5 h-5 animate-spin text-slate-400" />

    return (
        <button
            onClick={toggle}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all w-full
            ${activo
                    ? 'bg-green-100 border-green-300 text-green-800 hover:bg-green-200'
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'}`}
        >
            <div className={`p-2 rounded-full ${activo ? 'bg-green-500 text-white' : 'bg-slate-300 text-white'}`}>
                {activo ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
            </div>
            <div className="text-left">
                <p className="font-bold text-sm">Condonación de Recargos</p>
                <p className="text-xs opacity-80">{activo ? 'ACTIVO (0% Recargos)' : 'INACTIVO (Cobro Normal)'}</p>
            </div>
        </button>
    )
}