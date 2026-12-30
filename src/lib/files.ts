/** Phones get the system share sheet, computers get a download */
export const canShareFile = (file: File): boolean =>
  matchMedia('(pointer: coarse)').matches && Boolean(navigator.canShare?.({ files: [file] }))

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Safari still reads the file after the click
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export async function shareOrDownload(file: File): Promise<void> {
  if (!canShareFile(file)) return downloadFile(file)
  try {
    await navigator.share({ files: [file] })
  } catch (err) {
    // Closing the share sheet is not an error; anything else must still give the user the file
    if ((err as Error).name !== 'AbortError') downloadFile(file)
  }
}
