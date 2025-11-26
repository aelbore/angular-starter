
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      TARGET_URL?: string
      PORT?: number
    }
  }
}

export {}