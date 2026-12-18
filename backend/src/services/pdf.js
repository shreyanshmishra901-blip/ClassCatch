import { PDFParse } from "pdf-parse";

/**
 * Extracts plain text from an uploaded PDF buffer using pdf-parse v2.
 */
export async function extractPdfText(buffer) {
  if (!buffer || buffer.length === 0) {
    throw new Error("Uploaded PDF file is empty.");
  }

  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const text = (result?.text || "").trim();
    if (!text) {
      throw new Error(
        "No readable text was found in this PDF. If it is a scanned image PDF, please upload a screenshot/photo in Whiteboard / Photo mode."
      );
    }
    return {
      text,
      pages: result?.total || 1,
    };
  } finally {
    if (typeof parser.destroy === "function") {
      await parser.destroy().catch(() => {});
    }
  }
}

