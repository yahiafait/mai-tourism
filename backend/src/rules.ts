export function passwordFitsBcrypt(password: string) {
  return Buffer.byteLength(password, 'utf8') <= 72
}
export function reservationFits(capacity: number, occupied: number, requested: number) {
  return Number.isInteger(requested) && requested > 0 && occupied + requested <= capacity
}
export function netPrice(price: number, discount: number) {
  return Math.round(price * (100 - discount) / 100)
}