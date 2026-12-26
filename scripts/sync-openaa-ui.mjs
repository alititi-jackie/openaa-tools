import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const revision = '7b651b0ce743e799275fdd41c7b69e1ed9e2cfbc'; // openaa-ui 0.26.0
const files = ["dialog.css","dialog.js","lightbox.css","lightbox.js","floating-navigation.css","floating-navigation.js","progress.css","progress.js","navigation.css","subnav.css","controls.css","content.css","feedback.css","toast.js","scripts/actions.js","themes/theme.css","themes/theme.js","themes/config.json","install.css","scripts/install.js","tokens.css","layout.css","header.css","footer.css","sites.json","icons/grid.svg","icons/share.svg","assets/brand/logo.png","assets/brand/logo.webp","assets/brand/favicon.ico","assets/brand/favicon/favicon-16x16.png","assets/brand/favicon/favicon-32x32.png","assets/brand/favicon/apple-touch-icon.png","assets/brand/favicon/android-chrome-192x192.png","assets/brand/favicon/android-chrome-512x512.png","assets/brand/favicon/favicon.ico"];
for (const path of files) {
  const dest = path.startsWith('assets/brand/') ? 'public/'+path.slice('assets/brand/'.length) : 'public/openaa-ui/'+path;
  const response = await fetch('https://raw.githubusercontent.com/alititi-jackie/openaa-ui/'+revision+'/'+path);
  if (!response.ok) throw new Error('OpenAA UI sync failed: '+path+' '+response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length) throw new Error('Empty OpenAA UI asset: '+path);
  if (path === 'themes/config.json') {
    // theme.js reads window.OpenAAThemeConfig; wrap the synced JSON as JS.
    const wrapped = 'window.OpenAAThemeConfig=' + JSON.stringify(JSON.parse(bytes.toString('utf8'))) + ';';
    await writeFile(resolve(root,'public/openaa-ui/config.js'), wrapped);
  }
  const target = resolve(root,dest);
  await mkdir(dirname(target),{recursive:true});
  await writeFile(target,bytes);
  if (path === 'sites.json') {
    const config = resolve(root,'src/config/openaa-sites.json');
    await mkdir(dirname(config),{recursive:true});
    await writeFile(config,bytes);
  }
}
for (const path of ['shell.mjs','sites.json','about.json','privacy.json','templates/header.html','templates/footer.html','templates/404.html','icons/grid.svg','icons/share.svg','themes/config.json']) {
  const response = await fetch('https://raw.githubusercontent.com/alititi-jackie/openaa-ui/'+revision+'/'+path);
  if (!response.ok) throw new Error('OpenAA UI sync failed: '+path+' '+response.status);
  const target = resolve(root,'src/lib/openaa-ui/'+path);
  await mkdir(dirname(target),{recursive:true});
  await writeFile(target, Buffer.from(await response.arrayBuffer()));
}
console.log('OpenAA UI synced:',revision);
