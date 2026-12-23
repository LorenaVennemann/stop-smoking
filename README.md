# stop-smoking

A small tracker for two friends who only want to smoke on weekends.

## Rules

- Starts on 1 January 2027
- Saturday and Sunday are free
- Every entry from Monday to Friday gives the other person CHF 10

The site only counts the money. It does not handle payments.

## Features

- Log a cigarette with one click, or add it later with date and time
- Both people see new entries live
- Balance for each person, month calendar and full history
- Withdrawn entries stay visible, crossed out

The interface is in German.

## Files

| File | Content |
|---|---|
| `index.html` | Page structure and texts |
| `style.css` | Colours, fonts, layout |
| `app.js` | Logic for entries, balances and calendar |
| `db.js` | Connection to the Firebase Realtime Database |

## Run locally

Open `index.html` in a browser. No installation or build step is needed.
Locally, the site runs in test mode and saves entries only in that browser.

## Setup

1. Create a Firebase Realtime Database in locked mode.
2. Publish these rules:

   ```json
   {
     "rules": {
       "raeume": {
         "$code": {
           ".read": "$code.length >= 20",
           ".write": "$code.length >= 20"
         }
       }
     }
   }
   ```

3. Set the database address as `DB_URL` at the top of `db.js`.
4. Turn on GitHub Pages for the `main` branch, folder `/ (root)`.
5. Open the site, enter your name and share it with "Link kopieren".

## Change the rules

`START` (start date) and `FEE` (amount) are at the top of `app.js`.
The texts in `index.html` and `app.js` have to be changed separately.

## Privacy

The shared link ends with a secret code. Anyone who has the full link can read
and change the entries, so never post it in this repository.