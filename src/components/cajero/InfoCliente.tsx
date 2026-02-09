'use client'
import { useState } from 'react'
import { MapPin, BadgeCheck, Loader2, Upload, Trash2, ExternalLink, Ban, PlayCircle, FileText } from 'lucide-react'
import ModalSuspension from '@/components/admin/ModalSuspension' // El componente nuevo
import { reactivarPredio } from '@/actions/suspensiones'

interface Props {
    predio: any;
    subiendoIne: boolean;
    onSubirIne: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onEliminarIne: () => void; // <--- NUEVA PROPIEDAD
}



export default function InfoCliente({ predio, subiendoIne, onSubirIne, onEliminarIne }: Props) {
    const [modalSuspensionOpen, setModalSuspensionOpen] = useState(false)
    const [procesando, setProcesando] = useState(false)

    // Función rápida para reactivar
    const handleReactivar = async () => {
        if (!confirm("¿Reactivar cuenta? Se perdonarán los años inactivos.")) return;
        setProcesando(true)
        const res = await reactivarPredio(predio.id)
        setProcesando(false)
        if (res.success) {
            alert(res.message)
            window.location.reload() // Recargar para ver cambios
        }
    }

    const estaSuspendido = predio.estado_servicio === 'SUSPENDIDO' || predio.activo === false;

    // Buscamos en la lista de suspensiones (si existe) aquella que esté activa (activo: true)
    const suspensionActiva = predio.suspensiones?.find((s: any) => s.activo === true);
    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h2 className="text-xs font-bold text-gray-400 uppercase mb-2">Contribuyente</h2>
            <p className="font-bold text-lg leading-tight">{predio.contribuyentes.nombre_completo}</p>
            <div className="mt-4 space-y-2 text-sm text-gray-600">
                <p className="flex gap-2"><MapPin className="w-4 h-4" /> {predio.calle} #{predio.numero_exterior}</p>
                <p className="bg-gray-100 p-2 rounded text-center font-mono font-bold text-gray-800">{predio.cuenta_catastral}</p>
            </div>

            <div className="mt-6 pt-4 border-t">
                {predio.contribuyentes.es_pensionado ? (
                    <div className="bg-purple-50 border border-purple-200 p-4 rounded-lg">
                        <div className="flex items-start gap-3">
                            <BadgeCheck className="w-6 h-6 text-purple-600 mt-1" />
                            <div className="flex-1">
                                <p className="font-bold text-purple-900 text-sm">DESCUENTO DE PENSIONADO</p>
                                <p className="text-xs text-purple-700 mb-2">Se aplica 50% en conceptos elegibles.</p>

                                <div className="flex items-center gap-3 mt-2">
                                    {/* Botón Ver Credencial */}
                                    {predio.contribuyentes.url_inapam && (
                                        <a
                                            href={predio.contribuyentes.url_inapam}
                                            target="_blank"
                                            className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline bg-white px-2 py-1 rounded border border-blue-200"
                                        >
                                            <ExternalLink className="w-3 h-3" /> Ver Credencial
                                        </a>
                                    )}

                                    {/* Botón Eliminar (Rojo) */}
                                    <button
                                        onClick={onEliminarIne}
                                        disabled={subiendoIne}
                                        className="flex items-center gap-1 text-xs font-bold text-red-600 hover:bg-red-50 px-2 py-1 rounded border border-red-200 transition"
                                    >
                                        {subiendoIne ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                                        Retirar Descuento
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div>
                        <p className="text-xs font-bold text-gray-500 mb-2 uppercase">¿Es adulto mayor?</p>
                        <label className={`block w-full text-center border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:bg-gray-50 hover:border-blue-400 transition group ${subiendoIne ? 'opacity-50 pointer-events-none' : ''}`}>
                            <input type="file" accept="image/*" className="hidden" onChange={onSubirIne} disabled={subiendoIne} />
                            {subiendoIne ? (
                                <span className="flex items-center justify-center gap-2 text-sm text-blue-600 font-bold"><Loader2 className="animate-spin w-4 h-4" /> Subiendo archivo...</span>
                            ) : (
                                <span className="flex flex-col items-center justify-center gap-1 text-gray-500 group-hover:text-blue-600">
                                    <Upload className="w-6 h-6 mb-1" />
                                    <span className="text-sm font-bold">Subir Credencial INAPAM</span>
                                    <span className="text-[10px]">Foto o PDF</span>
                                </span>
                            )}
                        </label>
                    </div>
                )}
            </div>
            {/* --- SECCIÓN ESTADO DEL SERVICIO --- */}
            <div className="mt-6 pt-4 border-t border-gray-100">
                <p className="text-xs font-bold text-gray-400 uppercase mb-2">Estado del Servicio</p>

                {estaSuspendido ? (
                    <div className="bg-red-50 p-4 rounded-lg border border-red-100 text-center animate-in fade-in">
                        <div className="flex flex-col items-center gap-2 mb-3">
                            <span className="bg-red-100 text-red-700 p-2 rounded-full">
                                <Ban className="w-6 h-6" />
                            </span>
                            <div>
                                <p className="text-red-800 font-bold text-sm">CUENTA SUSPENDIDA</p>
                                {/* Mostrar motivo si existe */}
                                {suspensionActiva?.motivo && (
                                    <p className="text-red-600 text-xs mt-1 italic">"{suspensionActiva.motivo}"</p>
                                )}
                            </div>
                        </div>

                        {/* --- BOTÓN NUEVO: VER DOCUMENTO --- */}
                        {suspensionActiva?.url_documento && (
                            <a
                                href={suspensionActiva.url_documento}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block w-full mb-3 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-xs font-bold hover:bg-red-50 transition items-center justify-center gap-2 shadow-sm"
                            >
                                <FileText className="w-4 h-4" /> Ver Oficio de Suspensión
                            </a>
                        )}

                        <button
                            onClick={handleReactivar}
                            disabled={procesando}
                            className="w-full bg-red-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-red-700 transition shadow-sm"
                        >
                            {procesando ? <span className="flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Reactivando...</span> : 'Reactivar Servicio'}
                        </button>
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <div className="flex-1 bg-green-50 p-2 rounded-lg border border-green-100 text-center text-green-700 text-xs font-bold flex items-center justify-center gap-1">
                            <PlayCircle className="w-4 h-4" /> ACTIVO
                        </div>
                        <button
                            onClick={() => setModalSuspensionOpen(true)}
                            className="flex-1 bg-white border border-orange-200 text-orange-600 py-2 rounded-lg font-bold text-xs hover:bg-orange-50 flex items-center justify-center gap-1 transition"
                        >
                            <Ban className="w-4 h-4" /> SUSPENDER
                        </button>
                    </div>
                )}
            </div>

            {/* --- MODAL SUSPENSION (INVISIBLE HASTA ACTIVARSE) --- */}
            {modalSuspensionOpen && (
                <ModalSuspension
                    predioId={predio.id}
                    cuenta={predio.cuenta_catastral}
                    onClose={() => setModalSuspensionOpen(false)}
                    onSuccess={() => window.location.reload()}
                />
            )}
        </div>
    )
}