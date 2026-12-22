<img src="assets/icon.svg" width="64" height="64" alt="">

# Nails by Minh

**Live site: https://guitarmusashi616.github.io/minhs-nails/**

Design each fingernail, see the estimated cost and time, and book an appointment. Minh adds new designs from photos in the [studio](https://guitarmusashi616.github.io/minhs-nails/studio.html).

> The site is in test mode. Payments are simulated, and bookings are saved only in the visitor's own browser. Minh is not notified and visitors cannot see each other's bookings. See [Going live](#going-live).

## Run it

There is nothing to build or install.

```sh
npm start   # http://localhost:8080
npm test    # pricing and scheduling tests, needs Node 22+
```

GitHub Pages serves the `main` branch, so every push to `main` updates the site.

## Change prices and hours

Edit [`js/config.js`](js/config.js): base price, lengths, finishes, deposit, opening hours, closed dates and notice period. The price and minutes for each illustrated design are in `DESIGNS` in [`js/nails.js`](js/nails.js). **All current prices, times and hours are placeholders.**

## Add designs from photos

1. Open `studio.html` and choose a photo of a finished set (JPG or PNG; HEIC works only in browsers that can open it).
2. Tap up to five nails and fit each marker just inside the polish, with no skin showing.
3. Add the name, theme, price and time, then save the draft. Drafts stay on that device.
4. Enter a GitHub access token and publish. The photo joins the gallery, and each marked nail becomes a design customers can put on any finger and recolor.

To make the token: GitHub > Settings > Developer settings > Fine-grained tokens. Allow only this repository, with **Contents: Read and write**. Treat it like a password. The site never stores it.

The nine starting sets are illustrated samples, tagged "Sample idea". Remove them in the studio once real photos are up.

## Going live

GitHub Pages only serves files, so real bookings and payments need a small server, such as a Cloudflare Worker or Supabase function.

**Bookings:** reimplement `listBusy`, `hold`, `confirm`, `cancel` and `listBookings` in [`js/services/bookings.js`](js/services/bookings.js) against that server. It must reject overlapping times itself, and `listBookings` contains customer details, so it needs a login.

**Stripe or Square:** in [`js/services/payments.js`](js/services/payments.js), add a provider with `mount`, `pay` and `unmount`, then set `paymentProvider` in `js/config.js`.

| | Browser: `mount` / `pay` | Server |
|---|---|---|
| Stripe | Show the Payment Element, then confirm the payment | Create a PaymentIntent |
| Square | Attach the Web Payments card form, then tokenize | Create the payment from the token |

Keep secret keys on the server. Calculate the deposit there too, and confirm the booking only after the server has verified the payment, because anything sent by the browser can be changed. Then remove the test-mode wording in `index.html` and `js/app.js`.
