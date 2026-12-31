# Design: media sources for our science videos

**Status: Built. The full iNaturalist build and the two sources that need a key have not been run yet.**

Our app makes short science videos from real photos and footage. We want to earn money from these videos, so every photo and clip must have a license that allows this. Our old source, Pexels, is no longer available. The app now searches five other sources through one shared base. The base checks every license and saves search results.

## Words used on this page

- **Source:** a website that gives us photos or video.
- **License:** the rules that the owner of a photo or clip sets for its use.
- **Key:** a password that a source gives to our app.
- **Photo record:** one row of text about a photo, for example its species, size and license.

## The sources

- **iNaturalist:** photos of animals and plants with confirmed species names.
- **Wikimedia Commons:** science videos and photos.
- **NASA:** videos and photos about space and Earth.
- **Pixabay:** general videos and photos. It needs a free key.
- **Coverr:** general videos. It needs a free key.

The app skips Pixabay and Coverr until we add their keys.

## What the shared base does

1. **It checks licenses.** It keeps only media that we may edit and use to earn money. It rejects a license that it does not understand.
2. **It uses saved results first.** A saved result is used for 7 days. Then the app searches the source again. Pixabay and Coverr have shorter times because of their own rules.
3. **It handles failures.** It tries a failed search again. If the source is still down, it uses the older saved result when that result still works.
4. **It removes small media** that would look bad in a video.

## iNaturalist photo records

iNaturalist has about 490 million photo records. The full data is too large for our computer, and most of these photos do not allow commercial use.

- One command builds a local copy with only the records we can use. It downloads about 35 GB. We expect the copy to be smaller than 1 GB.
- The app searches the local copy first. If the copy is missing or has no match, the app asks iNaturalist's online service.
- When a video starts, the app reports if iNaturalist has new data. It never starts the large download.

Not part of this design: videos made by AI, and paid sources.

## Open questions

- **Coverr watermark.** Coverr may put its logo on clips for free keys. We suggest checking one clip before we publish a video with Coverr footage.
- **Photo quality.** iNaturalist does not say which photos look good. We suggest checking the photos during the human review.
- **NASA media from other owners.** The app removes items that name another owner, but it can miss some. We suggest checking the source page during the human review.
