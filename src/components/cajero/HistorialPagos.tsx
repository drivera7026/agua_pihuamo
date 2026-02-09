import { FileText, Check, AlertCircle } from 'lucide-react'

interface Props {
    detalle: any[];
    foliosPorAnio: Record<number, string>;
    // --- NUEVAS PROPS PARA SELECCIÓN ---
    aniosSeleccionados: number[];
    toggleAnioPago: (anio: number) => void;
}

export default function HistorialPagos({ detalle, foliosPorAnio, aniosSeleccionados, toggleAnioPago }: Props) {

    // Contamos cuántos están seleccionados para mostrarlo en el header (opcional)
    const countSeleccionados = aniosSeleccionados.length;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b flex justify-between items-center">
                <h3 className="font-bold text-gray-700">Estado de Cuenta</h3>
                {countSeleccionados > 0 && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-bold animate-in fade-in">
                        {countSeleccionados} año(s) a pagar
                    </span>
                )}
            </div>

            <div className="divide-y divide-gray-100">
                {detalle.map((item) => {
                    // Extraemos el folio
                    const folio = foliosPorAnio[item.anio];
                    const esDeuda = item.estado === 'DEUDA';
                    const estaSeleccionado = aniosSeleccionados.includes(item.anio);

                    return (
                        <div
                            key={item.anio}
                            className={`p-4 transition cursor-default flex items-start gap-4 
                            ${estaSeleccionado ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}
                        >
                            {/* --- COLUMNA 1: CHECKBOX O ICONO --- */}
                            <div className="pt-1">
                                {esDeuda ? (
                                    <input
                                        type="checkbox"
                                        checked={estaSeleccionado}
                                        onChange={() => toggleAnioPago(item.anio)}
                                        className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                                        title="Seleccionar para pago"
                                    />
                                ) : (
                                    <div className="bg-green-100 text-green-600 p-1 rounded-full">
                                        <Check className="w-4 h-4" />
                                    </div>
                                )}
                            </div>

                            {/* --- COLUMNA 2: CONTENIDO PRINCIPAL --- */}
                            <div className="flex-1">
                                <div className="flex justify-between items-center mb-2">
                                    {/* LADO IZQUIERDO: AÑO + ETIQUETA + FOLIO */}
                                    <div className="flex items-center gap-3">
                                        <span className={`text-2xl font-bold ${estaSeleccionado ? 'text-blue-800' : 'text-slate-700'}`}>
                                            {item.anio}
                                        </span>

                                        {item.estado === 'PAGADO' ? (
                                            <div className="flex items-center gap-2">
                                                <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full border border-green-200">
                                                    PAGADO
                                                </span>
                                                {folio && (
                                                    <span className="font-mono text-xs text-slate-500 bg-white border border-slate-200 px-2 py-1 rounded select-all shadow-sm">
                                                        #{folio}
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="bg-red-100 text-red-700 text-xs font-bold px-3 py-1 rounded-full border border-red-200">
                                                DEUDA
                                            </span>
                                        )}
                                    </div>

                                    {/* LADO DERECHO: MONTO + BOTÓN FACTURA */}
                                    <div className="flex items-center gap-4">
                                        <span className={`text-xl font-bold ${item.estado === 'PAGADO' ? 'text-slate-400' : 'text-red-600'}`}>
                                            ${item.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </span>

                                        {item.estado === 'PAGADO' && folio && (
                                            <a
                                                href={`/api/facturas/pdf?serie=A&folio=${folio}`}
                                                target="_blank"
                                                className="text-sm text-blue-600 hover:text-blue-800 font-medium px-3 py-1 bg-blue-50 rounded flex items-center gap-1 transition-colors"
                                            >
                                                <FileText className="w-4 h-4" /> Factura
                                            </a>
                                        )}
                                    </div>
                                </div>

                                {/* DESGLOSE (Solo visible si es DEUDA) */}
                                {item.estado === 'DEUDA' && item.desglose && (
                                    <div className="pl-4 border-l-2 border-slate-200 text-sm space-y-1 mt-2">
                                        {item.desglose.map((concepto: any, idx: number) => (
                                            <div key={idx} className={`flex justify-between items-center max-w-sm ${concepto.monto < 0 ? 'text-green-600 font-bold' : 'text-slate-500'}`}>
                                                <span>{concepto.concepto}</span>
                                                <span>{concepto.monto < 0 ? '-' : ''}${Math.abs(concepto.monto).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}