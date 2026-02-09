import { User, MapPin, ArrowRight } from 'lucide-react'

interface Props {
    resultados: any[];
    seleccionar: (item: any) => void;
}

export default function ListaResultados({ resultados, seleccionar }: Props) {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-blue-50 p-4 border-b border-blue-100 flex justify-between items-center">
                <h3 className="font-bold text-blue-900">Se encontraron {resultados.length} coincidencias</h3>
                <span className="text-xs text-blue-700">Seleccione el correcto</span>
            </div>
            <div className="divide-y divide-gray-100 max-h-[60vh] overflow-y-auto">
                {resultados.map((r) => (
                    <div key={r.id} onClick={() => seleccionar(r)} className="p-4 hover:bg-blue-50 cursor-pointer transition flex justify-between items-center group">
                        <div>
                            <p className="font-bold text-lg text-gray-800 group-hover:text-blue-700">{r.contribuyentes.nombre_completo}</p>
                            <div className="flex gap-4 text-sm text-gray-500 mt-1">
                                <span className="flex items-center gap-1"><User className="w-3 h-3" /> Cuenta: {r.cuenta_catastral}</span>
                                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {r.calle} #{r.numero_exterior}, {r.colonia}</span>
                            </div>
                        </div>
                        <ArrowRight className="text-gray-300 group-hover:text-blue-600 transition" />
                    </div>
                ))}
            </div>
        </div>
    )
}