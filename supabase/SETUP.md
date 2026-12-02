# Enquiries, applications and the admin panel

How it works: the website's forms send to a small Vercel function (`api/submit.js`). It saves each
submission in Supabase, stores CVs privately, and emails a branded notification to
mediterramf@gmail.com through Resend. You manage everything at **mediterramf.com/admin**.

## One-time setup

1. **Supabase → SQL Editor**: run, in order,
   `1-enquiries.sql`, `3-website-inserts.sql`, and (once you can log in to the admin panel)
   `2-lock-down-images.sql`.
2. **Supabase → Authentication → Users → Add user**: `mediterramf@gmail.com`, a password,
   tick **Auto Confirm User**. Under **URL Configuration** set Site URL to `https://mediterramf.com`
   and add `https://mediterramf.com/admin` to Redirect URLs.
3. **Resend**: create an API key (account registered to mediterramf@gmail.com).
4. **Vercel → Project → Settings → Environment Variables**: `RESEND_API_KEY` = the key, for
   Production and Preview. Redeploy after adding or changing it.

Emails come from `website@mediterramf.com` once the domain shows **Verified** in Resend. Until then
the function automatically uses Resend's test sender, which only delivers to the address the Resend
account is registered with.

Optional Vercel variables: `MAIL_TO` (another recipient), `MAIL_FROM` (another sender).

## If something doesn't arrive

- Vercel → Project → **Logs** shows each form submission and any error from Resend or Supabase.
- Nothing in the admin panel but the email arrived: run `3-website-inserts.sql`.
- No email: check `RESEND_API_KEY` in Vercel, then redeploy. Check Gmail's Spam folder.

## Privacy

Visitors can add submissions but never read them; only admin logins can. CVs sit in a private
bucket and open through short-lived links in the admin panel. Add a privacy policy page that
explains this before launch.
