/** 11.5 → « 11,5 ». Sans unité : ce ne sont pas des pièces. Au dixième : une somme de prix peut donner 5,500000000000028. */
export const formatPrice = (price: number) => String(Math.round(price * 10) / 10).replace('.', ',');
