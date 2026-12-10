import Koa from 'koa'
import cors from '@koa/cors'
import { bodyParser } from '@koa/bodyparser'
import respond from 'koa-respond'
import { config } from './config.js'
import { errorHandler } from './middleware.js'
import { router } from './router.js'

export const app = new Koa()

app.use(errorHandler)
app.use(cors({ origin: config.clientOrigin, credentials: true }))
app.use(bodyParser({ jsonLimit: '10kb' }))
app.use(respond())
app.use(router.routes())
app.use(router.allowedMethods())
