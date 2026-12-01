import type {NextConfig} from 'next'

const apiOrigin=process.env.API_INTERNAL_ORIGIN || 'http://localhost:3000'
const config:NextConfig={
 output:'standalone',
 async rewrites(){return [
  {source:'/api/:path*',destination:`${apiOrigin}/api/:path*`},
  {source:'/sitemap.xml',destination:`${apiOrigin}/api/v1/sitemap.xml`}
 ]}
}
export default config
