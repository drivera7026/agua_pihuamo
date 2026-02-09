'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Loader2, AlertCircle } from 'lucide-react'

interface Props {
    tabla: 'cat_colonias' | 'cat_calles';
    label: string;
    valor: string;
    onChange: (val: string) => void;
}

export default function CatalogoSelect({ tabla, label, valor, onChange }: Props) {
    const [opciones, setOpciones] = useState<string[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const cargar = async () => {
            console.log(`🔄 Cargando catálogo: ${tabla}...`)

            const { data, error } = await supabase
                .from(tabla)
                .select('nombre')
                .order('nombre')
                .limit(1000) // Límite de seguridad

            if (error) {
                console.error(`❌ Error cargando ${tabla}:`, error)
                setError(error.message)
            } else if (data) {
                console.log(`✅ ${tabla} cargado. Registros: ${data.length}`)
                setOpciones(data.map(d => d.nombre))
            }
            setLoading(false)
        }
        cargar()
    }, [tabla])

    // ID único para evitar conflictos si usas el componente 2 veces
    const dataListId = `lista-${tabla}-${label.replace(/\s+/g, '')}`

    return (
        <div className="w-full">
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">{label}</label>

            {loading && (
                <div className="text-xs text-blue-500 flex items-center gap-1 mb-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Cargando opciones...
                </div>
            )}

            {error && (
                <div className="text-xs text-red-500 flex items-center gap-1 mb-1">
                    <AlertCircle className="w-3 h-3" /> Error: {error}
                </div>
            )}

            <input
                type="text"
                list={dataListId}
                value={valor}
                onChange={(e) => onChange(e.target.value.toUpperCase())}
                className="w-full border p-2 rounded uppercase focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700"
                placeholder={`ESCRIBE PARA BUSCAR ${label}...`}
                autoComplete="off" // Importante para que no se mezcle con el historial del navegador
            />

            {/* LA LISTA OCULTA MÁGICA */}
            <datalist id={dataListId}>
                {opciones.map((opc, i) => (
                    <option key={i} value={opc} />
                ))}
            </datalist>

            <div className="text-[10px] text-gray-400 mt-1 text-right">
                {opciones.length} opciones disponibles
            </div>
        </div>
    )
}