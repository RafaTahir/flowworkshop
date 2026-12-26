export async function readBytes(response, limit) {
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw new Error('Unexpected source size');
  }
  const bytes = new Uint8Array(limit);
  let offset = 0;
  for await (const part of response.body) {
    if (offset + part.byteLength > limit) throw new Error('Source too large');
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return bytes.subarray(0, offset);
}
