# FolioCrate frontend

React, TypeScript, and Vite document workspace using the existing Spring Boot session APIs.

## Run locally

From `frontend/`:

```sh
npm install
npm run dev
```

Vite proxies `/api` to `http://localhost:8080`. Start the existing backend and PostgreSQL separately. The proxy configuration and backend are unchanged.

```sh
npm run build
npm test
```

The tests use Node's built-in test runner and the project's existing TypeScript compiler. No new dependencies were added.

## Interface and behavior

- Forest-green header, cream workspace, white document cards, and matching login/registration pages.
- Six latest matching documents, sorted by upload date, with filename, size, and type icon.
- User-wide total count, summed storage, and rolling seven-day upload count from document API data. Search does not change summary totals.
- Case-insensitive filename search, skeletons, empty states, retry actions, and success/error feedback.
- File picker and drag/drop support for one PDF, DOC, DOCX, PNG, or JPEG at a time, up to 10 MB. Uploads display an indeterminate busy state, not simulated percentage progress.
- Successful uploads and deletions update the document collection, recent cards, summary, and selection immediately using the API response.
- Download and permanent deletion actions in both the list and details view; deletion uses browser confirmation.
- Email-based account disclosure with Logout, outside-click dismissal, Escape dismissal, and keyboard focus handling.
- Password visibility toggles, existing registration validation, password confirmation, and registration success feedback.

## Details and preview lifecycle

The initial selection is empty. The desktop content uses the full width until a document is selected; an animated side column then opens. Small screens use a native modal dialog, including native focus trapping and Escape behavior. Closing clears selection and restores focus. Searching a selected file out of the result set clears its selection. A completed deletion clears selection only if that same document is still selected.

Only selected PDFs and PNG/JPEG images fetch binary contents. `getDocumentBlob` calls the existing `/api/documents/{id}/download` endpoint with cookie credentials and an AbortSignal. An object URL renders an image or browser PDF object. Changing selection, retrying, closing, or unmounting cancels the request and revokes its object URL. Late responses are ignored after cancellation. Word and unknown types show metadata, an icon, and a download action without fetching a preview. Preview request/image failures show a retry state. Browsers without PDF support have a download fallback.

Downloads reuse the same API helper and create a separate short-lived download URL. Cookie credentials, CSRF retrieval and headers, existing endpoints, and server-side ownership enforcement are preserved. No authentication tokens are stored in localStorage. No fixture data ships in the application.

## Structure and changed files

Existing API helpers remain separate from presentation. Dashboard state stays in `DashboardPage`; extracted components handle cards, the table, account controls, and previews. Authentication forms share layout and password-field components. The existing empty `FileCard.tsx` placeholder is now implemented.

Modified:

- `index.html` - application title, description, and theme metadata.
- `public/favicon.svg` - FolioCrate favicon.
- `package.json` - dependency-free test command.
- `src/App.tsx` - styled session loading/error states; existing session recovery and authentication navigation retained.
- `src/api/fileApi.ts` - reusable abortable binary fetch and improved upload errors; existing operations retained.
- `src/index.css` - shared visual styles and responsive layouts.
- `src/pages/DashboardPage.tsx` - dashboard and document interactions.
- `src/pages/LoginPage.tsx` - matching sign-in screen.
- `src/pages/RegisterPage.tsx` - matching registration and success screens.
- `src/components/FileCard.tsx` - reusable selectable document card.

Created:

- `src/components/AccountMenu.tsx`
- `src/components/AuthLayout.tsx`
- `src/components/DocumentDetails.tsx`
- `src/components/DocumentTable.tsx`
- `src/components/FileIcon.tsx`
- `src/components/Icon.tsx`
- `src/components/PasswordField.tsx`
- `src/utils/documents.ts`
- `tests/api.test.mjs`
- `tests/documents.test.mjs`

This README was also updated.

## Verification and limits

- TypeScript/Vite production build passed.
- Eight automated tests passed: cookie/CSRF contracts, authenticated download and abort forwarding, error propagation, session recovery, summary boundaries, search ordering, upload limits, and preview type restrictions.
- Chrome visual checks covered login/registration and an isolated temporary fixture dashboard: full-width default layout, selection and desktop expansion, long filenames, no-results selection clearing, compact layout, Word fallback, and failed-preview modal. The fixture page was removed after testing. These checks did not write to the backend.
- The running backend returned HTTP 401 for an unauthenticated `/api/auth/me` request; the real application displayed its login screen.
- Real authenticated registration/login, session refresh, uploads, downloads, deletion, ownership enforcement, and successful server logout were not verified end to end. Automated API tests mock fetch and do not establish backend correctness.
- Inline PDF rendering depends on browser PDF support. Reliable Word rendering would require conversion or an additional renderer; the requested download fallback is implemented. No backend changes are required for the implemented features.

## Manual checklist with the running backend

1. Register an account; test mismatched/short passwords and duplicate email feedback. Confirm success and navigate to sign-in.
2. Sign in, test invalid credentials, then refresh and confirm session persistence.
3. Confirm an empty account has zero summary values and no reserved details column.
4. Upload PDF, DOC/DOCX, PNG, and JPEG files using the picker and drag/drop. Check success, failure, unsupported types, empty files, and files over 10 MB. Confirm counts, sizes, and dates update.
5. Search with mixed case, clear the query, and test no matches. Confirm the newest six cards and selection clearing when a selected file no longer matches.
6. Select a PDF/image, rapidly change selections, retry a failed preview, and close the panel. Confirm no stale preview appears; inspect download requests and Blob URL cleanup if needed. Check Word download fallback.
7. Download from the table and panel. Cancel deletion, then delete a disposable file and confirm all views update. Confirm errors preserve the file. Switch selection during a pending deletion.
8. Check the account dropdown with keyboard, Escape, outside click, and failed logout. Successfully log out, then refresh and confirm the server session is invalidated.
9. Check a second user's account cannot access another user's document URLs. Test narrow/mobile widths, visible focus, dialog focus trapping, Escape, and long filenames.
