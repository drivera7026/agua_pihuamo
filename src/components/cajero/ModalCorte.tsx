'use client'
import { Receipt, Printer, LogOut, X, FileText } from 'lucide-react'

interface Props {
    open: boolean;
    resumen: any;
    onClose: () => void;
    onPrint: () => void;
    onConfirm: () => void;
}

export default function ModalCorte({ open, resumen, onClose, onPrint, onConfirm }: Props) {
    if (!open || !resumen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            {/* Aumentamos el ancho a max-w-4xl para que quepa la tabla */}
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden border-4 border-blue-900 animate-in zoom-in-95 flex flex-col max-h-[90vh]">

                {/* Encabezado */}
                <div className="bg-blue-900 p-4 text-white flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        <Receipt className="w-8 h-8 opacity-80" />
                        <div>
                            <h2 className="text-xl font-bold">Corte de Caja</h2>
                            <p className="text-blue-200 text-xs">Revisa los cobros antes de cerrar turno</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-white/50 hover:text-white"><X className="w-6 h-6" /></button>
                </div>

                <div className="flex-1 overflow-hidden flex flex-col md:flex-row">

                    {/* PANEL IZQUIERDO: TOTALES */}
                    <div className="w-full md:w-1/3 bg-gray-50 p-6 border-r border-gray-200 shrink-0 overflow-y-auto">
                        <h3 className="font-bold text-gray-700 mb-4 uppercase text-sm">Resumen General</h3>

                        <div className="space-y-3">
                            <div className="flex justify-between p-3 bg-white rounded border border-gray-200">
                                <span className="text-xs font-bold text-gray-500">EFECTIVO</span>
                                <span className="font-mono font-bold text-green-700">${resumen.efectivo.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between p-3 bg-white rounded border border-gray-200">
                                <span className="text-xs font-bold text-gray-500">TARJETA</span>
                                <span className="font-mono font-bold text-blue-700">${resumen.tarjeta.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between p-3 bg-white rounded border border-gray-200">
                                <span className="text-xs font-bold text-gray-500">TRANSFERENCIA</span>
                                <span className="font-mono font-bold text-purple-700">${resumen.transferencia.toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="mt-6 pt-4 border-t border-gray-300">
                            <p className="text-xs text-center text-gray-500 mb-1">TOTAL RECAUDADO</p>
                            <p className="text-3xl text-center font-black text-gray-800">${resumen.total.toLocaleString()}</p>
                        </div>

                        <div className="mt-8 space-y-2">
                            <button onClick={onPrint} className="w-full flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-100 transition text-sm">
                                <Printer className="w-4 h-4" /> Imprimir Reporte
                            </button>
                            <button onClick={onConfirm} className="w-full flex items-center justify-center gap-2 bg-red-600 text-white py-3 rounded-lg font-bold hover:bg-red-700 transition shadow-lg hover:shadow-red-500/30 text-sm">
                                <LogOut className="w-4 h-4" /> Cerrar Turno
                            </button>
                        </div>
                    </div>

                    {/* PANEL DERECHO: TABLA DESGLOSADA */}
                    <div className="flex-1 p-6 overflow-y-auto bg-white">
                        <h3 className="font-bold text-gray-700 mb-4 uppercase text-sm flex items-center gap-2">
                            <FileText className="w-4 h-4" /> Desglose de Movimientos ({resumen.cantidad_pagos})
                        </h3>

                        <div className="border rounded-lg overflow-hidden">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-100 text-gray-600 uppercase font-bold text-xs">
                                    <tr>
                                        <th className="p-3">Hora</th>
                                        <th className="p-3">Folio</th>
                                        <th className="p-3">Cuenta</th>
                                        <th className="p-3">Método</th>
                                        <th className="p-3 text-right">Monto</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {resumen.lista_pagos && resumen.lista_pagos.length > 0 ? (
                                        resumen.lista_pagos.map((p: any) => (
                                            <tr key={p.id} className="hover:bg-gray-50">
                                                <td className="p-3 text-gray-500 font-mono text-xs">
                                                    {new Date(p.fecha_pago).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </td>
                                                <td className="p-3 font-bold text-gray-700">{p.folio_interno || '---'}</td>
                                                <td className="p-3 text-blue-600 font-bold font-mono">
                                                    {/* Manejo seguro por si la relación predios viene null */}
                                                    {Array.isArray(p.predios) ? p.predios[0]?.cuenta_catastral : p.predios?.cuenta_catastral || 'N/A'}
                                                </td>
                                                <td className="p-3 uppercase text-xs font-bold text-gray-500">{p.metodo_pago}</td>
                                                <td className="p-3 text-right font-mono font-bold text-gray-800">
                                                    ${p.total_pagado.toLocaleString()}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="p-8 text-center text-gray-400">
                                                No hay cobros registrados en este turno.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}