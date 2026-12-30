# The Sundrowned Lands

Open **index.html** after extracting the project. The opening shelf contains Books 1–3. Readers can swipe between the panoramas, choose a cover, read a sample and change the type size or page color.

## Publish once

1. Use this project as the website at the root of your repository on the **main** branch. Include the hidden **.github/workflows/publish.yml** file. Keep any custom domain settings and your own repository files. When upgrading, back up the existing site and replace the old website files as a set so obsolete files do not remain online.
2. In the repository, choose **Settings → Pages → GitHub Actions** as your publishing source. Push your changes or run **Publish the author website** from Actions.
3. Open the deployed site and check the store links. Book 1 uses direct links. Books 2 and 3 start as preorders with Amazon searches. Update those listings as each book goes live.

## Add the next book

Copy its complete **Book-NN** folder into **releases** beside the existing books. Keep the numbering consecutive. Each folder contains three files.

- **book.json** holds the title, availability, store links, description and sample.
- **cover.webp** appears on the shelf.
- **panorama.webp** appears at the top of the page.

In book.json set **status** to “available”, “preorder” or “forthcoming”. The last choice still shows the book. Keep unannounced books outside the repository. Use a full HTTPS link in **amazon** or leave it empty for a title search. **print** is optional. If you change Book 1’s direct links, update its fallback links in index.html too.

Push the new folder to **main**. The workflow builds the shelf and publishes the site automatically. A missing file or a skipped book number stops the build. Correct the folder and push again. You never need to edit books.js by hand.

## Optional local preview

No software installation is needed to open the supplied website. For local updates with Python 3.10 or newer, double-click **Watch-Releases.cmd** on Windows or run `python3 tools/build.py --watch` from this folder. Refresh index.html when the update message appears. Stop with Ctrl+C. Omit --watch to rebuild once.

The website uses local fonts and artwork. Reading preferences stay in the browser. To share a direct link, add #book-1, #sample-1 or #scene-1 to the site address and change the number to the desired book.
