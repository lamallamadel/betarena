import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPrice } from "../../../src/features/fantasy/formatPrice";
import { photoFor } from "../../../src/features/news/photo";

test("prix : une somme à virgule s'affiche au dixième", () => {
  const rest = 100 - Array.from({ length: 15 }, () => 6.3).reduce((sum, price) => sum + price, 0);
  assert.notEqual(rest, 5.5); // l'erreur d'arrondi existe bien
  assert.equal(formatPrice(rest), "5,5");
  assert.equal(formatPrice(11.5), "11,5");
  assert.equal(formatPrice(4), "4");
});

test("actualités : une rubrique inconnue a quand même une photo", () => {
  assert.ok(photoFor("BOTOLA").src);
  assert.notEqual(photoFor("europe").src, photoFor("botola").src);
});
