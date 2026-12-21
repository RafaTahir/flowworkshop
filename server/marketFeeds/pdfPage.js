// Server only. Load the parser on demand and decode just the reporting page.
// The issuer and byte limit are checked by each feed before calling this helper.
export async function pdfPage(bytes, pageNumber) {
  const { getDocumentProxy } = await import('unpdf');
  const document = await getDocumentProxy(bytes, { isEvalSupported: false, verbosity: 0 });
  try {
    const page = await document.getPage(pageNumber);
    const { items } = await page.getTextContent();
    return items.map(item => item.str).join(' ').replace(/\s+/g, ' ').trim();
  } finally {
    await document.loadingTask.destroy();
  }
}
