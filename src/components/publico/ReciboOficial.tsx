import React, { forwardRef } from 'react';
import Image from 'next/image';

interface Props {
    folio: string;
    fecha: string;
    contribuyente: string;
    direccion: string;
    cuenta: string;
    items: any[];
    total: number;
    totalLetra: string; // Necesitarás una función para convertir número a letra
}

export const ReciboOficial = forwardRef<HTMLDivElement, Props>((props, ref) => {
    return (
        <div ref={ref} className="bg-white p-8 text-xs font-sans text-gray-800" style={{ width: '21.59cm', minHeight: '27.94cm' }}>

            {/* --- ENCABEZADO --- */}
            <div className="flex justify-between items-start mb-6 border-b pb-4">
                <div className="flex items-center gap-4">
                    {/* Asegúrate de tener el logo en public/logo-ayuntamiento.png */}
                    <img src="/logo-ayuntamiento.png" alt="Logo" className="w-24 h-auto" />
                    <div className="text-center">
                        <h1 className="font-bold text-lg uppercase text-gray-700">Municipio de Pihuamo Jalisco</h1>
                        <p className="text-xs">SISTEMA DE AGUA POTABLE Y ALCANTARILLADO</p>
                        <p className="text-[10px] text-gray-500">RFC: MP1871101L94</p>
                    </div>
                </div>

                <div className="text-right">
                    <div className="border border-gray-300 rounded p-2 bg-gray-50">
                        <p className="font-bold">RECIBO DE PAGO EN LÍNEA</p>
                        <p className="text-sm text-red-600 font-bold">Folio: {props.folio}</p>
                    </div>
                    <p className="mt-2">Fecha de Emisión: {props.fecha}</p>
                    <p className="text-[10px] text-gray-500">Lugar: Pihuamo, Jalisco</p>
                </div>
            </div>

            {/* --- DATOS DEL CONTRIBUYENTE --- */}
            <div className="mb-6 grid grid-cols-2 gap-8">
                <div className="border border-gray-200 rounded p-3">
                    <h3 className="font-bold bg-gray-100 px-2 py-1 mb-2 text-xs uppercase">Datos del Contribuyente</h3>
                    <p><span className="font-bold">Nombre:</span> {props.contribuyente}</p>
                    <p><span className="font-bold">Cuenta Catastral:</span> {props.cuenta}</p>
                    <p className="mt-1"><span className="font-bold">Domicilio:</span></p>
                    <p className="uppercase text-[10px]">{props.direccion}</p>
                </div>
                <div className="border border-gray-200 rounded p-3">
                    <h3 className="font-bold bg-gray-100 px-2 py-1 mb-2 text-xs uppercase">Datos Fiscales Emisor</h3>
                    <p>Régimen Fiscal: 603 - Personas Morales con Fines no Lucrativos</p>
                    <p>Uso CFDI: S01 - Sin efectos fiscales</p>
                    <p>Método de Pago: PUE - Pago en una sola exhibición</p>
                </div>
            </div>

            {/* --- TABLA DE CONCEPTOS --- */}
            <table className="w-full mb-6 border-collapse">
                <thead>
                    <tr className="bg-blue-900 text-white text-center">
                        <th className="py-2 px-1 w-16 border">Cant</th>
                        <th className="py-2 px-1 border">Concepto / Descripción</th>
                        <th className="py-2 px-1 w-24 border">Año</th>
                        <th className="py-2 px-1 w-32 border">Importe</th>
                    </tr>
                </thead>
                <tbody>
                    {props.items.map((anio: any, idx) => (
                        <React.Fragment key={idx}>
                            {/* Título del Año */}
                            <tr className="bg-gray-100 font-bold">
                                <td className="border px-2 py-1 text-center">1</td>
                                <td className="border px-2 py-1" colSpan={2}>PAGO DE DERECHOS DE AGUA POTABLE {anio.anio}</td>
                                <td className="border px-2 py-1 text-right">${anio.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</td>
                            </tr>
                            {/* Desglose pequeño */}
                            {anio.desglose.map((d: any, i: number) => (
                                <tr key={`${idx}-${i}`} className="text-[10px] text-gray-500">
                                    <td className="border px-2 border-t-0"></td>
                                    <td className="border px-2 border-t-0 pl-6">{d.concepto}</td>
                                    <td className="border px-2 border-t-0 text-center">{anio.anio}</td>
                                    <td className="border px-2 border-t-0 text-right">{d.monto < 0 ? '-' : ''}${Math.abs(d.monto).toFixed(2)}</td>
                                </tr>
                            ))}
                        </React.Fragment>
                    ))}
                </tbody>
            </table>

            {/* --- TOTALES Y LETRA --- */}
            <div className="flex justify-between items-start mb-8">
                <div className="w-2/3 pr-8">
                    <p className="font-bold mb-1">IMPORTE CON LETRA:</p>
                    <p className="bg-gray-100 p-2 rounded text-xs uppercase border border-gray-200">
                        (*** {props.totalLetra} ***)
                    </p>
                    <p className="mt-4 text-[10px] text-gray-400 text-justify">
                        Este documento es un comprobante oficial de pago realizado a través del portal digital del Municipio de Pihuamo.
                        Para facturación fiscal (CFDI), favor de acudir a ventanilla o solicitarlo en el portal dentro del mes en curso.
                    </p>
                </div>
                <div className="w-1/3">
                    <div className="flex justify-between mb-1">
                        <span>Subtotal:</span>
                        <span>${props.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between mb-2 pb-2 border-b">
                        <span>Descuentos:</span>
                        <span>$0.00</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg text-blue-900">
                        <span>TOTAL:</span>
                        <span>${props.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
                    </div>
                </div>
            </div>

            {/* --- SELLOS DIGITALES (SIMULACIÓN VISUAL) --- */}
            <div className="border-t-2 border-dashed pt-4 mt-8 flex gap-4">
                <div className="w-24 h-24 bg-white border border-gray-300 p-1">
                    {/* Aquí iría un QR Real generado con librería qrcode.react */}
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=ValidacionPagoMunicipio" alt="QR" className="w-full h-full opacity-80" />
                </div>
                <div className="flex-1 text-[8px] break-all text-gray-400 font-mono">
                    <p className="font-bold text-gray-600 mb-1">Sello Digital del Sistema:</p>
                    <p>||1.1|98234-23423-234234-23423|2026-01-23T10:00:00|PAGO_EN_LINEA_VERIFICADO|{props.folio}|... (Cadena encriptada de seguridad) ... ||</p>

                    <p className="font-bold text-gray-600 mt-2 mb-1">Cadena Original:</p>
                    <p>Este recibo tiene validez administrativa. La autenticidad de este documento puede ser verificada en la tesorería municipal.</p>
                </div>
            </div>

        </div>
    );
});

ReciboOficial.displayName = "ReciboOficial";