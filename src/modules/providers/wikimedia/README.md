# Wikimedia Commons

Science videos and photos that anyone can upload.

- **API key:** none. Set `WIKIMEDIA_CONTACT` to a website or email address to get the higher request limit.
- **Licenses used:** CC0, public domain and CC BY. Each file has its own license.
- **Credit:** required for CC BY
- **Returns:** video and images

## Setup

The provider calls the MediaWiki search API with `filetype:video` or `filetype:bitmap` and reads up to 50 results.

| Candidate field | Wikimedia field |
|---|---|
| `url` (video) | The smallest copy in `derivatives` with a shorter edge of at least 1080 pixels, or the largest file |
| `url` (image) | `thumburl`, at most 1920 pixels wide |
| `licenseId` | `extmetadata.LicenseShortName` |
| `attribution` | Title, `Artist`, license and `LicenseUrl` |

## Special cases

- **Request limit:** Wikimedia allows 10 requests per minute from an unidentified client, and 200 when the `User-Agent` contains contact information. The provider sends `WIKIMEDIA_CONTACT` there. Without it, searches still work, but they wait each time the limit is reached. Rules: https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits
- **Busy search:** when the search is overloaded, Wikimedia returns status 200 with an error in the body. The provider retries it. Without this check, the error looks like an empty result.
- **Restrictions:** a file with a value in `Restrictions`, such as a trademark, is not used.
- Videos are usually WebM. ffmpeg reads them.

API documentation: https://commons.wikimedia.org/w/api.php
