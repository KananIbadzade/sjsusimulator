# Live players: the server

Everybody who opens the site shares one campus. This folder holds the server for that: a Cloudflare Worker with one Durable Object, the room. A Durable Object is a small program that exists once and holds all connections.

- The page connects to `/live` on the site's own address. `functions/live.js` (a Pages Function) checks where the visitor comes from and passes the connection to the room.
- The room collects who moved and sends each visitor the people within 300 m, 5 times a second. The number of people online and the dots for the map go out every 3 seconds.
- It stores nothing. A name and a place live as long as the connection. No accounts, no cookies, no logs.
- Without the server the game goes on alone.

`src/live_format.js` describes the messages. `src/live.js` is the page's side. 

## Names

`src/names.js` decides. Without a name a visitor is "User 1", "User 2" and so on, the lowest free number. A name has 2 to 15 characters: letters, digits, space, `-`, `_` and `.`. The server compares it with the words in two open-source packages, [cuss](https://github.com/words/cuss) and [obscenity](https://github.com/jo3-l/obscenity) (both MIT), and sees through l33t, spaces, repeated letters and look-alike letters. There is no list of bad words in this repository. A refused name is not shown to anybody.

If a real name is refused, add it to `src/normal_names.js`. No filter is perfect, and only English and Spanish are covered well.

## On your computer

You need Node 22.12 or newer. No Cloudflare account is needed.

```sh
cd server
npm ci
npm run dev      # the server, at localhost:8787
```

In another terminal, in the main folder, run `python3 tools/serve.py 5404` and open `http://localhost:5404/?live`. Without `?live` a page on your computer plays alone.

```sh
npm test         # names and room, without a server
npm run abuse    # tries wrong origins, floods, broken messages, a restart (about 1 minute)
npm run load     # 50, then 100 walking people, one minute each
```

Both start and stop their own server, so stop `npm run dev` first.

## Put it online

Only the owner of the Cloudflare account does this. Do step 1 before step 3.

1. Log in and send the room to Cloudflare:

   ```sh
   cd server
   npm ci
   npx wrangler login
   npm run deploy
   ```

   Wrangler says that the Worker has no address. That is right.

2. Connect the room to the site. In the Cloudflare dashboard open **Workers & Pages**, then the site's Pages project, then **Settings > Bindings > Add > Durable Object**. Variable name: `ROOM`. Namespace: the one with class `Room` of the Worker `sjsu-live`. Do this for **Production**, and again for **Preview** if previews should have a room.
3. Deploy the site again. A binding works only from the next deployment on. The `functions` folder must be in the root folder of the Pages project. A drag-and-drop upload in the dashboard does not include functions.
4. Check: open `https://<site>/live` in a browser. "This address is for live players only." means that the function works. Then open the site in two windows.

To turn it off, remove the `ROOM` binding and deploy the site again.

A new version of the server closes all connections for a moment. The pages come back by themselves. When the messages change, raise `VERSION` in `src/live_format.js` and deploy the server and the site together; pages that are still open then play alone until a reload.

## Limits

| What | Limit |
|---|---|
| People in the room | 100 |
| People that one visitor is told about | the nearest 40 within 300 m |
| Messages from one visitor | 10 a second, 512 characters each |
| New connections from one address | 60 a minute (a classroom can share one address) |
| A visitor who says nothing | dropped after 90 to 150 seconds |

Free plan (Cloudflare docs, December 2026): 100,000 requests a day, and 20 incoming messages count as one request. One person who walks for an hour near others costs about 900 requests. When the quota is used up, everybody plays alone until 00:00 UTC.
