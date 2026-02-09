'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { crearUsuarioCaja, actualizarUsuario } from '@/actions/admin' // <--- Importamos actualizar
import { Plus, Loader2, Save, X, User, Edit, ShieldAlert } from 'lucide-react'

export default function UsuariosManager() {
    const [data, setData] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [modalOpen, setModalOpen] = useState(false)
    const [registroEditar, setRegistroEditar] = useState<any>(null) // Para saber si editamos

    const cargarDatos = async () => {
        setLoading(true)
        const { data: res } = await supabase.from('perfiles_usuarios').select('*').order('created_at', { ascending: false })
        setData(res || [])
        setLoading(false)
    }

    useEffect(() => { cargarDatos() }, [])

    // ABRIR MODAL (Limpio o con Datos)
    const abrirModal = (usuario: any = null) => {
        setRegistroEditar(usuario)
        setModalOpen(true)
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        let res;
        if (registroEditar) {
            // EDICIÓN
            formData.append('id', registroEditar.id)
            res = await actualizarUsuario(formData)
        } else {
            // CREACIÓN
            res = await crearUsuarioCaja(formData)
        }

        if (res.success) {
            alert(res.message)
            setModalOpen(false)
            cargarDatos()
        } else {
            alert("Error: " + res.message)
        }
        setLoading(false)
    }

    const desactivarUsuario = async (id: string, estadoActual: boolean) => {
        if (!confirm(`¿${estadoActual ? 'Desactivar' : 'Activar'} acceso a este usuario?`)) return
        await supabase.from('perfiles_usuarios').update({ activo: !estadoActual }).eq('id', id)
        cargarDatos()
    }

    return (
        <div className="animate-in fade-in">
            <div className="flex justify-end mb-6">
                <button onClick={() => abrirModal(null)} className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2 font-bold hover:bg-blue-700">
                    <Plus className="w-4 h-4" /> Nuevo Cajero
                </button>
            </div>

            <div className="bg-white rounded shadow overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 text-gray-600 uppercase font-bold">
                        <tr>
                            <th className="p-4">Nombre</th>
                            <th className="p-4">Rol</th>
                            <th className="p-4">Estado</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {data.map(item => (
                            <tr key={item.id} className="hover:bg-gray-50">
                                <td className="p-4 font-medium flex items-center gap-2">
                                    <User className="w-4 h-4 text-gray-400" />
                                    <div>
                                        <p>{item.nombre_completo}</p>
                                        {/* Truco: Obtenemos el email real del objeto Auth si hiciéramos join, pero aquí asumimos que el admin sabe quién es */}
                                    </div>
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${item.rol === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>
                                        {item.rol}
                                    </span>
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${item.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                        {item.activo ? 'ACTIVO' : 'INACTIVO'}
                                    </span>
                                </td>
                                <td className="p-4 flex justify-center items-center gap-3">
                                    {/* BOTÓN EDITAR */}
                                    <button onClick={() => abrirModal(item)} className="text-blue-600 hover:bg-blue-50 p-2 rounded" title="Editar / Cambiar Contraseña">
                                        <Edit className="w-4 h-4" />
                                    </button>

                                    {/* BOTÓN DESACTIVAR (PROTEGIDO) */}
                                    {item.rol === 'admin' ? (
                                        <span title="No se puede desactivar al Admin" className="text-gray-300 cursor-not-allowed p-2">
                                            <ShieldAlert className="w-4 h-4" />
                                        </span>
                                    ) : (
                                        <button onClick={() => desactivarUsuario(item.id, item.activo)} className={`text-xs font-bold underline ${item.activo ? 'text-red-600' : 'text-green-600'}`}>
                                            {item.activo ? 'Desactivar' : 'Activar'}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* MODAL (SIRVE PARA CREAR Y EDITAR) */}
            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                        <div className="flex justify-between items-center mb-4 border-b pb-2">
                            <h3 className="font-bold text-lg">{registroEditar ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
                            <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nombre Completo</label>
                                <input name="nombre" defaultValue={registroEditar?.nombre_completo} required className="w-full border p-2 rounded" />
                            </div>

                            {/* Nota: En Supabase Auth es complejo leer el email en esta tabla, 
                    así que pedimos confirmarlo al editar o asumimos que se mantiene si no se toca */}
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email (Login)</label>
                                <input name="email" type="email" placeholder="Dejar igual si no cambia" className="w-full border p-2 rounded" />
                                {registroEditar && <p className="text-[10px] text-gray-400 mt-1">Escribe el correo nuevamente para confirmar cambios.</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    {registroEditar ? 'Nueva Contraseña' : 'Contraseña'}
                                </label>
                                <input name="password" type="password" className="w-full border p-2 rounded" placeholder={registroEditar ? "Dejar vacía para NO cambiar" : "Requerida"} required={!registroEditar} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Rol</label>
                                <select name="rol" defaultValue={registroEditar?.rol} className="w-full border p-2 rounded bg-white">
                                    <option value="cajero">Cajero</option>
                                    <option value="admin">Administrador</option>
                                </select>
                            </div>

                            <button disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded font-bold hover:bg-blue-700 flex justify-center gap-2 mt-4">
                                {loading ? <Loader2 className="animate-spin" /> : (registroEditar ? 'GUARDAR CAMBIOS' : 'CREAR USUARIO')}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}