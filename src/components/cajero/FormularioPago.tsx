'use client'

import { useState } from 'react'
import { CreditCard, Banknote, Receipt, CheckCircle, AlertTriangle, X, ChevronDown, ChevronRight } from 'lucide-react'

interface Props {
    metodoPago: string;
    setMetodoPago: (m: string) => void;
    requiereFactura: boolean;
    setRequiereFactura: (b: boolean) => void;
    datosFiscales: any;
    setDatosFiscales: (d: any) => void;
    total: number;
    pagando: boolean;
    onCobrar: (folio: string) => void;
    cliente?: string;
    cuenta?: string;
    items?: any[]; // <--- 1. NUEVA PROPIEDAD PARA RECIBIR EL DETALLE
}

export default function FormularioPago({
    metodoPago, setMetodoPago,
    requiereFactura, setRequiereFactura,
    datosFiscales, setDatosFiscales,
    total, pagando, onCobrar,
    cliente, cuenta, items // <--- Recibimos items
}: Props) {

    const [modalOpen, setModalOpen] = useState(false)
    const [folioManual, setFolioManual] = useState('')

    const handleIniciarCobro = () => {
        setFolioManual('')
        setModalOpen(true)
    }

    const confirmarPago = () => {
        if (!folioManual.trim()) return alert("El folio es obligatorio");
        onCobrar(folioManual);
        setModalOpen(false);
    }

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-fit flex flex-col">
            <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
                <Banknote className="w-5 h-5 text-green-600" /> Cajero
            </h3>

            {/* OPCIONES DE PAGO */}
            <div className="space-y-4">
                <div>
                    <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Método de Pago</label>
                    <div className="grid grid-cols-2 gap-2">
                        {['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'CHEQUE'].map((m) => (
                            <button
                                key={m}
                                onClick={() => setMetodoPago(m)}
                                className={`p-3 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-2
                                ${metodoPago === m
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'}`}
                            >
                                {m === 'EFECTIVO' && <Banknote className="w-4 h-4" />}
                                {m === 'TARJETA' && <CreditCard className="w-4 h-4" />}
                                {m}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                    <label className="flex items-center gap-3 cursor-pointer group">
                        <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${requiereFactura ? 'bg-blue-600 border-blue-600' : 'border-slate-300 group-hover:border-blue-400'}`}>
                            {requiereFactura && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <input type="checkbox" className="hidden" checked={requiereFactura} onChange={(e) => setRequiereFactura(e.target.checked)} />
                        <span className="text-sm font-medium text-slate-700">Requiere Factura Fiscal</span>
                    </label>

                    {requiereFactura && (
                        <div className="mt-3 bg-slate-50 p-3 rounded-lg border border-slate-200 animate-in slide-in-from-top-2">
                            <input
                                type="text"
                                placeholder="RFC del Cliente"
                                className="w-full text-sm p-2 border rounded mb-2 uppercase"
                                value={datosFiscales.rfc || ''}
                                onChange={e => setDatosFiscales({ ...datosFiscales, rfc: e.target.value })}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* BOTÓN COBRAR */}
            <div className="mt-6 pt-6 border-t border-slate-200">
                <div className="flex justify-between items-end mb-4">
                    <span className="text-slate-500 text-sm font-medium">Total a Cobrar:</span>
                    <span className="text-3xl font-bold text-slate-800">${total.toLocaleString()}</span>
                </div>

                <button
                    onClick={handleIniciarCobro}
                    disabled={pagando || total <= 0}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-lg shadow-lg shadow-emerald-900/20 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {pagando ? 'Procesando...' : 'COBRAR'}
                </button>
            </div>

            {/* --- MODAL DE VINCULACIÓN CONTPAQ (ACTUALIZADO) --- */}
            {modalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

                        <div className="bg-slate-800 p-4 text-white flex justify-between items-center shrink-0">
                            <h3 className="font-bold flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-yellow-400" /> Datos para Contpaqi
                            </h3>
                            <button onClick={() => setModalOpen(false)} className="hover:bg-white/20 p-1 rounded transition">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 overflow-y-auto">
                            {/* Resumen Cliente */}
                            <div className="text-sm border-b pb-2">
                                <p><strong>Cliente:</strong> {cliente}</p>
                                <p><strong>Cuenta:</strong> <span className="font-mono bg-yellow-100 px-1 rounded">{cuenta}</span></p>
                            </div>

                            {/* --- AQUÍ ESTÁ EL DESGLOSE DETALLADO --- */}
                            <div>
                                <p className="text-xs font-bold text-slate-500 uppercase mb-2">Conceptos a Facturar:</p>
                                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs h-48 overflow-y-auto space-y-3">
                                    {items && items.filter(anio => anio.estado === 'DEUDA').map((anio, i) => (
                                        <div key={i} className="border-b border-slate-200 last:border-0 pb-2 last:pb-0">
                                            <div className="flex justify-between font-bold text-slate-700 mb-1">
                                                <span>AÑO {anio.anio}</span>
                                                <span>${anio.total.toLocaleString()}</span>
                                            </div>
                                            {/* Lista de conceptos de ese año */}
                                            <div className="pl-2 space-y-1 text-slate-500">
                                                {anio.desglose && anio.desglose.map((concepto: any, j: number) => (
                                                    <div key={j} className="flex justify-between">
                                                        <span>• {concepto.concepto}</span>
                                                        <span>${Number(concepto.monto).toLocaleString()}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex justify-between items-center bg-yellow-50 p-2 rounded mt-2 border border-yellow-200">
                                    <span className="font-bold text-slate-700">GRAN TOTAL:</span>
                                    <span className="font-bold text-xl text-blue-700">${total.toLocaleString()}</span>
                                </div>
                            </div>

                            {/* Input Folio */}
                            <div className="pt-2">
                                <label className="block text-sm font-bold text-slate-700 mb-2">
                                    Ingresa el Folio Generado <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <Receipt className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                                    <input
                                        autoFocus
                                        type="text"
                                        value={folioManual}
                                        onChange={(e) => setFolioManual(e.target.value.toUpperCase())}
                                        className="w-full pl-10 pr-4 py-3 border-2 border-slate-300 rounded-lg focus:border-blue-600 focus:ring-0 outline-none font-bold text-lg uppercase"
                                        placeholder="Ej: A-1504"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Footer Botones */}
                        <div className="p-4 border-t border-slate-100 bg-slate-50 flex gap-3 shrink-0">
                            <button
                                onClick={() => setModalOpen(false)}
                                className="flex-1 py-3 border border-slate-300 text-slate-600 font-bold rounded-lg hover:bg-white transition"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmarPago}
                                disabled={!folioManual.trim() || pagando}
                                className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition disabled:opacity-50 shadow-lg shadow-blue-900/20"
                            >
                                {pagando ? 'Guardando...' : 'CONFIRMAR'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}