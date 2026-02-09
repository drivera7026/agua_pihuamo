'use client'
import { Loader2 } from 'lucide-react'

interface Props {
    busqueda: string;
    setBusqueda: (v: string) => void;
    buscar: () => void;
    loading: boolean;
}

export default function Buscador({ busqueda, setBusqueda, buscar, loading }: Props) {
    return (
        <div className="bg-white p-6 rounded-xl shadow-sm mb-6 flex gap-4 items-center border border-gray-200 sticky top-0 z-10">
            <input
                type="text"
                placeholder="BUSCAR (NOMBRE, CUENTA O CALLE)..."
                className="flex-1 p-3 border rounded uppercase focus:ring-2 focus:ring-blue-500 outline-none"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && buscar()}
            />
            <button onClick={buscar} disabled={loading} className="bg-blue-600 text-white px-6 py-3 rounded font-bold hover:bg-blue-700 transition w-32 flex justify-center">
                {loading ? <Loader2 className="animate-spin" /> : 'BUSCAR'}
            </button>
        </div>
    )
}