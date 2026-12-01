const localImages=new Set(['/images/hero.jpg','/images/istanbul.jpg','/images/italie.jpg'])

export function optimizedImage(source:string){
 return localImages.has(source)?source.replace(/\.jpg$/,'.webp'):source
}
