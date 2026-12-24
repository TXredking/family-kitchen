# Add to Kitchen: a Share menu shortcut

On any recipe page in Safari, tap Share, then Add to Kitchen, and the app opens with the recipe ready to check and save. A home-screen web app can't put itself in the Share menu (Safari does not support that), so an iOS Shortcut does it.

## Make it once on the iPad

1. Open the **Shortcuts** app, tap **+**, and name the shortcut **Add to Kitchen**.
2. Tap the **ⓘ** (details) button and turn on **Show in Share Sheet**. Under the input types, keep **URLs** and **Safari web pages** and turn the rest off.
3. Add these actions in order:
   1. **Get URLs from Input**, with *Shortcut Input*.
   2. **URL Encode**, with *URLs* from step 1.
   3. **Text**, containing your kitchen's address, then `/recipes/new?url=`, then the *URL Encoded Text* variable, for example:
      `https://kitchen.your-tailnet.ts.net/recipes/new?url=`*URL Encoded Text*
   4. **Open URLs**, with *Text*.
4. Tap **Done**.

To test it, open a recipe page in Safari and tap Share, then Add to Kitchen.

## Things to know

- **Sign in once in Safari too.** Shortcuts open links in Safari, and iOS keeps a home-screen app's sign-in separate from Safari's. After one sign-in, both stay signed in for 90 days. Recipes saved in either one show up in both.
- **When the app moves** (VPS, Raspberry Pi), change the address in step 3.3 to the new `ORIGIN`.
- **Without the shortcut:** copy a link, open Add recipe, and paste it into the box. A pasted link is read straight away.
- **If a site won't import:** copy the recipe's text from the page and paste it into the same box instead. Headings such as "For the icing:" become parts of the recipe.
