# Live players: the server

Everybody who opens the site shares one campus. This folder holds the server for that: a Cloudflare Worker with one Durable Object, the room. A Durable Object is a small program that exists once and holds all connections.

- The page connects to `/live` on the site's own address. `functions/live.js` (a Pages Function) checks where the visitor comes from and passes the connection to the room.
- The room collects who moved and sends each visitor the people within 300 m, 5 times a second. The number of people online and the dots for the map go out every 3 seconds.
- It stores nothing. A name and a place live as long as the connection. A chat message goes out to everybody at once and is forgotten. No accounts, no cookies, no logs.
- Without the server the game goes on alone.

`src/live_format.js` describes the messages. `src/live.js` is the page's side. 

## Names

`src/names.js` decides. Without a name a visitor is "User 1", "User 2" and so on, the lowest free number. A name has 2 to 15 characters: letters, digits, space, `-`, `_` and `.`. The server compares it with the words in two open-source packages, [cuss](https://github.com/words/cuss) and [obscenity](https://github.com/jo3-l/obscenity) (both MIT), and sees through l33t, spaces, repeated letters and look-alike letters. There is no list of bad words in this repository. A refused name is not shown to anybody.

If a real name is refused, add it to `src/normal_names.js`. No filter is perfect, and only English and Spanish are covered well.

## Chat

`src/talk.js` decides when somebody may say something, `src/sentences.js` what. Everybody on the campus gets a message; the page also shows it over the head of people within 30 m.

- 200 characters. 3 seconds between two messages. Each try that is too early adds 3 seconds, up to 15. After 30 calm seconds it is 3 again. The room takes 4 messages a second from all together.
- No repeat of the last message, no links, e-mail addresses or phone numbers.
- The same word packages as for names, with rules for sentences. Three refused messages in 5 minutes mean 5 minutes without chat. A refused message goes to nobody.
- If a harmless word is refused, add it to `src/normal_words.js`. Nobody watches the chat, and no filter is perfect.

**Private talk.** `src/pairs.js`: a visitor asks somebody within 20 m. Without a yes in 20 seconds it is a no, and after a no the same person cannot ask again for 5 minutes. What the two say goes only to them, under the same rules. It ends when one of them ends it or leaves. The server does not store it, but it reads it for the word check: it is not encrypted between the two.

**The switch.** To turn the chat off, write `"CHAT": "off"` in `wrangler.jsonc` and run `npm run deploy`. Or, without a computer with this folder: Cloudflare dashboard > **Workers & Pages** > `sjsu-live` > **Settings** > **Variables and Secrets** > `CHAT` = `off` > **Deploy**. The next `npm run deploy` sets it to what stands in the file again. The pages come back by themselves after some seconds, without a chat; everything else goes on.

## On your computer

You need Node 22.12 or newer. No Cloudflare account is needed.

```sh
cd server
npm ci
npm run dev      # the server, at localhost:8787
```

In another terminal, in the main folder, run `python3 tools/serve.py 5404` and open `http://localhost:5404/?live`. Without `?live` a page on your computer plays alone.

```sh
npm test         # names, chat and room, without a server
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

A new version of the server closes all connections for a moment. The pages come back by themselves. When the messages change, raise `VERSION` in `src/live_format.js` and deploy the server and the site together: first `npm run deploy` here, then merge, so that the site builds. In the minutes between, and on pages that are still open, everybody plays alone until a reload.

## Limits

| What | Limit |
|---|---|
| People in the room | 100 |
| People that one visitor is told about | the nearest 40 within 300 m |
| Messages from one visitor | 10 a second, 512 characters each |
| Chat messages | one each 3 seconds, 200 characters, 4 a second for everybody together |
| Waves and other moves | one a second |
| New connections from one address | 60 a minute (a classroom can share one address) |
| A visitor who says nothing | dropped after 90 to 150 seconds |

Free plan (Cloudflare docs, December 2026): 100,000 requests a day, and 20 incoming messages count as one request. One person who walks for an hour near others costs about 900 requests. When the quota is used up, everybody plays alone until 00:00 UTC.
