<img src="assets/icon.svg" width="64" height="64" alt="">

# Nails by Minh

**Live site: https://guitarmusashi616.github.io/minhs-nails/**

The home page is a directory of three sites that share one calendar, checkout and set of policies:

| Site | For | Page | Look |
|---|---|---|---|
| [Kids](https://guitarmusashi616.github.io/minhs-nails/kids/) | Children, with a grown-up booking | `kids/`, `js/kids.js`, `css/kids.css` | Bright and playful, four short steps |
| [The Original](https://guitarmusashi616.github.io/minhs-nails/original/) | Everyone | `original/`, `js/app.js`, `css/style.css` | The full designer |
| [The Atelier](https://guitarmusashi616.github.io/minhs-nails/atelier/) | Older adults | `atelier/`, `js/app.js`, `css/atelier.css` | Elegant, larger text, a curated collection |

Design each fingernail with a realistic preview, pick a time, and book. Price and duration appear only at checkout. Minh adds new designs from photos in the [studio](https://guitarmusashi616.github.io/minhs-nails/studio.html).

> The site is in test mode. Payments are simulated, and bookings are saved only in the visitor's own browser. Minh is not notified and visitors cannot see each other's bookings. See [Going live](#going-live).

## Run it

There is nothing to build or install.

```sh
npm start   # http://localhost:8080
npm test    # pricing and scheduling tests, needs Node 22+
```

GitHub Pages serves the `main` branch, so every push to `main` updates the site.

## Change prices and hours

Edit [`js/config.js`](js/config.js): base price, lengths, finishes, deposit, opening hours, closed dates and notice period. The price and minutes for each built-in design are in `DESIGNS` in [`js/nails.js`](js/nails.js). `kidsBase` is the kids price. **All current prices, times and hours are placeholders.**

## Change the policies

The wording is in [`js/policies.js`](js/policies.js) and appears on every site and at checkout. The numbers come from `js/config.js`: `depositRate`, `noticeHours`, `bookAheadDays`, `cancelHours` and `lateMinutes`. **The policies are a starting draft for Minh to approve.** Set `contact` to the phone or email customers should use to cancel; until then the policies do not say how.

The starting sets for Kids and The Atelier are in [`js/collections.js`](js/collections.js). Photos published from the studio appear on The Original and The Atelier.

## Add designs from photos

1. Open `studio.html` and choose a photo of a finished set (JPG or PNG; HEIC works only in browsers that can open it).
2. Tap up to five nails and fit each marker just inside the polish, with no skin showing.
3. Add the name, theme, price and time, then save the draft. Drafts stay on that device.
4. Enter a GitHub access token and publish. The photo joins the gallery, and each marked nail becomes a design customers can put on any finger and recolor.

To make the token: GitHub > Settings > Developer settings > Fine-grained tokens. Allow only this repository, with **Contents: Read and write**. Treat it like a password. The site never stores it.

The nine starting sets are computer-rendered samples, not photos of Minh's work, tagged "Sample idea". Remove them in the studio once real photos are up.

## How the nails are drawn

[`js/render.js`](js/render.js) shades every nail pixel by pixel: curvature, a softbox reflection for gel, satin falloff for matte, separate flakes for glitter, and banded reflections for chrome. The hand is a softly shaded illustration, so the nails stand out.

These openly licensed photos were studied as lighting and material references. None of them is included in the site.

- [Matte](https://commons.wikimedia.org/wiki/File:Matte_nail_polish.jpg), [chrome](https://commons.wikimedia.org/wiki/File:Ozotic_nail_polish.jpg), [glitter](https://commons.wikimedia.org/wiki/File:Glitter_nail_polish.jpg) and [stamped](https://www.flickr.com/photos/52215361@N02/5959834514) polish by Lelê Breveglieri, CC BY
- [Flames](https://www.flickr.com/photos/9333675@N05/10637448944) by steve66oh, CC BY
- [Glossy gel](https://commons.wikimedia.org/wiki/File:Biab_nagels.jpg), [painted flowers](https://commons.wikimedia.org/wiki/File:Polished_purple_nails_with_nail_art_on.jpg) and [French with glitter](https://commons.wikimedia.org/wiki/File:French_Manicure_with_Glitter_nail_art_on_ring_finger.jpg), Wikimedia Commons, CC BY-SA 4.0

## Going live

GitHub Pages only serves files, so real bookings and payments need a small server, such as a Cloudflare Worker or Supabase function.

**Bookings:** reimplement `listBusy`, `hold`, `confirm`, `cancel` and `listBookings` in [`js/services/bookings.js`](js/services/bookings.js) against that server. It must reject overlapping times itself, and `listBookings` contains customer details, so it needs a login.

**Stripe or Square:** in [`js/services/payments.js`](js/services/payments.js), add a provider with `mount`, `pay` and `unmount`, then set `paymentProvider` in `js/config.js`.

| | Browser: `mount` / `pay` | Server |
|---|---|---|
| Stripe | Show the Payment Element, then confirm the payment | Create a PaymentIntent |
| Square | Attach the Web Payments card form, then tokenize | Create the payment from the token |

Keep secret keys on the server. Calculate the deposit there too, and confirm the booking only after the server has verified the payment, because anything sent by the browser can be changed. Then remove the test-mode wording in the four `index.html` pages and `js/checkout.js`.
