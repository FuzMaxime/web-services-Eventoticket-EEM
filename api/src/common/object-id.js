// Un id MongoDB fait 24 caractères hexadécimaux.
export const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i

export const isObjectId = (value) => typeof value === 'string' && OBJECT_ID_PATTERN.test(value)
