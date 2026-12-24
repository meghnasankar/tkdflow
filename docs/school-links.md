# Links to a school's list of forms

`/school-forms.html` can put the whole list into a link ("Share this list") and show the same link as a QR code. Nothing is
uploaded: the list stands after the `#`, and browsers do not send that part of an address to a server. So there is also nothing to
delete later: a link that was sent works for as long as the page does, and it cannot be called back.

- `js/lib/school-link.js`: writes and reads the links. `js/lib/qr.js`: works out the codes; `js/lib/qr-picture.js`: draws them, also for the practice plan. `js/pages/school-planner.js`: the page.
- Tests: `tests/school-link.test.mjs`, `tests/qr.test.mjs`.

## The address

`https://tkdflow.com/school-forms.html#list=1.<letters>.<check>`

- `1` is the version of this way of writing.
- `<letters>` are bytes in base64url (`A–Z a–z 0–9 - _`, no `=`).
- `<check>` is a CRC-16 of the bytes (CCITT polynomial 0x1021, start value 0xFFFF) as four hexadecimal digits. It finds links that were
  cut or changed by accident. It does not prove who made a link. It also makes the link end in a letter or digit; some apps leave out a
  sign at the end of a link.

The bytes of version 1:

| Part | Bytes |
|---|---|
| Number of levels (1–30) | 1 |
| For each level: length of its name in UTF-8, then the name | 1 + up to 240 |
| Number of its forms (0–12) | 1 |
| For each form: the number of the lesson, | 1 |
| or 0, the length of the name in UTF-8 and the name | 2 + up to 240 |

The number of a lesson is its place in `LESSON_CODES`. **Never change the order of that list and never take a lesson out**: links in old
messages are read with it. New lessons are added at the end (a test fails until that is done). A page that is older than the link says
"made with a newer version" when it meets a number it does not know.

To change the way of writing: write version 2, add its reader to `READERS`, and keep `readV1`.

## What a link can do

Anyone can write any address, so everything in it counts as untrusted. It goes through the same checks as an imported file: known
lessons only, at most 30 levels with 12 forms, names cut at 60 characters, no control or direction characters, no name that shows nothing
(only zero-width signs or fillers). Names are shown as text, never as markup or links. Marks that are piled on a letter are cut off at the edge of their row. The page says above the list that
the names are the sender's words and that TKDflow has not checked them. The words cannot be filtered: the site never sees them.
Page title and preview picture never come from a list. Opening a link saves nothing and leaves the visitor's own list alone; only "Keep
this list in my browser" replaces it, and it asks first.

## Limits

- **Link: 1,900 characters.** A message on Discord holds up to 2,000 characters, link and words together
  ([Discord](https://docs.discord.com/developers/resources/message.md)). An older article on Internet Explorer and Windows
  ([Microsoft](https://learn.microsoft.com/en-us/archive/blogs/ieinternals/url-length-limits)) names 2,083 characters as the limit in many
  places; Windows 8.1 cuts an address there when it hands it to another program. The same article says that one Windows text field makes
  only about the first 512 characters of an address a link, so a program that uses it can cut a link that is allowed here. The check at
  the end finds that, and the page asks for the whole link. The limits of other chat apps and mail programs are not confirmed, so
  the page names none. A usual list of 10 levels needs about 270 characters.
- **QR code: version 20** (97 squares on each side, 666 characters), error correction level M. Above that the page shows a sentence
  instead of a code.

## The QR code

Written from ISO/IEC 18004:2006 ([text](https://law.resource.org/pub/us/cfr/ibr/inc/iec/iec.18004.2006.pdf)): byte mode, level M, versions
1–20, tables 9, 11, D.1 and E.1. The tests compare the error correction with the worked example in annex I and whole codes with those of
an encoder that has nothing to do with this one (`tests/helpers/qr-codes.json`), and read every code back with a small reader of their own.
