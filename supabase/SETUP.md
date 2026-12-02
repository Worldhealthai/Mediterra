# Setting up enquiries, applications and the admin panel

About 15 minutes. Do the steps in order. Everything happens in the **Mediterra** Supabase project
(the one whose address starts `rwpapbwtcmgdptiwmicr`), so check the project name at the top of the
Supabase dashboard before you start.

Until step 5 is done, the website's forms keep working by opening the visitor's email app, so no
enquiry is lost while you set this up.

---

## 1. Create the tables

1. Supabase → **SQL Editor** → **New query**.
2. Open `supabase/1-enquiries.sql` from this repository, copy all of it, paste it in, press **Run**.
3. You should see `Step 1 done`.

This creates the enquiries and applications tables, a private store for CVs, and makes
`mediterramf@gmail.com` the admin.

## 2. Create your admin login

1. Supabase → **Authentication** → **Users** → **Add user** → **Create new user**.
2. Email: `mediterramf@gmail.com`. Choose a strong password. Tick **Auto Confirm User**. Create.
3. Supabase → **Authentication** → **URL Configuration**:
   - **Site URL**: `https://mediterramf.com`
   - **Redirect URLs**: add `https://mediterramf.com/admin` (used by "Forgot password?").

## 3. Get a Resend key (sends the emails)

1. Go to **resend.com** and sign up **with mediterramf@gmail.com**. Using this same address means
   Resend can deliver to it straight away, with no domain or DNS changes.
2. Resend → **API Keys** → **Create API Key**. Name it `Mediterra website`, permission
   **Sending access**. Copy the key (it starts with `re_`). You only see it once.

## 4. Give the key to Supabase

1. Supabase → **Edge Functions** → **Secrets** (also under Project Settings → Edge Functions).
2. **Add new secret**: name `RESEND_API_KEY`, value: the key you copied. Save.

Never paste this key into the website code or into a chat.

## 5. Deploy the email function

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name it exactly `submit`.
3. Replace the example code with everything in `supabase/functions/submit/index.ts`. Press **Deploy**.
4. Leave **Verify JWT** switched on.

## 6. Test it

1. On the live site, send the partnership form with your own details.
2. You should see "Thank you." on the page, and within a minute a branded email at
   mediterramf@gmail.com. The first one may land in **Spam**: open it and choose **Not spam**.
3. Pressing **Reply** in Gmail answers the person who filled in the form.
4. Try the careers form with a small PDF: the CV arrives attached to the email.

If the page opens your email app instead of showing "Thank you.", the function isn't reachable yet:
check that it is named `submit` and deployed in the right project.

## 7. Use the admin panel

Go to **mediterramf.com/admin** and sign in with the email and password from step 2.

- **Enquiries** and **Applications**: everything that has been sent, newest first. Search, filter by
  status (new, replied, archived), add private notes, reply by email, download CVs, delete, and
  export to a spreadsheet (CSV).
- **Images**: replace the hero, logo, careers photo and the six photo-essay photos, and edit the
  photo-essay captions.

## 8. Lock down image changes (after step 7 works)

Back in **SQL Editor**, run `supabase/2-lock-down-images.sql`. Until now anyone who knew the site's
public key could change your images. After this, only your admin login can.

---

## Optional, later: send from your own address

Emails arrive from `onboarding@resend.dev`. To send from something like `website@mediterramf.com`,
add the domain in Resend → **Domains** and enter the records it shows at GoDaddy. Resend only adds
records on a `send.` subdomain plus a TXT record, so your existing email (MX) keeps working. Then add a
Supabase secret `MAIL_FROM` = `Mediterra Website <website@mediterramf.com>`.

To send notifications to a different address, add a secret `MAIL_TO`.

## What gets stored, and privacy

- Enquiries and applications are stored in your Supabase database. Visitors cannot read them; only
  admin logins can.
- CVs are in a private bucket and only open through short-lived download links in the admin panel.
- Before launch, add a privacy policy page that explains this and how long you keep CVs.
