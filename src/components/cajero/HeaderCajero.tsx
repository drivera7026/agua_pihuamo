'use client'
import Link from 'next/link'
import Image from 'next/image'
import { PlusCircle, LayoutDashboard, LogOut, Receipt } from 'lucide-react'
import SwitchDecreto from '@/components/admin/SwitchDecreto'

interface Props {
    rol: string | null;
    onCorte: () => void;
    onSalir: () => void;
}

export default function HeaderCajero({ rol, onCorte, onSalir }: Props) {
    return (
        <header className="bg-white text-white shadow-md mb-8">
            {/* Aumenté un poco el padding vertical (py-4 a py-6) para que quepa mejor el logo grande */}
            <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-6">

                {/* IZQUIERDA: LOGO Y TÍTULOS */}
                <div className="flex items-center gap-6 w-full md:w-auto">

                    {/* --- CAMBIO AQUÍ: CONTENEDOR RECTANGULAR --- */}
                    {/* Quitamos w-14. Ahora tiene h-20 (80px altura) y ancho automático o mínimo de 200px */}
                    <div className="bg-white px-4 py-2 rounded-xl shrink-0 h-20 min-w-[220px] flex items-center justify-center shadow-sm">
                        <Image
                            src="/logo-ayuntamiento.png"
                            alt="Logo Ayuntamiento"
                            width={240}  // Definimos un ancho base mayor para que Next.js sepa que es horizontal
                            height={80}  // Altura base
                            className="h-full w-auto object-contain" // Esto hace que la imagen llene la altura sin deformarse
                            priority // Carga prioritaria para que no parpadee
                        />
                    </div>
                    {/* ------------------------------------------- */}

                    <div className="hidden md:block"> {/* Ocultamos texto en celular si el logo ya dice mucho, o lo dejamos */}
                        <h1 className="text-2xl font-bold uppercase tracking-wide leading-tight text-gray-600">
                            Agua Potable<br />Pihuamo
                        </h1>
                        <div className="flex items-center gap-2 text-shadow-black text-sm font-medium mt-1">
                            <span className="bg-blue-800 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider border border-blue-700">Oficial</span>
                            <span className='text-gray-500'>Caja y Recaudación</span>
                        </div>
                    </div>
                </div>

                {/* DERECHA: BOTONES (Sin cambios mayores, solo ajustes responsivos) */}
                <div className="flex items-center gap-3 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto justify-end">
                    {rol === 'admin' && (
                        <>
                            {/* AQUÍ PONEMOS EL SWITCH (Con ancho controlado) */}
                            <div className="w-[260px] hidden lg:block scale-90 origin-right">
                                <SwitchDecreto />
                            </div>

                            <Link href="/admin" className="flex items-center gap-2 px-4 py-2.5 bg-blue-800 text-blue-100 hover:bg-blue-700 hover:text-white rounded-lg font-bold text-sm transition-all whitespace-nowrap shadow-sm">
                                <LayoutDashboard className="w-4 h-4" /> <span className="hidden lg:inline">Dashboard</span>
                            </Link>
                        </>
                    )}

                    <Link href="/admin/altas" className="flex items-center gap-2 px-4 py-2.5 bg-blue-800 hover:bg-white/20 text-white border border-white/20 rounded-lg font-bold text-sm backdrop-blur-sm transition-all whitespace-nowrap">
                        <PlusCircle className="w-4 h-4" /> <span className="hidden lg:inline">Altas</span>
                    </Link>

                    <button
                        onClick={onCorte}
                        className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-900/20 rounded-lg font-bold text-sm transition-all whitespace-nowrap"
                    >
                        <Receipt className="w-4 h-4" /> Corte
                    </button>

                    <button
                        onClick={onSalir}
                        className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-sm transition-all"
                        title="Cerrar Sesión"
                    >
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </header>
    )
}