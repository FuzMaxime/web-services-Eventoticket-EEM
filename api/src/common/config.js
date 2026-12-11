function required(name) {
  const value = process.env[name]
  if (!value) throw new Error(`Variable d'environnement manquante : ${name} (voir .env.example)`)
  return value
}

const port = Number(process.env.PORT ?? 3000)

export const config = {
  port,
  publicUrl: (process.env.PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/$/, ''),
  mongoUri: required('MONGO_URI'),
  clientOrigin: required('CLIENT_ORIGIN'),
  jwtAccessSecret: required('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET'),
  bookingTtlSeconds: Number(process.env.BOOKING_TTL_SECONDS ?? 600),
}
