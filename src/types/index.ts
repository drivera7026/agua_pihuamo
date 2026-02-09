// src/types/index.ts

export interface Contribuyente {
    id: string;
    nombre_completo: string;
    email?: string;
    telefono?: string;
    es_pensionado: boolean;
    url_inapam?: string;
    created_at?: string;
}

export interface Pago {
    id: string;
    anio_fiscal_pagado: number;
    total_pagado: number;
    fecha_pago: string;
}

export interface Predio {
    id: string;
    cuenta_catastral: string;
    calle: string;
    numero_exterior: string;
    colonia: string;
    fecha_inicio_servicio: number;
    contribuyentes: Contribuyente; // Relación con el dueño
    pagos: Pago[]; // Historial de pagos
    ultimo_anio_pagado: number;
}

// Para el cálculo de deuda en pantalla
export interface ConceptoDesglose {
    concepto: string;
    monto: number;
    es_descuento?: boolean;
}

export interface DeudaAnual {
    anio: number;
    estado: 'PAGADO' | 'DEUDA' | 'NO_APLICA';
    total: number;
    desglose: ConceptoDesglose[];
}