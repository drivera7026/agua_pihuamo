import React from 'react';

export const ReporteCorte = React.forwardRef<HTMLDivElement, any>((props, ref) => {
    const { resumen, cajera, fechaInicio, fechaFin, folioSesion } = props;

    if (!resumen) return null;

    return (
        <div ref={ref} className="p-10 font-sans text-sm text-black bg-white w-full max-w-[21cm] mx-auto">

            {/* ENCABEZADO */}
            <div className="flex justify-between items-start mb-8 border-b-2 border-black pb-4">
                <div>
                    <h1 className="text-2xl font-bold uppercase mb-1">Reporte de Corte de Caja</h1>
                    <h2 className="text-lg font-bold text-gray-600">SISTEMA AGUA POTABLE PIHUAMO</h2>
                </div>
                <div className="text-right text-xs">
                    <p><strong>TURNO ID:</strong> {folioSesion}</p>
                    <p><strong>CAJERA:</strong> {cajera}</p>
                    <p><strong>FECHA CORTE:</strong> {new Date().toLocaleDateString()}</p>
                    <p><strong>HORA:</strong> {new Date().toLocaleTimeString()}</p>
                </div>
            </div>

            {/* RESUMEN DE TOTALES */}
            <div className="mb-8">
                <h3 className="font-bold border-b border-gray-400 mb-2 pb-1 uppercase">Resumen Financiero</h3>
                <div className="grid grid-cols-4 gap-4 text-center">
                    <div className="border p-2 rounded">
                        <p className="text-xs text-gray-500 uppercase">Cobros</p>
                        <p className="font-bold text-lg">{resumen.cantidad_pagos}</p>
                    </div>
                    <div className="border p-2 rounded">
                        <p className="text-xs text-gray-500 uppercase">Efectivo</p>
                        <p className="font-bold text-lg">${resumen.efectivo.toLocaleString()}</p>
                    </div>
                    <div className="border p-2 rounded">
                        <p className="text-xs text-gray-500 uppercase">Tarjeta/Transf</p>
                        <p className="font-bold text-lg">${(resumen.tarjeta + resumen.transferencia).toLocaleString()}</p>
                    </div>
                    <div className="border p-2 rounded bg-gray-100">
                        <p className="text-xs text-gray-500 uppercase">TOTAL GENERAL</p>
                        <p className="font-bold text-xl">${resumen.total.toLocaleString()}</p>
                    </div>
                </div>
            </div>

            {/* TABLA DETALLADA */}
            <div className="mb-8">
                <h3 className="font-bold border-b border-gray-400 mb-2 pb-1 uppercase">Desglose de Movimientos</h3>
                <table className="w-full text-xs text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-100 border-b border-black">
                            <th className="p-2">HORA</th>
                            <th className="p-2">FOLIO</th>
                            <th className="p-2">CUENTA</th>
                            <th className="p-2">MÉTODO</th>
                            <th className="p-2 text-right">MONTO</th>
                        </tr>
                    </thead>
                    <tbody>
                        {resumen.lista_pagos && resumen.lista_pagos.map((p: any, i: number) => (
                            <tr key={p.id} className="border-b border-gray-200">
                                <td className="p-2">{new Date(p.fecha_pago).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                                <td className="p-2 font-mono">{p.folio_interno || '---'}</td>
                                <td className="p-2">{Array.isArray(p.predios) ? p.predios[0]?.cuenta_catastral : p.predios?.cuenta_catastral || 'N/A'}</td>
                                <td className="p-2 uppercase">{p.metodo_pago}</td>
                                <td className="p-2 text-right font-bold">${p.total_pagado.toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* FIRMAS */}
            <div className="mt-20 flex justify-between gap-10">
                <div className="flex-1 text-center border-t border-black pt-2">
                    <p className="font-bold uppercase">{cajera}</p>
                    <p className="text-xs text-gray-500">FIRMA CAJERA</p>
                </div>
                <div className="flex-1 text-center border-t border-black pt-2">
                    <p className="font-bold uppercase">SUPERVISOR / ADMIN</p>
                    <p className="text-xs text-gray-500">FIRMA DE CONFORMIDAD</p>
                </div>
            </div>
        </div>
    );
});

ReporteCorte.displayName = 'ReporteCorte';