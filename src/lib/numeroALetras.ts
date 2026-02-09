// src/lib/numeroALetras.ts

export function numeroALetras(amount: number): string {
    if (amount === 0) return "CERO PESOS 00/100 M.N.";

    const unidades = ["", "UN ", "DOS ", "TRES ", "CUATRO ", "CINCO ", "SEIS ", "SIETE ", "OCHO ", "NUEVE "];
    const decenas = ["", "DIEZ ", "VEINTE ", "TREINTA ", "CUARENTA ", "CINCUENTA ", "SESENTA ", "SETENTA ", "OCHENTA ", "NOVENTA "];
    const diez = ["DIEZ ", "ONCE ", "DOCE ", "TRECE ", "CATORCE ", "QUINCE ", "DIECISEIS ", "DIECISIETE ", "DIECIOCHO ", "DIECINUEVE "];
    const veintes = ["VEINTE ", "VEINTIUNO ", "VEINTIDOS ", "VEINTITRES ", "VEINTICUATRO ", "VEINTICINCO ", "VEINTISEIS ", "VEINTISIETE ", "VEINTIOCHO ", "VEINTINUEVE "];
    const centenas = ["", "CIENTO ", "DOSCIENTOS ", "TRESCIENTOS ", "CUATROCIENTOS ", "QUINIENTOS ", "SEISCIENTOS ", "SETECIENTOS ", "OCHOCIENTOS ", "NOVECIENTOS "];

    // Parte entera y decimal
    const entero = Math.floor(amount);
    const centavos = Math.round((amount - entero) * 100);
    const centavosStr = centavos < 10 ? `0${centavos}` : `${centavos}`;

    let letras = "";

    if (entero === 0) letras = "CERO ";
    else if (entero === 100) letras = "CIEN "; // Caso especial exacto
    else {
        // Millones
        const millones = Math.floor(entero / 1000000);
        const miles = Math.floor((entero % 1000000) / 1000);
        const resto = entero % 1000;

        if (millones > 0) {
            if (millones === 1) letras += "UN MILLON ";
            else letras += convertirGrupo(millones) + "MILLONES ";
        }

        if (miles > 0) {
            if (miles === 1) letras += "MIL ";
            else letras += convertirGrupo(miles) + "MIL ";
        }

        if (resto > 0) {
            letras += convertirGrupo(resto);
        }
    }

    return `${letras.trim()} PESOS ${centavosStr}/100 M.N.`;

    // Función auxiliar para grupos de 3 dígitos (0-999)
    function convertirGrupo(n: number): string {
        let output = "";
        if (n === 100) return "CIEN ";

        const c = Math.floor(n / 100);
        const d = Math.floor((n % 100) / 10);
        const u = n % 10;

        if (c > 0) output += centenas[c];

        if (d === 0) {
            if (u > 0) output += unidades[u];
        } else if (d === 1) {
            output += diez[u];
        } else if (d === 2) {
            if (u === 0) output += "VEINTE ";
            else output += veintes[u]; // Veintiuno, Veintidos...
        } else {
            output += decenas[d];
            if (u > 0) output += "Y " + unidades[u];
        }

        return output;
    }
}