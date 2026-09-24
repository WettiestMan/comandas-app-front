import axios from 'axios'
import { env } from '@/config/env'
import { attachInterceptors } from '@/services/api/interceptors'

export const httpClient = axios.create({
  baseURL: env.apiUrl,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15_000,
})

attachInterceptors(httpClient)
