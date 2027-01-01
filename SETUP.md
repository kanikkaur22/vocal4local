# Turning on logins and the shared database

You do this once. It takes five steps.

## 1. Create a free Supabase project
Go to https://supabase.com, sign up, and create a new project. Pick the region closest to you. Supabase asks for a database password: save it in your password manager. The website never needs it.

## 2. Create the tables
In your project, open **SQL Editor** and start a new query. Copy everything in `database/setup.sql`, paste it in, and press **Run**. Run it only once.

Then do the same with `database/2-review.sql`, which adds the review step for new shops. Last, do `database/3-workflow.sql`, which adds the project steps: request, team review, match, complete, feedback.

## 3. Decide about confirmation emails
Supabase's built-in email only reaches people on your own Supabase team, and only 2 emails an hour. Until you connect an email service, new users would never get their confirmation link.

- **For testing:** open **Authentication**, then the sign-in providers page, then **Email**, and turn off email confirmation. People can then sign up straight away, but nobody checks that the email is really theirs.
- **Before a real launch:** connect an email service and turn confirmation back on. "Forgot your password?" also needs this.
  1. **Authentication > URL Configuration:** set the Site URL to `https://kanikkaur22.github.io/vocal4local/login.html` and add the same address under Redirect URLs.
  2. **Authentication > Emails > SMTP Settings:** turn on custom SMTP. For Gmail, use host `smtp.gmail.com`, port `465`, the full Gmail address as the username, and a Google app password (not the normal password). Never put that password in these files.
  3. Test a password reset, then turn **Confirm email** back on.

## 4. Connect the website
Press **Connect** at the top of your project. Copy these two values into `config.js`, between the quotes, and save:

- Project URL, like `https://something.supabase.co`
- **Publishable** key, starting with `sb_publishable_`

The publishable key is meant to be seen by browsers. Never put the **secret** key (`sb_secret_`) in this folder.

Refresh the site. The "Early preview" bar and the sample shops disappear, and **Log in** appears at the top.

## 5. Make yourself a reviewer
New shops stay hidden until a reviewer approves them. Create your own account on the site first, then run this in the SQL Editor with your email in place of the example:

```sql
insert into public.admins select id from auth.users where email = 'you@example.com';
```

Refresh the site and **Review** appears at the top. The site doesn't email you about new shops, so check it often. Reviewers can see each owner's email and proof, so only add people you trust.

## Good to know
- Things you added while testing the preview stay in your browser and don't move to the database.
- Free projects are paused after a week with no activity. Open the Supabase dashboard to start yours again.
- You can remove a bad comment or a fake shop in Supabase under **Table Editor**.

## Who can see what
| | Everyone | Only the people involved |
|---|---|---|
| Shop pages, posts, offers, requests, comments | Yes | |
| How many people offered to help | Yes | |
| Who offered, their skills, note and the reply | | That person and that owner |
| A student's school and year | | That student |
| Shops waiting for review, and the owner's proof | | That owner and reviewers |
| Hours log | | That student |
| Customer check-ins and offer notes | | That owner |

As the Supabase project's owner, you can see everything in the database except people's passwords.
