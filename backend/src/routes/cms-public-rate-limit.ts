import type { MiddlewareHandler } from 'hono'

type Bucket={start:number;count:number}
export type PublicRateLimitOptions={limit:number;windowMs:number}

const DEFAULT_PUBLIC_LIMIT=120
const TEST_PUBLIC_LIMIT=600
const PUBLIC_WINDOW_MS=60_000

export function selectPublicRateLimitOptions(env:{NODE_ENV?:string}=process.env):PublicRateLimitOptions{
 return{limit:env.NODE_ENV==='test'?TEST_PUBLIC_LIMIT:DEFAULT_PUBLIC_LIMIT,windowMs:PUBLIC_WINDOW_MS}
}

export function createPublicRateLimiter(limit=120,windowMs=60_000):MiddlewareHandler{
 const buckets=new Map<string,Bucket>()
 return async(c,next)=>{
  if(!/^\/api\/v1\/(?:auth|forms|render|public)\//.test(c.req.path))return next()
  const now=Date.now(),incoming=(c.env as {incoming?:{socket?:{remoteAddress?:string}}}|undefined)?.incoming?.socket?.remoteAddress
  const ip=incoming??c.req.header('x-real-ip')??c.req.header('x-forwarded-for')?.split(',')[0]?.trim()??'unknown',key=`${ip}:${c.req.path.split('/').slice(0,5).join('/')}`
  let bucket=buckets.get(key);if(!bucket||now-bucket.start>=windowMs){bucket={start:now,count:0};buckets.set(key,bucket)}
  if(bucket.count>=limit)return c.json({error:'RATE_LIMITED'},429,{'Retry-After':String(Math.max(1,Math.ceil((windowMs-(now-bucket.start))/1000)))})
  bucket.count++;if(buckets.size>10_000)for(const[k,v]of buckets)if(now-v.start>=windowMs)buckets.delete(k)
  await next()
 }
}
