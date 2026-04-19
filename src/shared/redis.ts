// import Client from 'ioredis'
// import Redlock from 'redlock'
// import envConfig from 'src/shared/config'

// export const redis = new Client(envConfig.REDIS_URL, {
//   maxRetriesPerRequest: 3,
//   connectTimeout: 10000,
//   lazyConnect: true
// })

// // Handle Redis connection errors gracefully
// redis.on('error', (err) => {
//   console.error('Redis connection error:', err)
//   // Don't crash the application, just log the error
// })

// redis.on('connect', () => {
//   console.log('Redis connected')
// })

// redis.on('reconnecting', () => {
//   console.log('Redis reconnecting...')
// })

// redis.on('close', () => {
//   console.log('Redis connection closed')
// })

// redis.on('ready', () => {
//   console.log('Redis ready')
// })

// export const redlock = new Redlock([redis], {
//   retryCount: 3,
//   retryDelay: 200 // time in ms
// })

// // Handle redlock errors
// redlock.on('clientError', (err) => {
//   console.error('Redlock client error:', err)
// })
