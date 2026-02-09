import { CheckCircle, Printer } from 'lucide-react'

interface Props {
    folio: string;
    onImprimir: () => void;
    onNuevo: () => void;
}

export default function VistaExito({ folio, onImprimir, onNuevo }: Props) {
    return (
        <div className="bg-green-100 border border-green-300 p-8 rounded-xl text-center mb-6 max-w-2xl mx-auto animate-in zoom-in">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-green-800 mb-2">¡Cobro Registrado!</h2>
            <p className="text-green-700 mb-6">Folio: <strong>{folio}</strong></p>
            <div className="flex justify-center gap-4">
                <button onClick={onImprimir} className="bg-green-700 text-white px-8 py-3 rounded-lg font-bold flex items-center gap-2 hover:bg-green-800 shadow-lg">
                    <Printer className="w-6 h-6" /> IMPRIMIR TICKET
                </button>
                <button onClick={onNuevo} className="bg-white text-green-700 border border-green-700 px-6 py-3 rounded-lg font-bold">
                    Nueva Consulta
                </button>
            </div>
        </div>
    )
}