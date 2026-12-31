# Coverr

General stock videos. There are no photos.

- **API key:** `COVERR_API_KEY`. It is free. Create an application at https://coverr.co/developers.
- **License:** Coverr License. It allows commercial use, including YouTube videos.
- **Credit:** with a free key, one "Videos by Coverr (coverr.co)" line in the video description. Every clip has the same credit text, so the description shows it once.
- **Returns:** video
- **Status:** tested with example responses only. It has not been tested with a real key.

## Rules from Coverr

- A free key can send 50 requests per hour.
- Download URLs are valid for at least 24 hours. Results are used for at most 12 hours, so a saved URL does not expire before the download.
- Do not register clips with YouTube Content ID.

## Data

The provider asks for free videos that were not made with AI.

| Candidate field | Coverr field |
|---|---|
| `url` | `urls.mp4` |
| `width`, `height` | `max_width`, `max_height` |
| `description` | `title` and `description` |

## Check with the first real key

Coverr's documentation says that "original renditions" have a watermark when the key has no premium access. It does not say if `urls.mp4` is an original rendition. Download one clip and look for a watermark before you use this provider in a published video.

API documentation: https://api.coverr.co/docs/
