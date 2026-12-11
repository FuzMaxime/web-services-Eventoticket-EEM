import { httpError } from '../../common/errors.js'
import { IMAGE_TYPES } from '../../db/models/index.js'

export const IMAGE_MAX_BYTES = 2 * 1024 * 1024 // 2 Mo

// Signature (premiers octets) de chaque format accepté : on ne se fie pas au seul Content-Type.
const SIGNATURES = {
  'image/jpeg': (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
}

const unsupported = (message) =>
  httpError(415, message, { extensions: { acceptedTypes: IMAGE_TYPES } })

const tooLarge = () =>
  httpError(413, `Image trop volumineuse (${IMAGE_MAX_BYTES / 1024 / 1024} Mo maximum)`, {
    extensions: { maxBytes: IMAGE_MAX_BYTES },
  })

// Lit le corps en s'arrêtant dès que la limite est dépassée (un Content-Length absent ou faux ne suffit pas à passer).
async function readLimited(stream, maxBytes) {
  const chunks = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    if (size > maxBytes) throw tooLarge()
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size)
}

// Corps binaire brut d'une image : 415 si le type n'est pas accepté ou si le contenu ne correspond pas
// au type annoncé, 413 au-delà de IMAGE_MAX_BYTES. Résultat dans ctx.state.image = { contentType, data }.
export const readImageBody = async (ctx, next) => {
  const contentType = ctx.request.type // sans les paramètres (« ; charset=… »)
  if (!IMAGE_TYPES.includes(contentType)) {
    throw unsupported(`Type de contenu non accepté : ${contentType || 'absent'}`)
  }
  const encoding = ctx.get('Content-Encoding')
  if (encoding && encoding.toLowerCase() !== 'identity') {
    throw unsupported('Corps compressé non accepté')
  }

  // Taille annoncée trop grande : refus immédiat, sans lire le corps.
  const declaredLength = Number(ctx.get('Content-Length'))
  if (declaredLength > IMAGE_MAX_BYTES) throw tooLarge()

  const data = await readLimited(ctx.req, IMAGE_MAX_BYTES)
  if (data.length === 0) throw httpError(400, 'Image absente')
  if (!SIGNATURES[contentType](data)) {
    throw unsupported(`Le contenu n'est pas une image ${contentType.slice('image/'.length).toUpperCase()} valide`)
  }

  ctx.state.image = { contentType, data }
  await next()
}
