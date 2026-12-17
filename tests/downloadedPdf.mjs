// Extract the actual downloaded document with pypdf or Poppler.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

export function pdfText(bytes) {
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  const extract = 'import io,sys; from pypdf import PdfReader; ' +
    'sys.stdout.buffer.write(" ".join(p.extract_text() for p in PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages).encode("utf-8"))';
  const result = process.env.FLOW_PDF_PYTHON
    ? spawnSync(process.env.FLOW_PDF_PYTHON, ['-c', extract], { input: bytes })
    : spawnSync('pdftotext', ['-raw', '-', '-'], { input: bytes });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  return result.stdout.toString().replace(/\s+/g, ' ');
}
