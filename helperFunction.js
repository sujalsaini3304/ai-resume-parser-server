// import fs from "fs";
// import mammoth from "mammoth";

// // ---------------------- CLEAN TEXT -------------------------
// export function cleanText(text) {
//     text = text.normalize("NFKD");

//     text = text.replace(/[^\w\s\.,;:\-\(\)/@&%+]/gu, " ");
//     text = text.replace(/[\u2022\u25CF\u25A0\u25E6\u2043\u2023\u2219\uF0B7\uF0A7\uF0FC]/g, " ");
//     text = text.replace(/\|/g, " ");
//     text = text.replace(/\b\d+\s*[\.\-\)]\s*/g, " ");
//     text = text.replace(/\s+/g, " ").trim();

//     return text;
// }

// // ---------------------- PDF (dynamic import) -------------------------
// export async function extractPDF(filePath) {
//     const pdfParse = (await import("pdf-parse")).default; // FIX FOR NODE 24

//     const buffer = fs.readFileSync(filePath);
//     const data = await pdfParse(buffer);
//     return cleanText(data.text || "");
// }

// // ---------------------- DOCX -------------------------
// export async function extractDOCX(filePath) {
//     const raw = await mammoth.extractRawText({ path: filePath });
//     return cleanText(raw.value || "");
// }

// // ---------------------- TXT -------------------------
// export async function extractTXT(filePath) {
//     const raw = fs.readFileSync(filePath, "utf8");
//     return cleanText(raw);
// }

// // ---------------------- UNIVERSAL -------------------------
// export async function extractStructuredText(filePath) {
//     const lower = filePath.toLowerCase();

//     if (lower.endsWith(".pdf")) return extractPDF(filePath);
//     if (lower.endsWith(".docx")) return extractDOCX(filePath);
//     if (lower.endsWith(".txt")) return extractTXT(filePath);

//     throw new Error("Only PDF, DOCX, TXT supported.");
// }


import pdfjs from "pdfjs-dist/legacy/build/pdf.js";
const { getDocument } = pdfjs;


// ---------------------- CLEAN TEXT -------------------------
export function cleanText(text) {
    text = text.normalize("NFKD");

    text = text.replace(/[^\w\s\.,;:\-\(\)/@&%+]/gu, " ");
    text = text.replace(/[\u2022\u25CF\u25A0\u25E6\u2043\u2023\u2219\uF0B7\uF0A7\uF0FC]/g, " ");
    text = text.replace(/\|/g, " ");
    text = text.replace(/\b\d+\s*[\.\-\)]\s*/g, " ");
    text = text.replace(/\s+/g, " ").trim();

    return text;
}

// ---------------------- PDF (using pdfjs-dist) -------------------------
export async function extractPDF(buffer) {
    const loadingTask = getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    let text = "";

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map((item) => item.str).join(" ");
        text += pageText + "\n";
    }

    return cleanText(text);
}

// ---------------------- DOCX -------------------------
export async function extractDOCX(buffer) {
    const result = await mammoth.extractRawText({ buffer });
    return cleanText(result.value || "");
}

// ---------------------- TXT -------------------------
export async function extractTXT(buffer) {
    return cleanText(buffer.toString("utf8"));
}

// ---------------------- UNIVERSAL -------------------------
export async function extractStructuredText(file) {
    const name = file.originalname.toLowerCase();
    const buffer = file.buffer;

    if (name.endsWith(".pdf")) return extractPDF(buffer);
    if (name.endsWith(".docx")) return extractDOCX(buffer);
    if (name.endsWith(".txt")) return extractTXT(buffer);

    throw new Error("Only PDF, DOCX, TXT files supported.");
}
