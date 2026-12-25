const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET

export const canUpload = Boolean(cloud && preset)

/**
 * Sends a picture to Cloudinary and gives its address. It is redrawn first: that makes a phone's photo small enough to
 * send, and removes the place where it was taken, the camera and the file name. Throws a message for the administrator.
 */
export async function uploadPicture(file: File): Promise<string> {
  const photo = await createImageBitmap(file).catch(() => {
    throw new Error("Bilden går inte att öppna. Välj en bild som är jpg, png eller webp.")
  })
  const scale = Math.min(1, 2000 / Math.max(photo.width, photo.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(photo.width * scale)
  canvas.height = Math.round(photo.height * scale)
  const context = canvas.getContext("2d")!
  context.fillStyle = "#fff" // Under transparent parts, which jpg can't keep.
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(photo, 0, 0, canvas.width, canvas.height)

  try {
    const picture = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85))
    const body = new FormData()
    body.set("file", picture!, "bild.jpg")
    body.set("upload_preset", preset!)
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body, signal: AbortSignal.timeout(60_000) })
    const { secure_url } = await response.json()
    if (!response.ok || !secure_url) throw new Error()
    return secure_url
  } catch {
    throw new Error("Bilden kunde inte laddas upp. Försök igen, eller välj en av våra bilder.")
  }
}
