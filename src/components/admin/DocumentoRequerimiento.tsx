import React from 'react';

// Tipos de datos para el reporte
interface Props {
    folio: string;
    contribuyente: string;
    direccion: string;
    cuenta: string;
    periodo: string; // ej: "2022-2025"
    desglose: {
        cuota: number;
        recargos: number;
        multa: number;
        gastos: number;
        total: number;
    };
}

export const DocumentoRequerimiento = React.forwardRef<HTMLDivElement, Props>((props, ref) => {
    const { folio, contribuyente, direccion, cuenta, periodo, desglose } = props;

    // Fecha actual formateada
    const fechaHoy = new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });

    return (
        <div ref={ref} className="bg-white text-black p-12 font-serif text-xs leading-relaxed max-w-[21.5cm] mx-auto min-h-[28cm] relative">

            {/* ENCABEZADO */}
            <div className="flex justify-between items-start mb-6 border-b-2 border-black pb-2">
                <div className="w-1/4">
                    {/* AQUÍ VA TU LOGO. Asegúrate de que la ruta sea correcta */}
                    <img src="/logo-ayuntamiento.png" alt="Logo" className="w-24 h-auto object-contain" />
                </div>
                <div className="text-center w-2/4 pt-2">
                    <h1 className="font-bold text-lg">REQUERIMIENTO DE PAGO</h1>
                    <h2 className="font-bold text-md">AGUA POTABLE PIHUAMO</h2>
                </div>
                <div className="w-1/4 text-right text-[10px]">
                    <p className="font-bold">GOBIERNO MUNICIPAL</p>
                    <p>2024-2027</p>
                    <p className="italic">Trabajamos para cumplirte</p>
                </div>
            </div>

            {/* DATOS OFICIO */}
            <div className="text-right mb-6 font-bold">
                <p>DEPENDENCIA: PRESIDENCIA MUNICIPAL</p>
                <p>DEPARTAMENTO: HACIENDA PÚBLICA MUNICIPAL.</p>
                <p>NO. OFICIO: {folio}/2026</p>
                <p>ASUNTO: RECORDATORIO DE PAGO.</p>
            </div>

            {/* DESTINATARIO */}
            <div className="mb-6 font-bold uppercase">
                <p>{contribuyente}</p>
                <p>{direccion}</p>
                <p>NO. DE CUENTA: {cuenta}</p>
                <p>PIHUAMO, JAL.</p>
                <p>PRESENTE.-</p>
            </div>

            {/* CUERPO DEL TEXTO */}
            <div className="text-justify mb-4 space-y-4">
                <p>Estimado(a) contribuyente:</p>
                <p>
                    Por medio del presente, me permito informarle que, derivado del proceso de actualización en el sistema de cobro del
                    servicio de agua potable, se detectó que su cuenta presenta un adeudo correspondiente al periodo <strong>{periodo}</strong>, conforme
                    al siguiente desglose:
                </p>
            </div>

            {/* TABLA DE DEUDA */}
            <div className="mb-6 flex justify-center">
                <table className="w-3/4 border-collapse border border-black text-center">
                    <thead className="bg-gray-100 font-bold">
                        <tr>
                            <th className="border border-black p-1">AÑOS</th>
                            <th className="border border-black p-1">CUOTAS</th>
                            <th className="border border-black p-1">RECARGOS</th>
                            {/* Multa y Gastos suelen ser 0 si no se han aplicado, pero los ponemos para igualar el PDF */}
                            <th className="border border-black p-1">MULTA</th>
                            <th className="border border-black p-1">GASTOS</th>
                            <th className="border border-black p-1">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="border border-black p-2 font-bold">{periodo}</td>
                            <td className="border border-black p-2">${desglose.cuota.toLocaleString()}</td>
                            <td className="border border-black p-2">${desglose.recargos.toLocaleString()}</td>
                            <td className="border border-black p-2">${desglose.multa.toLocaleString()}</td>
                            <td className="border border-black p-2">${desglose.gastos.toLocaleString()}</td>
                            <td className="border border-black p-2 font-bold bg-gray-50">${desglose.total.toLocaleString()}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* TEXTO LEGAL */}
            <div className="text-justify mb-8 space-y-4">
                <p>
                    Por tal motivo, se le solicita respetuosamente acudir a la Hacienda Municipal (Área de Ingresos) en un plazo no mayor a
                    diez (10) días hábiles a partir de la recepción de esta notificación, a fin de cubrir el adeudo correspondiente aprovechando
                    los descuentos vigentes, o, en su caso, establecer un convenio de pago.
                </p>
                <p>
                    En caso de considerar que el adeudo indicado no corresponde, le solicitamos presentarse en la Hacienda Municipal con el
                    comprobante de pago respectivo para realizar la aclaración.
                </p>
                <p>
                    Sin otro particular, quedo a sus apreciables órdenes para cualquier aclaración adicional.
                </p>
            </div>

            {/* DESPEDIDA Y FIRMAS */}
            <div className="text-center mt-12">
                <p className="font-bold mb-16">ATENTAMENTE</p>

                <p className="text-[10px] mb-2 font-bold">"2026, AÑO DE LA MEMORIA HISTÓRICA DE PIHUAMO"</p>
                <p className="mb-10 uppercase">PIHUAMO, JAL., {fechaHoy.toUpperCase()}.</p>

                <div className="w-64 mx-auto border-t border-black pt-2">
                    <p className="font-bold">MTRO. JOSE ANTONIO DIAZ DENIZ</p>
                    <p>ENCARGADO DE LA HACIENDA MUNICIPAL</p>
                    <p>DE PIHUAMO, JALISCO.</p>
                </div>
            </div>

            {/* PIE DE PÁGINA */}
            <div className="absolute bottom-10 left-0 right-0 text-center text-[10px] text-gray-500">
                <p>Morelos #7 Centro Pihuamo, Jalisco. Tel. (312) 396 0236</p>
                <p>https://www.pihuamo.gob.mx/</p>
            </div>
        </div>
    );
});

DocumentoRequerimiento.displayName = 'DocumentoRequerimiento';