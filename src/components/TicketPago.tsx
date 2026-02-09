import React, { forwardRef } from 'react';

// Definimos la estructura para el desglose detallado
interface SubItem {
    concepto: string;
    monto: number;
}

interface ItemTicket {
    titulo: string; // Ej: "AÑO 2023"
    total: number;
    desglose: SubItem[]; // Lista de conceptos (Agua, Recargo, etc)
}

interface TicketProps {
    folio: string;
    fecha: string;
    cliente: string;
    cuenta: string;
    ubicacion: string;
    items: ItemTicket[]; // <--- CAMBIO IMPORTANTE: Ahora es una lista compleja
    total: number;
    metodoPago: string;
}

export const TicketPago = forwardRef<HTMLDivElement, TicketProps>((props, ref) => {

    // Helper para moneda
    const f = (n: number) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

    return (
        <div ref={ref} className="p-2 font-mono text-xs text-black bg-white leading-none" style={{ width: '80mm' }}>

            {/* ENCABEZADO CON LOGO */}
            <div className="flex flex-col items-center text-center mb-4">
                {/* Asegúrate de poner tu logo en la carpeta public de Next.js */}
                <img
                    src="/logo-ayuntamiento.png"
                    alt="Logo Municipio"
                    className="w-16 h-16 object-contain mb-2 grayscale"
                />

                <h2 className="font-bold text-sm leading-tight">SISTEMA DE AGUA POTABLE</h2>
                <h3 className="font-bold text-base leading-tight mt-1">PIHUAMO, JALISCO</h3>
                <p className="mt-1">Palacio Municipal S/N</p>
                <p>Col. Centro, CP 49870</p>
                <p className="mt-1 text-[10px]">RFC: MAPI850101XYZ</p>
            </div>

            <div className="border-b border-black border-dashed my-2"></div>

            {/* INFO DEL PAGO */}
            <div className="mb-2 text-[11px] space-y-1">
                <div className="flex justify-between">
                    <strong>FOLIO:</strong> <span>{props.folio}</span>
                </div>
                <div className="flex justify-between">
                    <strong>FECHA:</strong> <span>{props.fecha}</span>
                </div>
                <div className="flex justify-between">
                    <strong>PAGO:</strong> <span>{props.metodoPago.toUpperCase()}</span>
                </div>
            </div>

            {/* INFO DEL CLIENTE */}
            <div className="mb-2 text-[11px] space-y-1">
                <p><strong>CUENTA:</strong> {props.cuenta}</p>
                <div>
                    <strong>NOMBRE:</strong>
                    <p className="whitespace-normal">{props.cliente}</p>
                </div>
                <div>
                    <strong>DIRECCIÓN:</strong>
                    <p className="whitespace-normal">{props.ubicacion}</p>
                </div>
            </div>

            <div className="border-b border-black border-dashed my-2"></div>

            {/* TABLA DE CONCEPTOS DETALLADA */}
            <div className="w-full text-[10px] mb-2">
                <div className="flex justify-between font-bold border-b border-black pb-1 mb-1">
                    <span>CONCEPTO</span>
                    <span>IMPORTE</span>
                </div>

                {props.items.map((anio, i) => (
                    <div key={i} className="mb-2 border-b border-dotted border-gray-400 pb-1 last:border-0">
                        {/* Cabecera del Año */}
                        <div className="flex justify-between font-bold mt-1">
                            <span>{anio.titulo}</span>
                            <span>{f(anio.total)}</span>
                        </div>

                        {/* Desglose de Conceptos (Recargos, Base, etc) */}
                        <div className="pl-2 mt-1 space-y-0.5">
                            {anio.desglose.map((sub, j) => (
                                <div key={j} className="flex justify-between text-[9px] text-gray-800">
                                    <span>• {sub.concepto}</span>
                                    <span>{f(sub.monto)}</span>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-between font-bold text-[10px] mt-0.5 border-t border-dotted pt-0.5">
                            <span>SUBTOTAL {anio.titulo.replace('Agua Año ', '')}</span>
                            <span>{f(anio.total)}</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="border-b border-black border-dashed my-2"></div>

            {/* TOTALES */}
            <div className="flex justify-between text-lg font-bold my-4">
                <span>TOTAL:</span>
                <span>{f(props.total)}</span>
            </div>

            {/* TOTAL EN LETRA (OPCIONAL, SI QUIERES) */}
            {/* <p className="text-[9px] uppercase mb-4 text-center">( Ocho mil setecientos... )</p> */}

            <p className="text-center mt-4 mb-8 text-[10px] leading-tight">
                ¡Gracias por su pago puntual!<br />
                Cualquier aclaración requiere este ticket.<br />
                Conserve este comprobante.
            </p>
            <div className="text-center text-[10px]">.</div>
        </div>
    );
});

TicketPago.displayName = 'TicketPago';