'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase' // <--- Necesitamos supabase para ver el rol
import { ArrowLeft, UserPlus, Home, Coins, Users, Loader2 } from 'lucide-react'

import ContribuyentesManager from '@/components/admin/ContribuyentesManager'
import PrediosManager from '@/components/admin/PrediosManager'
import TarifasManager from '@/components/admin/TarifasManager'
import UsuariosManager from '@/components/admin/UsuariosManager'

export default function RegistrosPage() {
    const [tab, setTab] = useState('contribuyentes')
    const [rol, setRol] = useState<string | null>(null) // <--- Estado para el rol
    const [loading, setLoading] = useState(true)

    // VERIFICAR ROL AL CARGAR
    useEffect(() => {
        const checkRol = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data } = await supabase.from('perfiles_usuarios').select('rol').eq('id', user.id).single()
                setRol(data?.rol || 'cajero')
            }
            setLoading(false)
        }
        checkRol()
    }, [])

    if (loading) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-800">

            {/* HEADER */}
            <div className="max-w-6xl mx-auto mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Registro de Datos</h1>
                    <p className="text-slate-500 text-sm">Alta de Contribuyentes y Predios</p>
                </div>

                {/* Si es Admin vuelve al Dashboard, si es Cajero vuelve a Caja */}
                <Link href={rol === 'admin' ? "/admin" : "/"} className="text-slate-500 hover:text-blue-700 flex items-center gap-1 text-sm font-bold">
                    <ArrowLeft className="w-4 h-4" /> Volver
                </Link>
            </div>

            <div className="max-w-6xl mx-auto bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden min-h-[600px]">

                {/* NAVEGACIÓN (TABS) FILTRADA */}
                <div className="flex border-b bg-slate-50 overflow-x-auto">
                    <TabButton active={tab === 'contribuyentes'} onClick={() => setTab('contribuyentes')} icon={<UserPlus />} label="Contribuyentes" />
                    <TabButton active={tab === 'predios'} onClick={() => setTab('predios')} icon={<Home />} label="Predios" />

                    {/* SOLO EL ADMIN VE ESTAS PESTAÑAS */}
                    {rol === 'admin' && (
                        <>
                            <TabButton active={tab === 'tarifas'} onClick={() => setTab('tarifas')} icon={<Coins />} label="Tarifas / Conceptos" />
                            <TabButton active={tab === 'usuarios'} onClick={() => setTab('usuarios')} icon={<Users />} label="Usuarios Caja" />
                        </>
                    )}
                </div>

                {/* CONTENIDO */}
                <div className="p-6">
                    {tab === 'contribuyentes' && <ContribuyentesManager />}
                    {tab === 'predios' && <PrediosManager />}

                    {/* Protección extra por si intenta forzar la vista */}
                    {rol === 'admin' && tab === 'tarifas' && <TarifasManager />}
                    {rol === 'admin' && tab === 'usuarios' && <UsuariosManager />}
                </div>
            </div>
        </div>
    )
}

function TabButton({ active, onClick, icon, label }: any) {
    return (
        <button
            onClick={onClick}
            className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap
            ${active ? 'bg-white text-blue-600 border-t-2 border-blue-600' : 'text-slate-500 hover:bg-slate-100'}`}
        >
            <span className="w-4 h-4">{icon}</span> {label}
        </button>
    )
}