// Payment providers all implement the same three methods, so the booking flow never changes:
//
//   mount(container)                    draw the payment form
//   pay({ amountCents, currency, bookingId, email })
//                                       -> { ok: true, reference } or { ok: false, message }
//   unmount()                           clean up
//
// To add Stripe or Square: write a provider here, add it to `providers`, and set
// `paymentProvider` in js/config.js. The README explains the small server piece both need.
import { config } from '../config.js';

const dummy = {
  mount(container) {
    this.el = container;
    container.innerHTML = `
      <fieldset class="testpay">
        <legend>Test payment</legend>
        <p>No card needed. Choose what the pretend bank should say.</p>
        <label><input type="radio" name="testcard" value="ok" checked> Approve the deposit</label>
        <label><input type="radio" name="testcard" value="declined"> Decline the card</label>
        <label><input type="radio" name="testcard" value="network"> Fail to connect</label>
      </fieldset>`;
  },
  async pay({ amountCents }) {
    const outcome = this.el.querySelector('input[name=testcard]:checked').value;
    await new Promise((r) => setTimeout(r, 700));
    if (!Number.isInteger(amountCents) || amountCents <= 0) return { ok: false, message: 'The deposit amount is not valid.' };
    if (outcome === 'declined') return { ok: false, message: 'The card was declined. Choose another option and try again.' };
    if (outcome === 'network') throw new Error('We could not reach the payment service. Nothing was charged.');
    return { ok: true, reference: `TEST-${Date.now().toString(36).toUpperCase()}` };
  },
  unmount() { this.el?.replaceChildren(); },
};

const providers = { dummy };
export const payments = providers[config.paymentProvider];
if (!payments) throw new Error(`Unknown payment provider "${config.paymentProvider}"`);
