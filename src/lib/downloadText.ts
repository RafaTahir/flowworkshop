export function downloadFile(name: string, file: Blob) {
  const objectUrl = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = name;
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  }
}

export function downloadText(name: string, content: string) {
  downloadFile(name, new Blob([content], { type: 'text/plain;charset=utf-8' }));
}
