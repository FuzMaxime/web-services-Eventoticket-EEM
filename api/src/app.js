import Koa from 'koa'
import cors from '@koa/cors'
import { bodyParser } from '@koa/bodyparser'
import respond from 'koa-respond'
import { config } from './common/config.js'
import { errorHandler, securityHeaders } from './common/middleware.js'
import { router } from './router.js'

export const app = new Koa()

app.use(securityHeaders)
app.use(errorHandler)
app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
    exposeHeaders: ['Location', 'Retry-After', 'WWW-Authenticate'],
  }),
)
app.use(bodyParser({ jsonLimit: '10kb' }))
app.use(respond())
app.use(router.routes())
// Méthode non prévue : 405 avec l'en-tête Allow (le corps est produit par errorHandler).
app.use(router.allowedMethods())
