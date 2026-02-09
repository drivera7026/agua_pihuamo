'use client'

import { useState, useRef } from 'react'
import { X, Upload, AlertTriangle, FileCheck, Trash2 } from 'lucide-react'
import { suspenderPredio } from '@/actions/suspensiones'

interface Props {
    predioId: string;
    cuenta: string;
    onClose: () => void;
    onSuccess: () => void;
}

export default function ModalSuspension({ predioId, cuenta, onClose, onSuccess }: Props) {
    const [loading, setLoading] = useState(false)
    const [archivo, setArchivo] = useState<File | null>(null)

    // Referencia para poder limpiar el input real si el usuario se arrepiente
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!confirm("¿Seguro que deseas suspender este servicio?")) return;

        setLoading(true)
        const formData = new FormData(e.currentTarget)
        formData.append('predio_id', predioId)

        // AHORA SÍ: El archivo viajará porque el input sigue existiendo (aunque esté oculto)

        const res = await suspenderPredio(formData)

        setLoading(false)
        if (res.success) {
            alert(res.message)
            onSuccess()
            onClose()
        } else {
            alert("Error: " + res.message)
        }
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setArchivo(e.target.files[0])
        }
    }

    const clearFile = () => {
        setArchivo(null)
        // Limpiamos también el input real para permitir subir el mismo archivo si se equivocó
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                <div className="bg-orange-500 p-4 flex justify-between items-center text-white">
                    <h3 className="font-bold flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" /> Suspender Servicio
                    </h3>
                    <button onClick={onClose}><X className="w-5 h-5" /></button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="bg-orange-50 p-3 rounded border border-orange-100 text-sm text-orange-800">
                        Estás a punto de suspender la cuenta <strong>{cuenta}</strong>.
                        No se generarán cobros durante el periodo de inactividad.
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Motivo de Suspensión</label>
                        <textarea
                            name="motivo"
                            required
                            className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-orange-500 outline-none resize-none"
                            placeholder="Ej: Casa deshabitada por viaje..."
                            rows={3}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Documento Soporte (Oficio/INE)</label>

                        {/* --- CORRECCIÓN: EL INPUT SIEMPRE EXISTE --- */}
                        {/* Si hay archivo, ocultamos visualmente la caja de carga con 'hidden', pero NO la borramos */}
                        <div className={`border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:bg-gray-50 transition cursor-pointer relative group ${archivo ? 'hidden' : 'block'}`}>
                            <input
                                ref={fileInputRef}
                                type="file"
                                name="documento"
                                required={!archivo} // Solo es requerido si no tenemos archivo en estado
                                onChange={handleFileChange}
                                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                accept=".pdf,.jpg,.png,.jpeg"
                            />
                            <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2 group-hover:text-orange-500 transition" />
                            <p className="text-sm text-gray-600 font-medium">Click para subir PDF o Foto</p>
                            <p className="text-xs text-gray-400">Máx 5MB</p>
                        </div>

                        {/* TARJETA DE ARCHIVO SELECCIONADO */}
                        {archivo && (
                            <div className="flex items-center justify-between bg-green-50 border border-green-200 p-3 rounded-lg animate-in zoom-in-95">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className="bg-green-100 p-2 rounded-full">
                                        <FileCheck className="w-5 h-5 text-green-600" />
                                    </div>
                                    <div className="overflow-hidden">
                                        <p className="text-sm font-bold text-green-800 truncate">{archivo.name}</p>
                                        <p className="text-xs text-green-600">{(archivo.size / 1024).toFixed(1)} KB - Listo para subir</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={clearFile}
                                    className="text-gray-400 hover:text-red-500 p-2 hover:bg-red-50 rounded transition"
                                    title="Quitar archivo"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 font-bold text-sm">Cancelar</button>
                        <button
                            type="submit"
                            disabled={loading || !archivo}
                            className="flex-1 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-md shadow-orange-900/10"
                        >
                            {loading ? 'Subiendo...' : 'Confirmar Suspensión'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}