import { app } from './app.js'
import { config } from './common/config.js'
import { connectDb } from './db/index.js'
import { startScheduler } from './scheduler.js'

await connectDb(config.mongoUri)
app.listen(config.port, () => console.log(`API : http://localhost:${config.port}/api/v1`))
startScheduler()
