# Wedding invitation

The public invitation at `/` and guest links at `/?token=...` can be viewed
with or without an admin login. Admin login is required to edit wedding details
and manage guests. The wedding must have its website status set to `published`.

Admins can manage photos at `/admin/gallery`: upload JPG, PNG, or WebP photos,
add captions, set display order (lower numbers first), and adjust horizontal and
vertical framing. The public Program & Gallery section includes the event
timeline and a responsive photo grid with a full-screen viewer. Keyboard arrows,
swipes, and the viewer controls browse photos; Escape closes the viewer.

Gallery photos and small previews are stored in their own MongoDB collection.
Uploads are resized in the browser; each full photo is limited to 512 KB and its
preview to 48 KB. Public gallery responses contain metadata only, with images
loaded separately. All photo changes require an authenticated admin.
Deploy both the frontend and backend updates to enable the gallery API.

## Vercel deployment

Deploy `frontend` as the Next.js project and `backend` as the Express project.
The frontend production build defaults to these public deployment URLs:

```env
NEXT_PUBLIC_API_URL=https://wedding-invitation-delta-self.vercel.app/api
NEXT_PUBLIC_APP_URL=https://wedding-invitation-dto2.vercel.app
```

To override these URLs, set the variables in the **frontend** Vercel project's
**Settings > Environment Variables**, then redeploy the frontend. Include `/api`
in the API URL. Production overrides must point to the hosted deployments;
`localhost` only works during local development.

Local development can keep `NEXT_PUBLIC_API_URL=http://localhost:5000/api` in
`frontend/.env.local`. Local environment files are ignored by Git and are not
uploaded when Vercel deploys from the repository.

The backend needs `MONGO_URI` and `JWT_SECRET` in its own Vercel environment.
To check the public data connection, open
`https://wedding-invitation-delta-self.vercel.app/api/wedding`; it should return
JSON containing `success: true` and the published wedding data without asking
for an admin login.
