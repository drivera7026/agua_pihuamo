'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { guardarPredio, eliminarPredio } from '@/actions/admin'
import { Edit, Trash2, Search, Loader2, Save, X, User } from 'lucide-react'
import CatalogoSelect from '@/components/ui/CatalogoSelect' // <--- 1. IMPORTAR

export default function PrediosManager() {
    const [data, setData] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [busqueda, setBusqueda] = useState('')
    const [modalOpen, setModalOpen] = useState(false)
    const [registroEditar, setRegistroEditar] = useState<any>(null)

    // --- 2. ESTADOS TEMPORALES PARA EL FORMULARIO ---
    const [formCalle, setFormCalle] = useState('')
    const [formColonia, setFormColonia] = useState('')

    const cargarDatos = async () => {
        setLoading(true)
        let query = supabase.from('predios')
            .select('*, contribuyentes(nombre_completo)')
            .order('cuenta_catastral', { ascending: true }).limit(50)

        if (busqueda.length > 2) query = query.or(`cuenta_catastral.ilike.%${busqueda}%,calle.ilike.%${busqueda}%`)
        const { data: res } = await query
        setData(res || [])
        setLoading(false)
    }

    useEffect(() => { cargarDatos() }, [busqueda])

    const abrirModal = (item: any) => {
        setRegistroEditar(item)
        // Inicializamos los estados con los valores actuales del predio
        setFormCalle(item.calle || '')
        setFormColonia(item.colonia || '')
        setModalOpen(true)
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        formData.append('id', registroEditar.id)
        formData.append('propietario_id', registroEditar.propietario_id)

        // --- 3. AGREGAR MANUALMENTE LOS VALORES DEL CATÁLOGO ---
        // Como CatalogoSelect no es un input nativo simple, aseguramos que se mande el valor del estado
        formData.set('calle', formCalle)
        formData.set('colonia', formColonia)

        const res = await guardarPredio(formData)

        if (res.success) {
            setModalOpen(false)
            cargarDatos()
            alert("Dirección actualizada correctamente.")
        } else {
            alert("Error: " + res.message)
        }
        setLoading(false)
    }

    const handleDelete = async (id: string) => {
        if (!confirm("¿Eliminar predio?")) return
        const res = await eliminarPredio(id)
        if (res.success) cargarDatos()
        else alert(res.message)
    }

    return (
        <div className="animate-in fade-in">
            {/* BARRA SUPERIOR (Igual que antes) */}
            <div className="flex justify-between items-center mb-6">
                <div className="relative w-64">
                    <Search className="absolute left-2 top-2.5 text-gray-400 w-4 h-4" />
                    <input placeholder="Buscar cuenta o calle..." className="w-full pl-8 p-2 border rounded" onChange={e => setBusqueda(e.target.value)} />
                </div>
                <div className="text-xs text-gray-500 bg-gray-100 p-2 rounded">
                    ℹ️ Para cambiar de dueño o crear nuevos, usa la pestaña <strong>Contribuyentes</strong>.
                </div>
            </div>

            {/* TABLA (Igual que antes) */}
            <div className="bg-white rounded shadow overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 text-gray-600 uppercase font-bold">
                        <tr>
                            <th className="p-4">Cuenta</th>
                            <th className="p-4">Propietario</th>
                            <th className="p-4">Ubicación</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {data.map(item => (
                            <tr key={item.id} className="hover:bg-gray-50">
                                <td className="p-4 font-mono font-bold text-blue-800">{item.cuenta_catastral}</td>
                                <td className="p-4">{Array.isArray(item.contribuyentes) ? item.contribuyentes[0]?.nombre_completo : item.contribuyentes?.nombre_completo}</td>
                                <td className="p-4 text-gray-500">{item.calle} #{item.numero_exterior}</td>
                                <td className="p-4 flex justify-center gap-2">
                                    <button onClick={() => abrirModal(item)} className="p-2 text-blue-600 hover:bg-blue-50 rounded" title="Editar Dirección"><Edit className="w-4 h-4" /></button>
                                    <button onClick={() => handleDelete(item.id)} className="p-2 text-red-600 hover:bg-red-50 rounded" title="Eliminar"><Trash2 className="w-4 h-4" /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* MODAL DE EDICIÓN (AQUÍ ESTÁ EL CAMBIO IMPORTANTE) */}
            {modalOpen && registroEditar && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
                        <div className="bg-gray-50 p-4 border-b flex justify-between items-center">
                            <h3 className="font-bold text-lg">Editar Dirección del Predio</h3>
                            <button onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-gray-500" /></button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">

                            {/* PROPIETARIO (Solo Lectura) */}
                            <div className="bg-gray-100 p-3 rounded border flex items-center gap-2 text-gray-600 mb-4">
                                <User className="w-4 h-4" />
                                <span className="font-bold text-sm uppercase">
                                    {Array.isArray(registroEditar.contribuyentes) ? registroEditar.contribuyentes[0]?.nombre_completo : registroEditar.contribuyentes?.nombre_completo}
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Cuenta Catastral</label>
                                    <input name="cuenta" defaultValue={registroEditar.cuenta_catastral} required className="w-full border p-2 rounded uppercase font-bold" />
                                </div>

                                {/* 4. REEMPLAZO: INPUT DE COLONIA POR CATÁLOGO */}
                                <div>
                                    <CatalogoSelect
                                        tabla="cat_colonias"
                                        label="Colonia"
                                        valor={formColonia}
                                        onChange={setFormColonia}
                                    />
                                    {/* Input oculto para asegurar que viaje en el FormData si algo falla */}
                                    <input type="hidden" name="colonia_backup" value={formColonia} />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="col-span-2">
                                    {/* 5. REEMPLAZO: INPUT DE CALLE POR CATÁLOGO */}
                                    <CatalogoSelect
                                        tabla="cat_calles"
                                        label="Calle"
                                        valor={formCalle}
                                        onChange={setFormCalle}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Num. Ext.</label>
                                    <input name="num_ext" defaultValue={registroEditar.numero_exterior} required className="w-full border p-2 rounded uppercase" />
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end gap-2">
                                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded font-bold">Cancelar</button>
                                <button disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700 flex items-center gap-2">
                                    {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <Save className="w-4 h-4" />} Guardar Cambios
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}