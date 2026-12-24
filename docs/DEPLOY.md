# Deploy

The same steps work on a VPS, a Raspberry Pi (64-bit) or a Mac that stays on. You need Docker.

## 1. Start it

```sh
cp .env.example .env
docker compose up -d --build
docker compose logs kitchen     # shows the setup code
```

It listens on that machine only, at port 3000.

## 2. Give it a private HTTPS address

Tailscale is the simplest way. It joins your devices in a private network, so the app is never on the open internet.

1. Install Tailscale on the server and the iPad, and sign in to the same account
2. On the server, run `sudo tailscale serve --bg 3000`. It prints an `https://...ts.net` address
3. Put that address in `.env` as `ORIGIN=https://...`, with no slash at the end
4. Run `docker compose up -d` again

`ORIGIN` must match what people type. If it is wrong, pages open but every form fails.

If you use a public domain and a reverse proxy instead, the household password is the only thing between strangers and your data. Use a long one.

## 3. Set it up

Open the address, enter the setup code, names and a password. On the iPad, use Safari's Share, Add to Home Screen.

## Back up

```sh
docker compose exec kitchen node scripts/backup.mjs
docker compose cp kitchen:/data/backups ./backups
```

Run it nightly with cron, and copy the result to another machine. Old backups are not removed for you.

To restore, stop the app, put `kitchen.db` and `photos` from a backup into the data volume, delete any `kitchen.db-wal` and `kitchen.db-shm` files there, and start it.

## Update

Back up, get the new code, then `docker compose up -d --build`. Database changes run at startup.

## Forgot the password

This clears the password and signs everyone out. Recipes and people stay.

```sh
docker compose exec kitchen node -e "const{DatabaseSync}=require('node:sqlite');new DatabaseSync('/data/kitchen.db').exec(\"DELETE FROM settings WHERE key='password'; DELETE FROM sessions\")"
```

Then open the app and set it up again with the code from the log. Enter the names as before, and leave out the sample recipes.
