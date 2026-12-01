import type {MetadataRoute} from 'next'

export default function robots():MetadataRoute.Robots{
 const origin=new URL(process.env.PUBLIC_ORIGIN||'http://localhost:8080').origin
 return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/espace-client','/verification','/reinitialiser','/newsletter/desinscription','/api/']},sitemap:origin+'/sitemap.xml'}
}
