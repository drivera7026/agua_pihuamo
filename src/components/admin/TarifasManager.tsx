'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { crearTarifa } from '@/actions/admin'
import { Plus, Loader2, Save, X, Coins } from 'lucide-react'

export default function TarifasManager() {
    const [data, setData] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [modalOpen, setModalOpen] = useState(false)

    const cargarDatos = async () => {
        setLoading(true)
        const { data: res } = await supabase.from('tarifas_config').select('*').order('anio', { ascending: false })
        setData(res || [])
        setLoading(false)
    }

    useEffect(() => { cargarDatos() }, [])

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        const res = await crearTarifa(formData)

        if (res.success) {
            alert(res.message)
            setModalOpen(false)
            cargarDatos()
        } else {
            alert("Error: " + res.message)
        }
        setLoading(false)
    }

    return (
        <div className="animate-in fade-in">
            <div className="flex justify-between items-center mb-6">
                <div className="p-2 bg-yellow-50 text-yellow-800 text-xs rounded border border-yellow-200">
                    Estas tarifas se sincronizan automáticamente con Contpaqi como "Servicios".
                </div>
                <button onClick={() => setModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2 font-bold hover:bg-blue-700">
                    <Plus className="w-4 h-4" /> Nueva Anualidad
                </button>
            </div>

            <div className="bg-white rounded shadow overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 text-gray-600 uppercase font-bold">
                        <tr>
                            <th className="p-4">Año Fiscal</th>
                            <th className="p-4">Cuota Base</th>
                            <th className="p-4">Códigos Contpaq</th>
                            <th className="p-4">Multa / Recargo</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {data.map(item => (
                            <tr key={item.anio} className="hover:bg-gray-50">
                                <td className="p-4 font-bold text-lg text-blue-900">{item.anio}</td>
                                <td className="p-4 font-mono font-bold text-green-700">${item.cuota_base}</td>
                                <td className="p-4 text-xs font-mono text-gray-500">
                                    <div title="Agua">💧 {item.codigo_contpaq_agua}</div>
                                    <div title="Saneamiento">♻️ {item.codigo_contpaq_tratamiento}</div>
                                    <div title="Obra">🏗️ {item.codigo_contpaq_obra}</div>
                                </td>
                                <td className="p-4 text-xs">
                                    <div>Multa: {item.pct_multa * 100}%</div>
                                    <div>Gastos: {item.pct_gastos_cobranza * 100}%</div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* MODAL NUEVA TARIFA */}
            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
                        <div className="flex justify-between items-center mb-4 border-b pb-2">
                            <h3 className="font-bold text-lg flex items-center gap-2"><Coins className="w-5 h-5" /> Nueva Tarifa Anual</h3>
                            <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Año</label>
                                    <input name="anio" type="number" defaultValue={new Date().getFullYear() + 1} className="w-full border p-2 rounded font-bold" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Cuota Base ($)</label>
                                    <input name="cuota_base" type="number" step="0.01" required className="w-full border p-2 rounded" />
                                </div>
                            </div>

                            <div className="border-t pt-4">
                                <p className="text-xs font-bold text-blue-600 mb-2 uppercase">Códigos de Servicio (Contpaqi)</p>
                                <div className="grid grid-cols-3 gap-2">
                                    <div>
                                        <label className="text-[10px] block font-bold">AGUA</label>
                                        <input name="cod_agua" required className="w-full border p-2 rounded text-xs" placeholder="Ej: 81" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] block font-bold">SANEAMIENTO</label>
                                        <input name="cod_san" required className="w-full border p-2 rounded text-xs" placeholder="Ej: 82" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] block font-bold">OBRA</label>
                                        <input name="cod_obra" required className="w-full border p-2 rounded text-xs" placeholder="Ej: 83" />
                                    </div>
                                </div>
                            </div>

                            <button disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded font-bold hover:bg-blue-700 flex justify-center gap-2 mt-4">
                                {loading ? <Loader2 className="animate-spin" /> : 'GUARDAR Y SINCRONIZAR'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}