// Self-check: npx esbuild src/lib/place-photos.check.ts --bundle --platform=node --format=esm --alias:@=./src | node --input-type=module
import assert from "node:assert";
import { hasRealPhoto, isAiIllustration, isUsablePhoto } from "./place-photos";
import { photoOf } from "./place-page";

const COMMONS_URL =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Example.jpg/960px-Example.jpg";
const AI_STORAGE_URL =
  "https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/chinnakallar-falls.webp";
const AI_LOCAL_URL = "/illustrations/places/chinnakallar-falls.webp";

async function run() {
  assert.equal(isAiIllustration(COMMONS_URL), false);
  assert.equal(isAiIllustration(AI_STORAGE_URL), true);
  assert.equal(isAiIllustration(AI_LOCAL_URL), true);

  assert.equal(isUsablePhoto(COMMONS_URL), true);
  assert.equal(isUsablePhoto(AI_STORAGE_URL), true);
  assert.equal(isUsablePhoto("/illustrations/falls.webp"), true);
  assert.equal(isUsablePhoto(null), false);

  assert.equal(hasRealPhoto(COMMONS_URL), true);
  assert.equal(hasRealPhoto(AI_STORAGE_URL), false);
  assert.equal(hasRealPhoto("/illustrations/falls.webp"), false);

  const aiPhoto = await photoOf({ image: AI_STORAGE_URL });
  assert.deepEqual(aiPhoto, {
    url: AI_STORAGE_URL,
    source: "",
    isAiIllustration: true,
  });

  const commonsPhoto = await photoOf({
    image: COMMONS_URL,
    photoCredit: {
      author: "Tester",
      license: "CC BY-SA 4.0",
      source: "https://commons.wikimedia.org/wiki/File:Example.jpg",
    },
  });
  assert.equal(commonsPhoto?.isAiIllustration, undefined);
  assert.equal(commonsPhoto?.author, "Tester");

  console.log("place-photos ok");
}

run();
