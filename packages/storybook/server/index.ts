import polka from 'polka'

const PORT = process.env.PORT ?? 3001
const TARGET_URL = (new URL(process.env.TARGET_URL ?? 'http://localhost')).origin

polka()
  .listen(PORT, (err: Error) => {
    if (err) throw err
    console.log(`> Running on ${TARGET_URL}:${PORT}`)
  })
  .get('/api/hello-world', (_, res) => { 
    res.end('Hello World!')
  })