# Pixabay

General stock videos and photos.

- **API key:** `PIXABAY_API_KEY`. It is free. Log in and open https://pixabay.com/api/docs/ to see it.
- **License:** Pixabay Content License. It allows commercial use. Selling the unchanged files is not allowed.
- **Credit:** not required. The app adds it anyway.
- **Returns:** video and images
- **Status:** tested with example responses only. It has not been tested with a real key.

## Rules from Pixabay

- Search results must be saved for 24 hours, and image URLs expire after 24 hours. Results are therefore used for exactly 24 hours, whatever the config says.
- The limit is 100 requests per 60 seconds. Requests are at least 700 ms apart.
- Files must be downloaded, not linked. `render-video` downloads them.
- Bulk downloads are not allowed.

## Data

| Candidate field | Pixabay field |
|---|---|
| `url` (video) | The smallest of `large`, `medium`, `small` and `tiny` with a shorter edge of at least 1080 pixels, or the largest |
| `url` (image) | `fullHDURL` if the account has full API access, otherwise `largeImageURL` (at most 1280 pixels) |
| `width`, `height` (image) | `imageWidth` and `imageHeight`, scaled to the size of the file in `url` |
| `description` | `tags`. Pixabay has no titles. |

A wide photo in `largeImageURL` can have a shorter edge below the default `minShortSide` of 720 pixels. Such photos are not used.
