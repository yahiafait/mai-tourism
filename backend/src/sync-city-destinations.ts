import {PrismaClient} from '@prisma/client'
import {cityDestinations} from './city-destinations'
import {destinationGalleries} from './destination-galleries'

const db = new PrismaClient()

async function sync() {
  for (const city of cityDestinations) {
    const existing = await db.destination.findUnique({where:{slug:city.slug},select:{id:true,gallery:true}})
    await db.destination.upsert({
      where:{slug:city.slug},
      create:{...city,gallery:destinationGalleries[city.slug],published:true},
      update: existing ? {image:city.image,...(!existing.gallery.length?{gallery:destinationGalleries[city.slug]}:{})} : {},
    })
    console.log(`${existing ? 'Image actualisée' : 'Destination créée'} : ${city.title}`)
  }
}

sync().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect())
