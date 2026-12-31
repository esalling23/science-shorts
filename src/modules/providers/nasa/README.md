# NASA Image and Video Library

Videos and photos about space, Earth and NASA research.

- **API key:** none
- **License:** NASA media generally has no copyright in the United States. The app must not suggest that NASA supports the channel.
- **Credit:** NASA asks to be named as the source
- **Returns:** video and images

## Setup

1. The provider searches `https://images-api.nasa.gov/search`.
2. For each of the first 8 videos, it reads `collection.json` (the list of files) and `metadata.json` (size and duration).

| Candidate field | NASA field |
|---|---|
| `url` (video) | The `~large.mp4` file (1080p), or `~medium.mp4` (720p) |
| `url` (image) | The smallest file in `links` with a shorter edge of at least 1080 pixels, or the largest |
| `attribution` | `title`, `center`, and `photographer` or `secondary_creator` |

## Special cases

- **Media from other owners:** some items belong to someone else. An item is not used when its text contains words such as "copyright" or "courtesy". This check can miss items, so check the source page during the human review.
- **People and logos:** NASA asks for extra care with recognizable people and NASA logos in commercial work. The provider cannot detect them.
- **Finished programs:** many videos already have narration, titles or speakers. The app uses only the picture, and a shot starts at the beginning of the file.
- **Large files:** a long video can be several hundred megabytes.

Media guidelines: https://www.nasa.gov/nasa-brand-center/images-and-media/
