import type {Metadata} from 'next'
import {cookies} from 'next/headers'
import '../src/style.css'
import '../src/theme.css'

export const metadata:Metadata={metadataBase:new URL(process.env.PUBLIC_ORIGIN||'http://localhost:8080'),title:'MAI Tourisme',description:'Voyages, destinations et services MAI Tourisme.'}

export default async function RootLayout({children}:{children:React.ReactNode}){
 const value=(await cookies()).get('mai_locale')?.value
 const locale=value==='en'?'en':'fr'
 return <html lang={locale} dir="ltr"><body>{children}</body></html>
}
