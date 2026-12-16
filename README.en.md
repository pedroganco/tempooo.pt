# tempooo

[Português](README.md)

Enter your date of birth and see your life as dots: months, weeks or days. Mark the moments that matter, add photos, and get a book, images to share and a video of your face changing over the years. The interface is in Portuguese.

Everything happens in the browser. Dates, text and photos are stored on the device (IndexedDB) and are never sent anywhere. There are no accounts and no server holding data. Clearing the browser's data deletes it all, and some browsers, Safari among them, may delete it on their own after a while without visits.

This is a proof of concept, tested mostly in Chrome.

## Running it

You need Node 22 or later.

```bash
npm install
npm run dev     # http://127.0.0.1:3070
```

`/?exemplo` opens the life of an invented person.

The first `npm run dev` or `npm run build` downloads the model that finds faces in photos (3.6 MB) and prepares the libraries in `public/terceiros/`. See `scripts/terceiros.mjs`.

For production: `npm run build && npm start`. Sharing files and recording the video only work over HTTPS or on `localhost`.

## Publishing your own version

Replace the name and the contents of `marca/`, and set the address written on images and videos:

```bash
NEXT_PUBLIC_ENDERECO=example.com npm run build
```

Also replace the texts in `legal/`, the links in `src/lib/legais.ts`, the company details in the footer (`src/motor/marcacao.ts`) and the address in `src/app/layout.tsx`: the current ones belong to whoever runs tempooo.pt. There is a `Dockerfile` that listens on port 3000.

## Licence

The code is under the [MIT licence](LICENSE). The name, logo and mascot are not: see [marca/LICENSE.md](marca/LICENSE.md) (in Portuguese; in short, use them to run the project locally or to contribute, and replace them if you publish your own version). Third-party libraries, the typeface and other third-party material keep their own licences: see [TERCEIROS.md](TERCEIROS.md).

Built by [Pedro Ganço](https://www.instagram.com/pedroganco.ai).
