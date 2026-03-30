import { axiosClient } from './axiosClient.js'

/**
 * uploads.js
 * ----------
 * Two upload strategies — use whichever fits the context.
 * Both return an image_url that goes straight into the event submission body.
 */

/**
 * Flow A — Presign (browser-direct, recommended)
 * -----------------------------------------------
 * Step 1: Call getPresignedUrl to get a short-lived PUT URL + the final image_url.
 * Step 2: PUT the raw File directly to S3 using uploadToS3.
 * Step 3: Submit image_url in the POST /api/events body.
 *
 * No file bytes pass through the backend — zero server bandwidth cost.
 */

/**
 * POST /api/uploads/presign
 * Returns a presigned PUT URL + the permanent image_url.
 *
 * @param {string} filename      original filename (e.g. 'poster.jpg')
 * @param {string} content_type  MIME type (e.g. 'image/jpeg')
 * @returns {{ presigned_url: string, image_url: string }}
 */
export async function getPresignedUrl(filename, content_type) {
  const { data } = await axiosClient.post('/api/uploads/presign', {
    filename,
    content_type,
  })
  return data
}

/**
 * PUT file bytes directly to S3 using the presigned URL.
 * Uses the native fetch API — no Axios — because S3 presigned URLs
 * must not include extra headers (like Authorization) that Axios would add.
 *
 * @param {string} presignedUrl  from getPresignedUrl()
 * @param {File}   file          raw File object from <input type="file">
 * @param {Function} [onProgress]  callback(percent: number)
 */
export async function uploadToS3(presignedUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.open('PUT', presignedUrl, true)
    xhr.setRequestHeader('Content-Type', file.type)

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100))
        }
      }
    }

    xhr.onload  = () => xhr.status === 200 ? resolve() : reject(new Error(`S3 upload failed: ${xhr.status}`))
    xhr.onerror = () => reject(new Error('S3 upload network error'))
    xhr.send(file)
  })
}

/**
 * Convenience: presign + S3 PUT in one call.
 * Returns image_url ready to include in the event body.
 *
 * @param {File}     file
 * @param {Function} [onProgress]
 * @returns {string} image_url
 */
export async function uploadImagePresign(file, onProgress) {
  const { presigned_url, image_url } = await getPresignedUrl(file.name, file.type)
  await uploadToS3(presigned_url, file, onProgress)
  return image_url
}


/**
 * Flow B — Direct server upload (multipart/form-data)
 * ----------------------------------------------------
 * POST /api/uploads/image
 * Sends the file to the backend which validates and streams it to S3.
 * Simpler but uses server bandwidth. Good for testing or fallback.
 *
 * @param {File}     file
 * @param {Function} [onProgress]  callback(percent: number)
 * @returns {{ image_url, filename, size_bytes, content_type, uploaded_at }}
 */
export async function uploadImageDirect(file, onProgress) {
  const formData = new FormData()
  formData.append('file', file)

  const { data } = await axiosClient.post('/api/uploads/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress
      ? (e) => onProgress(Math.round((e.loaded / (e.total ?? 1)) * 100))
      : undefined,
  })
  return data
}
