# DeltaWave Media Hub

A responsive static website for DeltaWave Media Hub.

## Pages
- Home: `index.html`
- About: `about.html`
- Services: `services.html`
- Gallery: `gallery.html`
- News & Updates: `news.html`
- Contact: `contact.html`

## Deploy on Netlify
1. Sign in to Netlify and choose **Add new site → Import an existing project**.
2. Choose GitHub and select `promiseweyinmi18-art/deltawave-media-hub`.
3. Choose branch `main`.
4. Leave the build command empty and set the publish directory to `.` (a single dot).
5. Deploy the site.

## News editor
The editor interface is at `/admin/` and uses Decap CMS with Netlify Identity and Git Gateway. After deployment:
1. In Netlify, open **Site configuration → Identity** (or **Integrations / Identity**, depending on the current dashboard) and enable Identity.
2. Under Identity registration, set registration to **Invite only**.
3. Enable **Git Gateway** in Identity services.
4. Invite the site owner by email from Identity.
5. Update `admin/config.yml` by replacing the example Netlify URL with the real deployed site URL, then commit the change to GitHub.
6. Visit `https://YOUR-SITE.netlify.app/admin/` and sign in using the invitation.

The CMS is included in the repository, but its Netlify Identity/Git Gateway connection must be enabled after the first deployment before the owner can publish posts. News entries are stored in `content/posts.json`.

## Contact
WhatsApp: 08142578764 / 09137603197  
Email: okorighoanointing@gmail.com
