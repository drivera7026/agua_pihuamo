'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { guardarContribuyente, eliminarContribuyente, guardarPredio, transferirPredio } from '@/actions/admin'
import { Edit, Trash2, Plus, Search, Loader2, Save, X, Home, ArrowRightLeft, AlertTriangle, CheckCircle } from 'lucide-react'
import CatalogoSelect from '@/components/ui/CatalogoSelect' // <--- 1. IMPORTAMOS EL COMPONENTE

export default function ContribuyentesManager() {
    const [data, setData] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [busqueda, setBusqueda] = useState('')

    // MODALES
    const [modalPersonaOpen, setModalPersonaOpen] = useState(false)
    const [modalPredioOpen, setModalPredioOpen] = useState(false)

    // DATOS EN PROCESO
    const [contribuyenteActual, setContribuyenteActual] = useState<any>(null)
    const [modoPredio, setModoPredio] = useState<'crear' | 'vincular' | null>(null)

    // BUSQUEDA DE PREDIO (Para vincular)
    const [busquedaPredio, setBusquedaPredio] = useState('')
    const [predioEncontrado, setPredioEncontrado] = useState<any>(null)

    // --- 2. ESTADOS PARA EL NUEVO PREDIO (CATÁLOGOS) ---
    const [nuevaCalle, setNuevaCalle] = useState('')
    const [nuevaColonia, setNuevaColonia] = useState('')

    // CARGAR LISTA PRINCIPAL
    const cargarDatos = async () => {
        setLoading(true)
        let query = supabase.from('contribuyentes').select('*').order('created_at', { ascending: false }).limit(50)
        if (busqueda.length > 2) query = query.ilike('nombre_completo', `%${busqueda}%`)
        const { data: res } = await query
        setData(res || [])
        setLoading(false)
    }

    useEffect(() => { cargarDatos() }, [busqueda])

    // --- PASO 1: GUARDAR PERSONA ---
    const handleGuardarPersona = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        if (contribuyenteActual?.id) formData.append('id', contribuyenteActual.id)

        const res = await guardarContribuyente(formData)

        if (res.success) {
            let persona = contribuyenteActual
            if (!persona) {
                const nombre = formData.get('nombre') as string
                const { data: nuevo } = await supabase.from('contribuyentes').select('*').ilike('nombre_completo', nombre).limit(1).single()
                persona = nuevo
            }

            setContribuyenteActual(persona)
            setModalPersonaOpen(false)
            setModalPredioOpen(true)
            setModoPredio(null)
            cargarDatos()
        } else {
            alert("Error: " + res.message)
        }
        setLoading(false)
    }

    // --- PASO 2A: BUSCAR PREDIO PARA TRANSFERIR ---
    const buscarPredioExistente = async () => {
        setLoading(true)
        const { data, error } = await supabase.from('predios')
            .select(`*, contribuyentes(nombre_completo)`)
            .eq('cuenta_catastral', busquedaPredio.toUpperCase())
            .single()

        if (error || !data) {
            alert("No se encontró ningún predio con esa Cuenta Catastral.")
            setPredioEncontrado(null)
        } else {
            setPredioEncontrado(data)
        }
        setLoading(false)
    }

    // --- PASO 2B: EJECUTAR TRANSFERENCIA ---
    const confirmarTransferencia = async () => {
        if (!predioEncontrado) return
        setLoading(true)
        const res = await transferirPredio(predioEncontrado.id, contribuyenteActual.id)
        if (res.success) {
            alert("¡Transferencia Exitosa! El predio ahora pertenece a " + contribuyenteActual.nombre_completo)
            setModalPredioOpen(false)
            setPredioEncontrado(null)
        } else {
            alert(res.message)
        }
        setLoading(false)
    }

    // --- PASO 3: CREAR PREDIO NUEVO (ACTUALIZADO CON CATÁLOGOS) ---
    const handleCrearPredio = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        formData.append('propietario_id', contribuyenteActual.id)

        // 3. SOBRESCRIBIR CON VALORES DE ESTADO (CATÁLOGO)
        formData.set('calle', nuevaCalle)
        formData.set('colonia', nuevaColonia)

        const res = await guardarPredio(formData)
        if (res.success) {
            alert("Predio creado y asignado correctamente.")
            setModalPredioOpen(false)
            // Limpiamos los estados para la próxima vez
            setNuevaCalle('')
            setNuevaColonia('')
        } else {
            alert(res.message)
        }
        setLoading(false)
    }


    return (
        <div className="animate-in fade-in">

            {/* BARRA SUPERIOR */}
            <div className="flex justify-between items-center mb-6">
                <div className="relative w-64">
                    <Search className="absolute left-2 top-2.5 text-gray-400 w-4 h-4" />
                    <input placeholder="Buscar Contribuyente..." className="w-full pl-8 p-2 border rounded" onChange={e => setBusqueda(e.target.value)} />
                </div>
                <button onClick={() => { setContribuyenteActual(null); setModalPersonaOpen(true); }} className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2 font-bold hover:bg-blue-700">
                    <Plus className="w-4 h-4" /> Nuevo Contribuyente
                </button>
            </div>

            {/* LISTA DE PERSONAS */}
            <div className="bg-white rounded shadow overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 text-gray-600 uppercase font-bold">
                        <tr>
                            <th className="p-4">Nombre</th>
                            <th className="p-4">Contacto</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {data.map(item => (
                            <tr key={item.id} className="hover:bg-gray-50">
                                <td className="p-4 font-bold text-gray-800">{item.nombre_completo}</td>
                                <td className="p-4 text-gray-500">{item.telefono} <br /> {item.email}</td>
                                <td className="p-4 flex justify-center gap-2">
                                    <button onClick={() => { setContribuyenteActual(item); setModalPersonaOpen(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded" title="Editar Datos">
                                        <Edit className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => { setContribuyenteActual(item); setModalPredioOpen(true); setModoPredio(null); }} className="p-2 text-green-600 hover:bg-green-50 rounded" title="Gestionar Propiedades">
                                        <Home className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* --- MODAL 1: DATOS PERSONALES --- */}
            {modalPersonaOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                        <h3 className="font-bold text-lg mb-4">{contribuyenteActual ? 'Editar Contribuyente' : 'Registrar Persona'}</h3>
                        <form onSubmit={handleGuardarPersona} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nombre Completo</label>
                                <input name="nombre" defaultValue={contribuyenteActual?.nombre_completo} required className="w-full border p-2 rounded uppercase" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">RFC</label>
                                    <input name="rfc" placeholder="XAXX010101000" className="w-full border p-2 rounded uppercase" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Teléfono</label>
                                    <input name="telefono" defaultValue={contribuyenteActual?.telefono} className="w-full border p-2 rounded" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email</label>
                                <input name="email" type="email" defaultValue={contribuyenteActual?.email} className="w-full border p-2 rounded" />
                            </div>

                            <div className="pt-4 flex justify-end gap-2 border-t">
                                <button type="button" onClick={() => setModalPersonaOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded font-bold">Cancelar</button>
                                <button disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700 flex items-center gap-2">
                                    {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <ArrowRightLeft className="w-4 h-4" />}
                                    {contribuyenteActual ? 'Guardar Cambios' : 'Siguiente: Asignar Predio'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* --- MODAL 2: GESTOR DE PREDIOS --- */}
            {modalPredioOpen && contribuyenteActual && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">

                        <div className="bg-blue-900 p-4 text-white flex justify-between items-center">
                            <div>
                                <p className="text-xs text-blue-200 uppercase font-bold">Gestionando propiedades de:</p>
                                <h3 className="font-bold text-lg">{contribuyenteActual.nombre_completo}</h3>
                            </div>
                            <button onClick={() => setModalPredioOpen(false)}><X className="w-5 h-5 text-white/80 hover:text-white" /></button>
                        </div>

                        <div className="p-6 overflow-y-auto">

                            {/* MENU DE SELECCIÓN */}
                            {!modoPredio && (
                                <div className="space-y-4">
                                    <p className="text-center text-gray-600 font-medium mb-4">¿Qué deseas hacer?</p>

                                    <button onClick={() => setModoPredio('vincular')} className="w-full p-4 border-2 border-blue-100 rounded-xl flex items-center gap-4 hover:border-blue-500 hover:bg-blue-50 transition group">
                                        <div className="bg-blue-100 p-3 rounded-full text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition"><ArrowRightLeft className="w-6 h-6" /></div>
                                        <div className="text-left">
                                            <h4 className="font-bold text-gray-800">Vincular Predio Existente</h4>
                                            <p className="text-xs text-gray-500">Cambio de Propietario (Compra/Venta/Herencia)</p>
                                        </div>
                                    </button>

                                    <button onClick={() => setModoPredio('crear')} className="w-full p-4 border-2 border-green-100 rounded-xl flex items-center gap-4 hover:border-green-500 hover:bg-green-50 transition group">
                                        <div className="bg-green-100 p-3 rounded-full text-green-600 group-hover:bg-green-600 group-hover:text-white transition"><Plus className="w-6 h-6" /></div>
                                        <div className="text-left">
                                            <h4 className="font-bold text-gray-800">Crear Nuevo Predio</h4>
                                            <p className="text-xs text-gray-500">Registrar una propiedad que no existe en el sistema</p>
                                        </div>
                                    </button>
                                </div>
                            )}

                            {/* OPCIÓN A: VINCULAR (CAMBIO DE DUEÑO) */}
                            {modoPredio === 'vincular' && (
                                <div className="animate-in fade-in">
                                    <button onClick={() => { setModoPredio(null); setPredioEncontrado(null); }} className="text-xs text-gray-400 hover:text-gray-700 mb-4 flex items-center gap-1">← Regresar</button>

                                    <div className="flex gap-2 mb-6">
                                        <input
                                            placeholder="Escribe la Cuenta Catastral..."
                                            className="flex-1 border p-2 rounded uppercase font-mono font-bold"
                                            value={busquedaPredio}
                                            onChange={e => setBusquedaPredio(e.target.value)}
                                        />
                                        <button onClick={buscarPredioExistente} disabled={loading} className="bg-blue-600 text-white px-4 rounded font-bold">
                                            <Search className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {predioEncontrado && (
                                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                                            <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-2" />
                                            <h4 className="font-bold text-red-800">¡ADVERTENCIA DE CAMBIO DE DUEÑO!</h4>
                                            <p className="text-sm text-red-700 mb-4">
                                                El predio <strong>{predioEncontrado.cuenta_catastral}</strong> actualmente pertenece a:
                                                <br />
                                                <span className="font-bold text-lg uppercase block mt-1">{predioEncontrado.contribuyentes?.nombre_completo || 'SIN DUEÑO'}</span>
                                            </p>

                                            <p className="text-xs text-gray-600 mb-4">
                                                ¿Confirmas que deseas transferir la propiedad a <strong>{contribuyenteActual.nombre_completo}</strong>?
                                            </p>

                                            <button onClick={confirmarTransferencia} disabled={loading} className="bg-red-600 text-white w-full py-3 rounded font-bold hover:bg-red-700 shadow-lg">
                                                {loading ? <Loader2 className="animate-spin mx-auto" /> : 'SÍ, CONFIRMAR CAMBIO DE PROPIETARIO'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* OPCIÓN B: CREAR NUEVO (MODIFICADO CON CATÁLOGO) */}
                            {modoPredio === 'crear' && (
                                <div className="animate-in fade-in">
                                    <button onClick={() => setModoPredio(null)} className="text-xs text-gray-400 hover:text-gray-700 mb-4 flex items-center gap-1">← Regresar</button>
                                    <h4 className="font-bold text-gray-800 mb-4">Registro de Nueva Propiedad</h4>

                                    <form onSubmit={handleCrearPredio} className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[10px] font-bold text-gray-400 uppercase">CUENTA CATASTRAL</label>
                                                <input name="cuenta" required className="w-full border p-2 rounded uppercase font-bold" />
                                            </div>

                                            {/* 4. REEMPLAZO: COLONIA CON CATÁLOGO */}
                                            <div>
                                                <CatalogoSelect
                                                    tabla="cat_colonias"
                                                    label="Colonia"
                                                    valor={nuevaColonia}
                                                    onChange={setNuevaColonia}
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div className="col-span-2">
                                                {/* 5. REEMPLAZO: CALLE CON CATÁLOGO */}
                                                <CatalogoSelect
                                                    tabla="cat_calles"
                                                    label="Calle"
                                                    valor={nuevaCalle}
                                                    onChange={setNuevaCalle}
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold text-gray-400 uppercase">NUM. EXT.</label>
                                                <input name="num_ext" required className="w-full border p-2 rounded uppercase" />
                                            </div>
                                        </div>

                                        <button disabled={loading} className="w-full bg-green-600 text-white py-3 rounded font-bold hover:bg-green-700 flex justify-center gap-2 mt-4">
                                            {loading ? <Loader2 className="animate-spin" /> : <Save className="w-4 h-4" />} GUARDAR PREDIO
                                        </button>
                                    </form>
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}