import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const serie = searchParams.get('serie');
    const folio = searchParams.get('folio');

    if (!folio) {
        return NextResponse.json({ error: 'Falta el folio' }, { status: 400 });
    }

    try {
        // const pdfBuffer = await fetch(`http://servidor-contpaq/api/pdf/${folio}`).then(res => res.arrayBuffer());

        // SIMULACIÓN: Se crea un PDF vacío para que no de error
        const pdfSimulado = `%PDF-1.4
    1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
    2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
    3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj
    4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
    5 0 obj << /Length 44 >> stream
    BT /F1 24 Tf 100 700 Td (FACTURA FOLIO: ${folio}) Tj ET endstream
    xref
    0 6
    0000000000 65535 f
    0000000010 00000 n
    0000000060 00000 n
    0000000157 00000 n
    0000000302 00000 n
    0000000389 00000 n
    trailer << /Size 6 /Root 1 0 R >>
    startxref
    483
    %%EOF`;

        return new NextResponse(pdfSimulado, {
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="Factura_${serie}_${folio}.pdf"`,
            },
        });

    } catch (error) {
        return NextResponse.json({ error: 'Error al obtener factura' }, { status: 500 });
    }
}